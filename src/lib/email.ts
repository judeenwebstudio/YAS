import { db } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { tokenHash } from "@/lib/security";

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text?: string;
  eventKey: string;
  eventType: string;
  orderId?: string;
}

export interface EmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  alreadySent?: boolean;
}

export interface EmailProvider {
  send(payload: { to: string; subject: string; html: string; text?: string }): Promise<{ messageId?: string }>;
}

export class ResendEmailProvider implements EmailProvider {
  constructor(
    private apiKey = process.env.RESEND_API_KEY,
    private from = process.env.EMAIL_FROM
  ) {}

  async send(payload: { to: string; subject: string; html: string; text?: string }) {
    if (!this.apiKey) {
      throw new Error("RESEND_API_KEY environment variable is not configured.");
    }
    if (!this.from) {
      throw new Error("EMAIL_FROM environment variable is not configured.");
    }

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });

    if (!response.ok) {
      let errText = "";
      try { errText = await response.text(); } catch {}
      throw new Error(`Resend API HTTP ${response.status}: ${errText}`);
    }

    const data = (await response.json()) as { id?: string };
    return { messageId: data.id };
  }
}

export class ConsoleEmailProvider implements EmailProvider {
  async send(payload: { to: string; subject: string; html: string }) {
    const messageId = `console-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    console.info(`[Console Email Provider] Sent to ${payload.to} | Subject: "${payload.subject}" | ID: ${messageId}`);
    return { messageId };
  }
}

export function getEmailProvider(): EmailProvider {
  if (process.env.RESEND_API_KEY && process.env.EMAIL_ADAPTER !== "console") {
    return new ResendEmailProvider();
  }
  return new ConsoleEmailProvider();
}

export async function sendTransactionalEmail(payload: EmailPayload): Promise<EmailResult> {
  const providerName = process.env.RESEND_API_KEY && process.env.EMAIL_ADAPTER !== "console" ? "RESEND" : "CONSOLE";

  try {
    // 1. Idempotency Check: check if already sent successfully
    const existingLog = await db.notificationLog.findUnique({
      where: { eventKey: payload.eventKey },
    });

    if (existingLog && existingLog.status === "SENT") {
      console.log(`[Email Service] Event '${payload.eventKey}' was already sent (Message ID: ${existingLog.providerMessageId}). Skipping duplicate.`);
      return {
        success: true,
        messageId: existingLog.providerMessageId || undefined,
        alreadySent: true,
      };
    }

    // 2. Dispatch Email via Provider
    const provider = getEmailProvider();
    const result = await provider.send({
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });

    // 3. Persist Success in NotificationLog
    await db.notificationLog.upsert({
      where: { eventKey: payload.eventKey },
      create: {
        eventKey: payload.eventKey,
        eventType: payload.eventType,
        recipient: payload.to,
        subject: payload.subject,
        provider: providerName,
        providerMessageId: result.messageId,
        status: "SENT",
        orderId: payload.orderId,
      },
      update: {
        status: "SENT",
        providerMessageId: result.messageId,
        error: null,
        sentAt: new Date(),
      },
    });

    return { success: true, messageId: result.messageId };
  } catch (error: unknown) {
    const safeErrorMsg = error instanceof Error ? error.message : "Failed to send email";
    console.error(`[Email Service Error] Failed to send email '${payload.eventType}' for key '${payload.eventKey}': ${safeErrorMsg}`);

    // Persist Failure in NotificationLog safely without breaking order/payment flow
    try {
      await db.notificationLog.upsert({
        where: { eventKey: payload.eventKey },
        create: {
          eventKey: payload.eventKey,
          eventType: payload.eventType,
          recipient: payload.to,
          subject: payload.subject,
          provider: providerName,
          status: "FAILED",
          error: safeErrorMsg,
          orderId: payload.orderId,
        },
        update: {
          status: "FAILED",
          error: safeErrorMsg,
        },
      });
    } catch (dbErr) {
      console.error("[Email Service Error] Failed to record notification failure log in DB:", dbErr);
    }

    return { success: false, error: safeErrorMsg };
  }
}

/* EMAIL HTML LAYOUT WRAPPER */
function renderEmailShell(contentHtml: string): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${BRAND.name}</title>
</head>
<body style="margin:0;padding:0;background-color:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f8fafc;">
  <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#09090b;padding:30px 15px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#121215;border:1px solid #27272a;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 32px;background-color:#000000;border-bottom:1px solid #27272a;text-align:center;">
              <a href="${siteUrl}" style="text-decoration:none;color:#ffffff;font-size:24px;font-weight:900;letter-spacing:8px;">${BRAND.displayName}</a>
              <div style="color:#94a3b8;font-size:10px;letter-spacing:2px;margin-top:4px;font-weight:700;">WEAR YOUR ATTITUDE</div>
            </td>
          </tr>
          <!-- Body Content -->
          <tr>
            <td style="padding:32px;">
              ${contentHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px;background-color:#09090b;border-top:1px solid #27272a;text-align:center;color:#71717a;font-size:12px;">
              <p style="margin:0 0 8px 0;">${BRAND.name} Streetwear · Independent Print-on-Demand</p>
              <p style="margin:0;"><a href="${siteUrl}" style="color:#3b82f6;text-decoration:none;">Visit Store</a> · <a href="${siteUrl}/track-order" style="color:#3b82f6;text-decoration:none;">Track Order</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* 1. ORDER CONFIRMATION EMAIL */
export async function sendOrderConfirmation(orderId: string): Promise<EmailResult> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) return { success: false, error: "Order not found" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const trackUrl = `${siteUrl}/track-order`;
  const addr = (typeof order.shippingAddress === "string"
    ? JSON.parse(order.shippingAddress)
    : order.shippingAddress) as Record<string, string> || {};

  const itemsHtml = order.items
    .map(
      (item) => `
      <tr style="border-bottom:1px solid #27272a;">
        <td style="padding:10px 0;color:#f8fafc;font-size:14px;"><strong>${item.title}</strong><br><span style="color:#94a3b8;font-size:12px;">SKU: ${item.sku}</span></td>
        <td align="center" style="padding:10px 0;color:#f8fafc;font-size:14px;">${item.quantity}</td>
        <td align="right" style="padding:10px 0;color:#f8fafc;font-size:14px;">₹${Number(item.lineTotal).toLocaleString("en-IN")}</td>
      </tr>`
    )
    .join("");

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Order Confirmed! 🔥</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">Hi ${order.fullName}, thank you for choosing ${BRAND.name}. Your attitude is being prepared.</p>

    <div style="background-color:#18181b;padding:16px;border-radius:8px;margin-bottom:24px;border:1px solid #27272a;">
      <div style="font-size:12px;color:#94a3b8;margin-bottom:4px;">ORDER NUMBER</div>
      <div style="font-size:18px;font-weight:800;color:#2563eb;">${order.orderNumber}</div>
      <div style="font-size:12px;color:#94a3b8;margin-top:8px;">PAYMENT METHOD: <strong style="color:#f8fafc;">${order.paymentMethod} (${order.paymentStatus})</strong></div>
    </div>

    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-bottom:24px;">
      <thead>
        <tr style="border-bottom:2px solid #3f3f46;text-align:left;color:#94a3b8;font-size:12px;">
          <th style="padding-bottom:8px;">ITEM</th>
          <th align="center" style="padding-bottom:8px;">QTY</th>
          <th align="right" style="padding-bottom:8px;">PRICE</th>
        </tr>
      </thead>
      <tbody>${itemsHtml}</tbody>
    </table>

    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="border-top:1px solid #3f3f46;padding-top:12px;margin-bottom:24px;font-size:14px;">
      <tr><td style="color:#94a3b8;padding:4px 0;">Subtotal</td><td align="right" style="color:#f8fafc;">₹${Number(order.subtotal).toLocaleString("en-IN")}</td></tr>
      ${Number(order.discount) > 0 ? `<tr><td style="color:#10b981;padding:4px 0;">Discount</td><td align="right" style="color:#10b981;">-₹${Number(order.discount).toLocaleString("en-IN")}</td></tr>` : ""}
      ${Number(order.shipping) > 0 ? `<tr><td style="color:#94a3b8;padding:4px 0;">Shipping</td><td align="right" style="color:#f8fafc;">₹${Number(order.shipping).toLocaleString("en-IN")}</td></tr>` : `<tr><td style="color:#10b981;padding:4px 0;">Shipping</td><td align="right" style="color:#10b981;">FREE</td></tr>`}
      ${Number(order.codFee) > 0 ? `<tr><td style="color:#94a3b8;padding:4px 0;">COD Fee</td><td align="right" style="color:#f8fafc;">₹${Number(order.codFee).toLocaleString("en-IN")}</td></tr>` : ""}
      <tr><td style="color:#94a3b8;padding:4px 0;">GST / Tax (Included)</td><td align="right" style="color:#f8fafc;">₹${Number(order.taxTotal).toLocaleString("en-IN")}</td></tr>
      <tr style="font-size:16px;font-weight:800;"><td style="color:#ffffff;padding-top:8px;">TOTAL</td><td align="right" style="color:#2563eb;padding-top:8px;">₹${Number(order.total).toLocaleString("en-IN")}</td></tr>
    </table>

    <div style="background-color:#18181b;padding:16px;border-radius:8px;margin-bottom:24px;border:1px solid #27272a;font-size:13px;">
      <div style="font-size:12px;color:#94a3b8;margin-bottom:4px;font-weight:700;">DELIVERY ADDRESS</div>
      <div style="color:#f8fafc;">${addr.fullName || order.fullName}</div>
      <div style="color:#a1a1aa;">${addr.address || addr.line1 || ""}, ${addr.city || ""}, ${addr.state || ""} - ${addr.pinCode || addr.pincode || ""}</div>
      <div style="color:#a1a1aa;">Phone: ${order.phone}</div>
    </div>

    <div align="center">
      <a href="${trackUrl}" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;">Track Order Status</a>
    </div>
  `);

  return sendTransactionalEmail({
    to: order.email,
    subject: `${BRAND.name} Order Confirmed – ${order.orderNumber}`,
    html,
    eventKey: `order-confirmed:${order.id}`,
    eventType: "ORDER_CONFIRMATION",
    orderId: order.id,
  });
}

/* 2. PAYMENT CONFIRMATION EMAIL (Prepaid Only) */
export async function sendPaymentConfirmation(orderId: string): Promise<EmailResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  // Do not send for COD orders
  if (order.paymentMethod === "COD") {
    return { success: true, alreadySent: true };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Payment Received! 💳</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">We have securely received your prepaid payment for order <strong>${order.orderNumber}</strong>.</p>

    <div style="background-color:#18181b;padding:20px;border-radius:8px;margin-bottom:24px;border:1px solid #27272a;font-size:14px;">
      <div style="color:#94a3b8;margin-bottom:6px;">AMOUNT PAID</div>
      <div style="font-size:24px;font-weight:900;color:#10b981;">₹${Number(order.total).toLocaleString("en-IN")}</div>
      <div style="color:#94a3b8;margin-top:12px;">METHOD: <strong style="color:#f8fafc;">Razorpay (${order.paymentMethod})</strong></div>
      <div style="color:#94a3b8;margin-top:4px;">STATUS: <strong style="color:#10b981;">VERIFIED / CAPTURED</strong></div>
    </div>

    <div align="center">
      <a href="${siteUrl}/track-order" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;">Track Order</a>
    </div>
  `);

  return sendTransactionalEmail({
    to: order.email,
    subject: `Payment Received – ${order.orderNumber} | ${BRAND.name}`,
    html,
    eventKey: `payment-confirmed:${order.id}`,
    eventType: "PAYMENT_CONFIRMATION",
    orderId: order.id,
  });
}

/* 3. COD APPROVAL EMAIL */
export async function sendCodApprovalEmail(orderId: string): Promise<EmailResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">COD Order Confirmed! 🚚</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">Your Cash on Delivery order <strong>${order.orderNumber}</strong> has been approved by our team and sent for printing & fulfilment.</p>

    <div style="background-color:#18181b;padding:16px;border-radius:8px;margin-bottom:24px;border:1px solid #27272a;font-size:14px;">
      <div style="color:#94a3b8;margin-bottom:4px;">AMOUNT PAYABLE ON DELIVERY</div>
      <div style="font-size:20px;font-weight:800;color:#2563eb;">₹${Number(order.total).toLocaleString("en-IN")}</div>
    </div>

    <div align="center">
      <a href="${siteUrl}/track-order" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;">Track Order Status</a>
    </div>
  `);

  return sendTransactionalEmail({
    to: order.email,
    subject: `Your COD Order Is Confirmed – ${order.orderNumber}`,
    html,
    eventKey: `cod-approved:${order.id}`,
    eventType: "COD_APPROVAL",
    orderId: order.id,
  });
}

/* 4. SHIPMENT EMAIL */
export async function sendShipmentEmail(
  orderId: string,
  trackingNumber?: string | null,
  trackingUrl?: string | null
): Promise<EmailResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const finalTrackUrl = trackingUrl || `${siteUrl}/track-order`;
  const awbDisplay = trackingNumber || "Dispatched";

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Your Order Has Shipped! 📦</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">Great news! Your ${BRAND.name} order <strong>${order.orderNumber}</strong> is on its way to you.</p>

    <div style="background-color:#18181b;padding:20px;border-radius:8px;margin-bottom:24px;border:1px solid #27272a;font-size:14px;">
      <div style="color:#94a3b8;margin-bottom:4px;">TRACKING AWB NUMBER</div>
      <div style="font-size:18px;font-weight:800;color:#2563eb;letter-spacing:1px;">${awbDisplay}</div>
    </div>

    <div align="center">
      <a href="${finalTrackUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;">Track Shipment</a>
    </div>
  `);

  const eventKey = `shipment-sent:${order.id}:${trackingNumber || "shipped"}`;

  return sendTransactionalEmail({
    to: order.email,
    subject: `Your ${BRAND.name} Order Has Shipped – ${order.orderNumber}`,
    html,
    eventKey,
    eventType: "SHIPMENT",
    orderId: order.id,
  });
}

/* 5. DELIVERED EMAIL */
export async function sendDeliveredEmail(orderId: string): Promise<EmailResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Order Delivered! 🎉</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">Your ${BRAND.name} order <strong>${order.orderNumber}</strong> has been successfully delivered. We hope you love your new gear!</p>

    <p style="color:#a1a1aa;font-size:14px;">Show us your style and tag ${BRAND.name} on social media to be featured.</p>

    <div align="center" style="margin-top:24px;">
      <a href="${siteUrl}" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;">Shop More Streetwear</a>
    </div>
  `);

  return sendTransactionalEmail({
    to: order.email,
    subject: `Your ${BRAND.name} Order Has Been Delivered – ${order.orderNumber}`,
    html,
    eventKey: `delivered:${order.id}`,
    eventType: "DELIVERY",
    orderId: order.id,
  });
}

/* 6. CANCELLATION EMAIL */
export async function sendCancellationEmail(orderId: string, refundInfo?: string): Promise<EmailResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Order Cancelled</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">Your ${BRAND.name} order <strong>${order.orderNumber}</strong> has been cancelled.</p>
    ${refundInfo ? `<p style="color:#a1a1aa;font-size:14px;">Refund Note: ${refundInfo}</p>` : ""}
  `);

  return sendTransactionalEmail({
    to: order.email,
    subject: `Order Cancelled – ${order.orderNumber} | ${BRAND.name}`,
    html,
    eventKey: `cancelled:${order.id}`,
    eventType: "CANCELLATION",
    orderId: order.id,
  });
}

/* 7. REFUND EMAIL */
export async function sendRefundEmail(orderId: string, amount: number | string, refundStatus: string): Promise<EmailResult> {
  const order = await db.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Refund Update 💸</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">A refund of <strong>₹${Number(amount).toLocaleString("en-IN")}</strong> has been ${refundStatus} for order <strong>${order.orderNumber}</strong>.</p>
    <p style="color:#94a3b8;font-size:13px;">Prepaid refunds reflect in your original payment method within 5–7 business days according to bank processing times.</p>
  `);

  return sendTransactionalEmail({
    to: order.email,
    subject: `Refund Update – ${order.orderNumber} | ${BRAND.name}`,
    html,
    eventKey: `refund:${order.id}:${refundStatus}`,
    eventType: "REFUND",
    orderId: order.id,
  });
}

/* 8. PASSWORD RESET EMAIL */
export async function sendPasswordResetEmail(email: string, resetToken: string): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const resetUrl = `${siteUrl}/reset-password?token=${encodeURIComponent(resetToken)}&email=${encodeURIComponent(email)}`;

  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">Reset Your Password</h2>
    <p style="margin:0 0 20px 0;color:#cbd5e1;font-size:14px;">You requested a password reset for your ${BRAND.name} account. Click the button below to choose a new password.</p>

    <div align="center" style="margin:24px 0;">
      <a href="${resetUrl}" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 28px;border-radius:6px;font-weight:700;font-size:14px;text-decoration:none;">Reset Password</a>
    </div>

    <p style="color:#94a3b8;font-size:12px;">This link is single-use and will expire shortly. If you did not request a reset, you can safely ignore this email.</p>
  `);

  return sendTransactionalEmail({
    to: email,
    subject: `Reset Your ${BRAND.name} Password`,
    html,
    eventKey: `password-reset:${email}:${tokenHash(resetToken).slice(0, 16)}`,
    eventType: "PASSWORD_RESET",
  });
}

export async function sendEmailVerificationEmail(email: string, verificationToken: string): Promise<EmailResult> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const verificationUrl = `${siteUrl}/api/auth/customer/verify-email?token=${encodeURIComponent(verificationToken)}`;
  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px;color:#ffffff;font-size:22px;font-weight:800;">Verify Your Email</h2>
    <p style="margin:0 0 20px;color:#cbd5e1;font-size:14px;">Confirm this email address for your ${BRAND.name} account.</p>
    <div align="center" style="margin:24px 0;"><a href="${verificationUrl}" style="display:inline-block;background:#b00020;color:#fff;padding:12px 28px;border-radius:6px;font-weight:700;text-decoration:none;">Verify Email</a></div>
    <p style="color:#94a3b8;font-size:12px;">This single-use link expires in 24 hours. Ignore this message if you did not create this account.</p>
  `);
  return sendTransactionalEmail({
    to: email,
    subject: `Verify Your ${BRAND.name} Email`,
    html,
    eventKey: `email-verification:${email}:${tokenHash(verificationToken).slice(0, 16)}`,
    eventType: "EMAIL_VERIFICATION",
  });
}

export async function sendPasswordChangedEmail(email: string): Promise<EmailResult> {
  const html = renderEmailShell(`
    <h2 style="margin:0 0 8px;color:#ffffff;font-size:22px;font-weight:800;">Password Changed</h2>
    <p style="margin:0;color:#cbd5e1;font-size:14px;">Your ${BRAND.name} account password was changed successfully. If this was not you, contact customer support immediately.</p>
  `);
  return sendTransactionalEmail({
    to: email,
    subject: `${BRAND.name} Password Changed`,
    html,
    eventKey: `password-changed:${email}:${Date.now()}`,
    eventType: "PASSWORD_CHANGED",
  });
}


/* 9. CONTACT FORM ACKNOWLEDGEMENT */
export async function sendContactAcknowledgement(
  name: string,
  email: string,
  subject: string,
  message: string
): Promise<EmailResult> {
  const customerHtml = renderEmailShell(`
    <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:22px;font-weight:800;">We Received Your Message! 📬</h2>
    <p style="margin:0 0 16px 0;color:#cbd5e1;font-size:14px;">Hi ${name}, thank you for reaching out to ${BRAND.name} support. Our team will review your message and reply within 24 hours.</p>
    <div style="background-color:#18181b;padding:16px;border-radius:8px;border:1px solid #27272a;font-size:13px;color:#a1a1aa;">
      <strong style="color:#f8fafc;">Subject: ${subject}</strong><br>
      "${message}"
    </div>
  `);

  // Send acknowledgement to customer
  const ackResult = await sendTransactionalEmail({
    to: email,
    subject: `We Received Your Message | ${BRAND.name}`,
    html: customerHtml,
    eventKey: `contact-ack:${email}:${Date.now()}`,
    eventType: "CONTACT_ACKNOWLEDGEMENT",
  });

  // Optionally notify admin support email
  const adminEmail = process.env.ADMIN_EMAIL;
  if (adminEmail) {
    const adminHtml = renderEmailShell(`
      <h2 style="margin:0 0 8px 0;color:#ffffff;font-size:20px;font-weight:800;">New Customer Support Inquiry</h2>
      <p style="margin:0 0 12px 0;color:#cbd5e1;font-size:14px;">From: <strong>${name}</strong> (${email})</p>
      <div style="background-color:#18181b;padding:16px;border-radius:8px;border:1px solid #27272a;font-size:13px;color:#f8fafc;">
        <strong>Subject: ${subject}</strong><br><br>${message}
      </div>
    `);

    sendTransactionalEmail({
      to: adminEmail,
      subject: `New Support Message from ${name} | ${BRAND.name}`,
      html: adminHtml,
      eventKey: `contact-admin-notify:${email}:${Date.now()}`,
      eventType: "CONTACT_ADMIN_NOTIFY",
    }).catch(() => {});
  }

  return ackResult;
}
