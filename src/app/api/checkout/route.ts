import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { directCheckoutSchema } from "@/lib/validators";
import { calculateOrder, splitInclusiveGst } from "@/lib/pricing";
import { calculateShipping } from "@/lib/shipping";
import { rateLimit, sanitizeText } from "@/lib/security";
import { sendOrderConfirmation } from "@/lib/email";
import { getCustomerSession } from "@/lib/customer-auth";
import { validateCouponForCheckout } from "@/lib/coupons";
import { resolveProductPricing } from "@/lib/catalog";

function success(order: { orderNumber: string; total: unknown; confirmationToken: string | null }, reused = false) {
  return NextResponse.json({
    ok: true,
    reused,
    orderNumber: order.orderNumber,
    total: Number(order.total),
    paymentMethod: "COD",
    confirmationToken: order.confirmationToken,
  }, { status: reused ? 200 : 201 });
}

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  if (!rateLimit(`checkout:${ip}`, 5, 60_000)) return NextResponse.json({ error: "Too many checkout attempts" }, { status: 429 });

  const parsed = directCheckoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid checkout details", details: parsed.error.flatten() }, { status: 400 });

  const customerSession = await getCustomerSession();
  try {
    const result = await db.$transaction(async (tx) => {
      const prior = await tx.order.findUnique({ where: { checkoutIdempotencyKey: parsed.data.idempotencyKey } });
      if (prior) return { order: prior, reused: true };
      const customer = customerSession
        ? await tx.customer.findUnique({ where: { id: customerSession.customerId }, select: { id: true } })
        : null;

      const variant = await tx.productVariant.findFirst({
        where: { id: parsed.data.variantId, productId: parsed.data.productId, product: { status: "ACTIVE" } },
        include: { product: true },
      });
      if (!variant || !variant.inStock) throw new Error("The selected product variant is unavailable");
      if (variant.stock < parsed.data.quantity) throw new Error("The requested quantity is out of stock");

      const unitPrice = resolveProductPricing(variant.product.price, variant.product.salePrice).effectivePrice;
      const subtotal = unitPrice * parsed.data.quantity;
      const shippingRule = calculateShipping({ subtotal, pinCode: parsed.data.pinCode });
      const appliedCoupon = await validateCouponForCheckout(tx, { code: parsed.data.couponCode, subtotal, email: parsed.data.email, customerId: customer?.id });
      const totals = calculateOrder(
        [{ unitPrice, quantity: parsed.data.quantity, gstRate: Number(variant.product.gstRate) }],
        { discount: appliedCoupon?.discount || 0, shippingFee: shippingRule.shippingFee, codFee: 49 },
      );
      const gst = splitInclusiveGst(subtotal, Number(variant.product.gstRate));
      const confirmationToken = randomUUID();
      const orderNumber = `YAS${Date.now().toString(36).toUpperCase()}${randomUUID().slice(0, 5).toUpperCase()}`;

      const order = await tx.order.create({
        data: {
          customerId: customer?.id,
          orderNumber,
          checkoutIdempotencyKey: parsed.data.idempotencyKey,
          confirmationToken,
          email: parsed.data.email.toLowerCase(),
          phone: parsed.data.phone,
          fullName: sanitizeText(parsed.data.fullName, 100),
          shippingAddress: {
            address: sanitizeText(parsed.data.addressLine1, 250),
            line1: sanitizeText(parsed.data.addressLine1, 250),
            addressLine2: sanitizeText(parsed.data.addressLine2 ?? "", 250),
            city: sanitizeText(parsed.data.city, 80),
            state: sanitizeText(parsed.data.state, 80),
            pinCode: parsed.data.pinCode,
            country: "India",
            serviceabilityVerified: false,
          },
          notes: sanitizeText(parsed.data.notes ?? "", 500),
          paymentMethod: "COD",
          paymentStatus: "PENDING",
          codStatus: "PENDING_REVIEW",
          status: "PENDING",
          subtotal: totals.subtotal,
          discount: totals.discount,
          shippingFee: totals.shippingFee,
          shipping: totals.shippingFee,
          codFee: totals.codFee,
          taxableValue: totals.taxableValue,
          taxAmount: totals.taxAmount,
          taxTotal: totals.taxTotal,
          total: totals.total,
          couponId: appliedCoupon?.coupon.id,
          couponCode: appliedCoupon?.code,
          items: {
            create: {
              productId: variant.productId,
              variantId: variant.id,
              title: variant.product.title,
              sku: variant.sku,
              fulfillmentProvider: variant.fulfillmentProvider || variant.product.fulfillmentProvider || "QIKINK",
              qikinkSku: variant.qikinkSku,
              getprintxSku: variant.getprintxSku,
              hsnCode: variant.product.hsnCode,
              gstRate: variant.product.gstRate,
              unitPrice,
              quantity: parsed.data.quantity,
              taxableValue: gst.taxableValue,
              taxAmount: gst.taxAmount,
              lineTotal: subtotal,
            },
          },
          payments: {
            create: {
              provider: "COD",
              amount: totals.total,
              status: "PENDING",
              idempotencyKey: `cod:${parsed.data.idempotencyKey}`,
            },
          },
        },
      });

      if (appliedCoupon) {
        const reservedCoupon = await tx.coupon.updateMany({ where: { id: appliedCoupon.coupon.id, active: true, archived: false, ...(appliedCoupon.coupon.usageLimit == null ? {} : { usedCount: { lt: appliedCoupon.coupon.usageLimit } }) }, data: { usedCount: { increment: 1 } } });
        if (reservedCoupon.count !== 1) throw new Error("Coupon usage limit has been reached.");
        await tx.couponRedemption.create({ data: { couponId: appliedCoupon.coupon.id, orderId: order.id, customerId: customer?.id, normalizedEmail: appliedCoupon.normalizedEmail, discountAmount: appliedCoupon.discount } });
      }

      const reserved = await tx.productVariant.updateMany({
        where: { id: variant.id, productId: parsed.data.productId, inStock: true, stock: { gte: parsed.data.quantity } },
        data: { stock: { decrement: parsed.data.quantity } },
      });
      if (reserved.count !== 1) throw new Error("Stock changed while placing the order. Please try again.");
      return { order, reused: false };
    }, { isolationLevel: "Serializable" });

    if (!result.reused) sendOrderConfirmation(result.order.id).catch((error) => console.error("[Email Error] Failed to send order confirmation:", error));
    return success(result.order, result.reused);
  } catch (error) {
    const existing = await db.order.findUnique({ where: { checkoutIdempotencyKey: parsed.data.idempotencyKey } });
    if (existing) return success(existing, true);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Checkout failed" }, { status: 409 });
  }
}
