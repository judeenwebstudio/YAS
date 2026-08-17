import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { CustomerAccountActions } from "@/components/admin/customer-account-actions";
import { requireAdminPermission } from "@/lib/admin";
import { inr } from "@/lib/catalog";
import { db } from "@/lib/db";

export default async function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPermission("customers.view");
  const { id } = await params;
  const customer = await db.customer.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, phone: true, createdAt: true, updatedAt: true, emailVerifiedAt: true, isActive: true, sessionVersion: true,
      addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
      orders: {
        select: {
          id: true, orderNumber: true, createdAt: true, total: true, paymentMethod: true, paymentStatus: true, status: true,
          fulfilments: { where: { provider: "QIKINK" }, select: { status: true }, orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!customer) notFound();

  return <div className="admin-page">
    <div className="admin-top"><div><span className="eyebrow">CUSTOMER DETAIL</span><h1>{customer.name}</h1><p>{customer.email}</p></div><Link className="admin-btn admin-btn-outline" href="/admin/customers">Back to customers</Link></div>
    <div className="admin-order-detail-grid admin-customer-detail-grid">
      <section className="admin-content-card"><h2>Customer profile</h2><dl className="admin-order-dl">
        <div><dt>Name</dt><dd>{customer.name}</dd></div><div><dt>Email</dt><dd>{customer.email}</dd></div><div><dt>Mobile</dt><dd>{customer.phone || "—"}</dd></div>
        <div><dt>Created</dt><dd>{customer.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</dd></div>
        <div><dt>Verification</dt><dd><AdminStatusBadge value={customer.emailVerifiedAt ? "VERIFIED" : "UNVERIFIED"} /></dd></div>
        <div><dt>Account</dt><dd><AdminStatusBadge value={customer.isActive ? "ACTIVE" : "DISABLED"} /></dd></div>
      </dl><CustomerAccountActions customerId={customer.id} isActive={customer.isActive} /></section>
      <section className="admin-content-card"><h2>Account security</h2><dl className="admin-order-dl">
        <div><dt>Email verified</dt><dd>{customer.emailVerifiedAt ? customer.emailVerifiedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "Not verified"}</dd></div>
        <div><dt>Session version</dt><dd>{customer.sessionVersion}</dd></div><div><dt>Last profile update</dt><dd>{customer.updatedAt?.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) || "—"}</dd></div>
      </dl><p className="admin-muted-note">Password, session tokens and recovery tokens are never exposed in admin.</p></section>
      <section className="admin-content-card admin-customer-full"><h2>Saved addresses</h2>{customer.addresses.length === 0 ? <p className="admin-muted-note">No saved addresses.</p> : <div className="admin-address-grid">{customer.addresses.map((address) => <article className="admin-address-card" key={address.id}>
        <div className="admin-address-heading"><strong>{address.fullName}</strong>{address.isDefault ? <AdminStatusBadge value="DEFAULT" /> : null}</div>
        <p>{address.mobile}<br />{address.addressLine1}{address.addressLine2 ? <><br />{address.addressLine2}</> : null}{address.landmark ? <><br />Landmark: {address.landmark}</> : null}<br />{address.city}, {address.state} – {address.pinCode}</p>
      </article>)}</div>}</section>
      <section className="admin-content-card admin-customer-full"><h2>Order history</h2>{customer.orders.length === 0 ? <p className="admin-muted-note">No orders for this customer.</p> : <div className="table-responsive"><table className="admin-table admin-customer-orders"><thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Method</th><th>Payment</th><th>Order status</th><th>Fulfilment</th><th>Action</th></tr></thead><tbody>{customer.orders.map((order) => <tr key={order.id}>
        <td><code>{order.orderNumber}</code></td><td>{order.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</td><td><strong>{inr(Number(order.total))}</strong></td><td>{order.paymentMethod}</td><td><AdminStatusBadge value={order.paymentStatus} /></td><td><AdminStatusBadge value={order.status} /></td><td><AdminStatusBadge value={order.fulfilments[0]?.status} /></td><td><Link className="view-btn action-btn" href={`/admin/orders/${order.id}`}>View order</Link></td>
      </tr>)}</tbody></table></div>}</section>
    </div>
  </div>;
}
