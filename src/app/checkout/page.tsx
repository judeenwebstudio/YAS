import { notFound } from "next/navigation";
import { DirectCheckoutForm } from "@/components/direct-checkout-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { getDirectCheckoutProduct } from "@/lib/direct-checkout";

export const metadata = { title: "Checkout", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const productId = typeof query.productId === "string" ? query.productId : "";
  const variantId = typeof query.variantId === "string" ? query.variantId : "";
  const requestedQuantity = Number(typeof query.quantity === "string" ? query.quantity : "1");
  const quantity = Number.isInteger(requestedQuantity) ? Math.min(10, Math.max(1, requestedQuantity)) : 1;
  const product = await getDirectCheckoutProduct(productId, variantId);
  if (!product || product.stock < quantity) notFound();
  const session = await getCustomerSession();
  const customer = session ? await db.customer.findUnique({ where: { id: session.customerId }, include: { addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] } } }) : null;
  const addresses = customer?.addresses.map((address) => ({ ...address, addressLine2: address.addressLine2 ?? "" })) ?? [];
  return <section className="section direct-checkout-page"><span className="eyebrow">SECURE DIRECT CHECKOUT</span><h1>Checkout</h1><DirectCheckoutForm product={product} quantity={quantity} customer={customer ? { name: customer.name, email: customer.email, phone: customer.phone ?? "" } : null} addresses={addresses} /></section>;
}
