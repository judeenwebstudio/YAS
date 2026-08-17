import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyRazorpaySignature } from "@/lib/security";
import { sendPaymentConfirmation } from "@/lib/email";

export async function POST(request: Request) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();
  const payment = await db.payment.findUnique({ where: { providerOrderId: razorpay_order_id } });

  if (!payment || !process.env.RAZORPAY_KEY_SECRET) {
    return NextResponse.json({ error: "Verification unavailable" }, { status: 400 });
  }

  if (!verifyRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  await db.$transaction([
    db.payment.update({
      where: { id: payment.id },
      data: { providerPaymentId: razorpay_payment_id, status: "PAID", signatureVerified: true },
    }),
    db.order.update({
      where: { id: payment.orderId },
      data: { paymentStatus: "PAID", status: "CONFIRMED" },
    }),
  ]);

  // Send Payment Confirmation Email for verified prepaid payment
  sendPaymentConfirmation(payment.orderId).catch((err) => {
    console.error("[Email Error] Failed to send payment confirmation:", err);
  });

  return NextResponse.json({ ok: true });
}
