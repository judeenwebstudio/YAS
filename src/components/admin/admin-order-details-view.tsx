import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { CodReviewActions } from "@/components/admin/cod-review-actions";
import { OrderFulfilmentCard } from "@/components/admin/order-fulfilment-card";
import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import { inr } from "@/lib/catalog";

const value = (item: string | null | undefined) => item || "Not available";

export async function AdminOrderDetailsView({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPermission("orders.view");
  const { id } = await params;
  const order = await db.order.findUnique({ where: { id }, include: {
    items: { include: { variant: { include: { product: true } } } },
    payments: { orderBy: { createdAt: "desc" }, take: 1 },
    fulfilments: { where: { provider: "QIKINK" }, orderBy: { createdAt: "desc" }, take: 1 },
    shipment: true,
  } });
  if (!order) notFound();
  const address = order.shippingAddress as Record<string, string>;
  const fulfilment = order.fulfilments[0] ?? null;
  const payment = order.payments[0] ?? null;

  return <div className="admin-page">
    <div className="admin-top"><div><span className="eyebrow">ADMIN / ORDER REVIEW</span><h1>{order.orderNumber}</h1><p>{order.createdAt.toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" })}</p></div><Link className="admin-btn admin-btn-outline" href="/admin/orders">Back to orders</Link></div>
    <div className="admin-order-detail-grid">
      <section className="admin-content-card"><h2>Order</h2><dl className="admin-order-dl"><div><dt>Order number</dt><dd><code>{order.orderNumber}</code></dd></div><div><dt>Created</dt><dd>{order.createdAt.toLocaleString("en-IN")}</dd></div><div><dt>Status</dt><dd><AdminStatusBadge value={order.status}/></dd></div><div><dt>Total</dt><dd><strong>{inr(Number(order.total))}</strong></dd></div></dl></section>
      <section className="admin-content-card"><h2>Customer</h2><dl className="admin-order-dl"><div><dt>Name</dt><dd>{order.fullName}</dd></div><div><dt>Email</dt><dd>{order.email}</dd></div><div><dt>Mobile</dt><dd>{order.phone}</dd></div></dl></section>
      <section className="admin-content-card"><h2>Delivery</h2><dl className="admin-order-dl"><div><dt>Address</dt><dd>{value(address.address ?? address.line1)}{address.addressLine2 && <><br/>{address.addressLine2}</>}</dd></div><div><dt>City</dt><dd>{value(address.city)}</dd></div><div><dt>State</dt><dd>{value(address.state)}</dd></div><div><dt>PIN</dt><dd>{value(address.pinCode)}</dd></div><div><dt>Country</dt><dd>{address.country || "India"}</dd></div></dl></section>
      <section className="admin-content-card"><h2>Payment</h2><dl className="admin-order-dl"><div><dt>Method</dt><dd>{order.paymentMethod}</dd></div><div><dt>Payment status</dt><dd><AdminStatusBadge value={order.paymentStatus}/></dd></div><div><dt>COD status</dt><dd><AdminStatusBadge value={order.codStatus}/></dd></div><div><dt>Provider order ID</dt><dd><code>{value(payment?.providerOrderId ?? payment?.razorpayOrderId)}</code></dd></div><div><dt>Provider payment ID</dt><dd><code>{value(payment?.providerPaymentId ?? payment?.razorpayPaymentId)}</code></dd></div></dl><CodReviewActions orderId={order.id} codStatus={order.codStatus} disabled={order.status === "CANCELLED"} /></section>
    </div>
    <section className="admin-content-card"><h2>Items</h2><div className="table-responsive"><table className="admin-table"><thead><tr><th>Product</th><th>Size</th><th>Colour</th><th>Qty</th><th>Unit price</th><th>Line total</th><th>Local SKU</th><th>Qikink Store SKU</th></tr></thead><tbody>{order.items.map((item) => <tr key={item.id}><td><strong>{item.title}</strong></td><td>{item.variant.size}</td><td>{item.variant.colour}</td><td>{item.quantity}</td><td>{inr(Number(item.unitPrice))}</td><td>{inr(Number(item.lineTotal))}</td><td><code>{item.sku}</code></td><td><code>{item.qikinkSku ?? item.variant.qikinkSku ?? "MISSING"}</code></td></tr>)}</tbody></table></div></section>
    <div className="admin-order-detail-grid">
      <section className="admin-content-card"><h2>Totals</h2><dl className="admin-order-dl"><div><dt>Subtotal</dt><dd>{inr(Number(order.subtotal))}</dd></div>{Number(order.discount)>0?<div><dt>Coupon{order.couponCode?` (${order.couponCode})`:""}</dt><dd>-{inr(Number(order.discount))}</dd></div>:null}<div><dt>Shipping</dt><dd>{inr(Number(order.shipping))}</dd></div><div><dt>COD fee</dt><dd>{inr(Number(order.codFee))}</dd></div><div><dt>GST included</dt><dd>{inr(Number(order.taxTotal))}</dd></div><div><dt>Total</dt><dd><strong>{inr(Number(order.total))}</strong></dd></div></dl></section>
      <section className="admin-content-card"><h2>Fulfilment & shipment</h2><dl className="admin-order-dl"><div><dt>Submission</dt><dd><AdminStatusBadge value={fulfilment?.status}/></dd></div><div><dt>Qikink order ID</dt><dd><code>{value(fulfilment?.externalOrderId)}</code></dd></div><div><dt>Provider status</dt><dd>{value(fulfilment?.rawProviderStatus)}</dd></div><div><dt>Courier</dt><dd>{value(order.shipment?.courier)}</dd></div><div><dt>AWB</dt><dd><code>{value(order.shipment?.trackingNumber)}</code></dd></div><div><dt>Shipment status</dt><dd>{value(order.shipment?.status)}</dd></div><div><dt>Tracking</dt><dd>{order.shipment?.trackingUrl ? <a href={order.shipment.trackingUrl} target="_blank" rel="noreferrer">Open tracking</a> : "Not available"}</dd></div></dl></section>
      <section className="admin-content-card admin-cancellation-card"><h2>Cancellation</h2><dl className="admin-order-dl"><div><dt>Cancelled</dt><dd>{order.cancelledAt ? order.cancelledAt.toLocaleString("en-IN") : "No"}</dd></div><div><dt>Reason</dt><dd>{value(order.cancellationReason)}</dd></div><div><dt>Inventory restored</dt><dd>{order.inventoryRestoredAt ? `Yes — ${order.inventoryRestoredAt.toLocaleString("en-IN")}` : "No"}</dd></div></dl></section>
    </div>
    <OrderFulfilmentCard orderId={order.id} orderNumber={order.orderNumber} paymentMethod={order.paymentMethod} paymentStatus={order.paymentStatus} codStatus={order.codStatus} orderStatus={order.status} items={order.items.map((item) => ({ id: item.id, title: item.title, sku: item.sku, qikinkSku: item.qikinkSku ?? item.variant.qikinkSku, getprintxSku: item.getprintxSku ?? item.variant.getprintxSku, quantity: item.quantity }))} fulfilmentRecord={fulfilment} shipment={order.shipment} providerMode={(process.env.QIKINK_MODE as "mock" | "sandbox" | "live") || "mock"} />
  </div>;
}
