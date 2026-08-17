import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/security";
import { sendPaymentConfirmation } from "@/lib/email";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";

  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !verifyWebhookSignature(body, signature, process.env.RAZORPAY_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const event = JSON.parse(body) as {
    event: string;
    payload: { payment?: { entity?: { id: string; order_id: string; error_description?: string } } };
  };

  const entity = event.payload.payment?.entity;
  if (!entity) return NextResponse.json({ ok: true });

  const payment = await db.payment.findUnique({ where: { providerOrderId: entity.order_id } });
  if (!payment) return NextResponse.json({ ok: true });

  if (event.event === "payment.captured") {
    await db.$transaction([
      db.payment.update({
        where: { id: payment.id },
        data: { providerPaymentId: entity.id, status: "PAID", signatureVerified: true, rawPayload: JSON.parse(body) },
      }),
      db.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: "PAID", status: "CONFIRMED" },
      }),
    ]);

    // Send Payment Confirmation Email on captured payment
    sendPaymentConfirmation(payment.orderId).catch((err) => {
      console.error("[Email Error] Failed to send payment confirmation via webhook:", err);
    });

  } else if (event.event === "payment.failed") {
    await db.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED", failureReason: entity.error_description, rawPayload: JSON.parse(body) },
    });
  }

  return NextResponse.json({ ok: true });
}
