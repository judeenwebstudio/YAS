import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCustomerSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";

export const metadata = { title: "Order confirmed", robots: { index: false, follow: false } };
const money = (value: unknown) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value));

export default async function ConfirmationPage({ params, searchParams }: { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ token?: string }> }) {
  const { orderNumber } = await params;
  const { token } = await searchParams;
  const session = await getCustomerSession();
  const access = [
    ...(token ? [{ confirmationToken: token }] : []),
    ...(session ? [{ customerId: session.customerId }] : []),
  ];
  if (access.length === 0) notFound();
  const order = await db.order.findFirst({
    where: { orderNumber, OR: access },
    include: { items: { include: { variant: true, product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } } } } },
  });
  if (!order) notFound();
  const address = order.shippingAddress as Record<string, string>;
  const isOwnedCustomerOrder = Boolean(session && order.customerId === session.customerId);

  return <section className="section confirmation-page"><div className="confirmation-card"><span className="confirmation-check" aria-hidden="true">✓</span><span className="eyebrow">ORDER RECEIVED</span><h1>Thank you.</h1><p>Your Cash on Delivery order has been saved. We will review it before sending it for fulfilment.</p><div className="confirmation-number"><span>Order number</span><strong>{order.orderNumber}</strong></div>
    {order.items.map((item) => <article className="confirmation-product" key={item.id}><Image src={item.product.images[0]?.url ?? "/products/product-1.svg"} alt={item.title} width={96} height={96} unoptimized /><div><strong>{item.title}</strong><span>Size: {item.variant.size}</span><span>Colour: {item.variant.colour}</span><span>Quantity: {item.quantity}</span></div><b>{money(item.lineTotal)}</b></article>)}
    <div className="confirmation-details"><section><h2>Shipping address</h2><p>{order.fullName}<br />{address.address ?? address.line1}<br />{address.addressLine2}<br />{address.city}, {address.state} {address.pinCode}<br />India<br />{order.phone}</p></section><section><h2>Order status</h2><p>{order.status}</p><h2>Payment</h2><p>Cash on Delivery<br />{order.paymentStatus}</p></section></div>
    <div className="confirmation-total"><span>Total</span><strong>{money(order.total)}</strong></div>
    <div className="confirmation-actions"><Link className="button dark" href="/track-order">Track order</Link>{isOwnedCustomerOrder && <Link className="button outline" href="/account/orders">My orders</Link>}<Link href="/">Continue shopping</Link></div>
  </div></section>;
}
