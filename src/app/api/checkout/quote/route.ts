import { NextResponse } from "next/server";
import { getDirectCheckoutProduct } from "@/lib/direct-checkout";
import { calculateOrder } from "@/lib/pricing";
import { calculateShipping } from "@/lib/shipping";
import { directCheckoutQuoteSchema } from "@/lib/validators";
import { db } from "@/lib/db";
import { validateCouponForCheckout } from "@/lib/coupons";

export async function POST(request: Request) {
  const parsed = directCheckoutQuoteSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid checkout quote" }, { status: 400 });
  const item = await getDirectCheckoutProduct(parsed.data.productId, parsed.data.variantId);
  if (!item || item.stock < parsed.data.quantity) return NextResponse.json({ error: "This selected variant is unavailable" }, { status: 409 });
  const subtotal = item.unitPrice * parsed.data.quantity;
  const shipping = calculateShipping({ subtotal, pinCode: parsed.data.pinCode });
  try { const applied=await validateCouponForCheckout(db,{code:parsed.data.couponCode,subtotal});const totals=calculateOrder([{unitPrice:item.unitPrice,quantity:parsed.data.quantity,gstRate:item.gstRate}],{discount:applied?.discount||0,shippingFee:shipping.shippingFee,codFee:49});return NextResponse.json({...item,quantity:parsed.data.quantity,...totals,couponCode:applied?.code||null,couponMessage:applied?`${applied.code} applied`:null,serviceabilityVerified:shipping.serviceabilityVerified,shippingNotice:shipping.notice}) } catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Coupon is invalid."},{status:400})}
}
