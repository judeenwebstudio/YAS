import { ShoppingCart } from "lucide-react";
import Link from "next/link";
import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import { inr } from "@/lib/catalog";
import { adminOrderFilterOptions, buildAdminOrderWhere, parseAdminOrderQuery } from "@/lib/admin-order-query";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import type { Prisma } from "@prisma/client";

const PAGE_SIZE = 25;
const label = (value: string) => value.replaceAll("_", " ");

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPermission("orders.view");
  const raw = await searchParams;
  const query = parseAdminOrderQuery(raw);
  const where = buildAdminOrderWhere(query);
  const direction: Prisma.SortOrder = query.direction === "asc" ? "asc" : "desc";
  const orderBy: Prisma.OrderOrderByWithRelationInput = query.sort === "total" ? { total: direction } : { createdAt: direction };
  const totalCount = await db.order.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(query.page, totalPages);
  const orders = await db.order.findMany({
    where,
    select: {
      id: true, orderNumber: true, fullName: true, email: true, phone: true, status: true,
      paymentMethod: true, paymentStatus: true, codStatus: true, total: true, createdAt: true,
      fulfilments: { where: { provider: "QIKINK" }, select: { status: true, externalOrderId: true }, orderBy: { createdAt: "desc" }, take: 1 },
      shipment: { select: { trackingNumber: true } },
    },
    orderBy,
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
      const item = Array.isArray(value) ? value[0] : value;
      if (item && key !== "page") params.set(key, item);
    }
    params.set("page", String(page));
    return `/admin/orders?${params.toString()}`;
  };

  return <div className="admin-page">
    <div className="admin-top"><div><span className="eyebrow">ADMIN ORDERS</span><h1>Orders</h1><p>{totalCount} matching order{totalCount === 1 ? "" : "s"}</p></div></div>
    <div className="admin-panel admin-orders-intro"><ShoppingCart /><div><h2>Manage orders</h2><p>Search, review payment and COD state, and monitor Qikink fulfilment from one operational view.</p></div></div>

    <form className="admin-order-filters" method="get">
      <label className="admin-order-search">Search<input name="q" type="search" defaultValue={query.search} placeholder="Order, customer, mobile, Qikink ID or AWB" /></label>
      <label>Order status<select name="orderStatus" defaultValue={query.orderStatus || ""}><option value="">All</option>{adminOrderFilterOptions.ORDER_STATUSES.map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>Payment method<select name="paymentMethod" defaultValue={query.paymentMethod || ""}><option value="">All</option>{adminOrderFilterOptions.PAYMENT_METHODS.map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>Payment status<select name="paymentStatus" defaultValue={query.paymentStatus || ""}><option value="">All</option>{adminOrderFilterOptions.PAYMENT_STATUSES.map((v) => <option key={v}>{v}</option>)}</select></label>
      <label>COD status<select name="codStatus" defaultValue={query.codStatus || ""}><option value="">All</option>{adminOrderFilterOptions.COD_STATUSES.map((v) => <option key={v}>{label(v)}</option>)}</select></label>
      <label>Fulfilment<select name="fulfilmentStatus" defaultValue={query.fulfilmentStatus || ""}><option value="">All</option>{adminOrderFilterOptions.FULFILMENT_STATUSES.map((v) => <option key={v}>{label(v)}</option>)}</select></label>
      <label>Date<select name="datePreset" defaultValue={query.datePreset}><option value="">Any time</option><option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="custom">Custom</option></select></label>
      <label>From<input name="from" type="date" defaultValue={query.from} /></label><label>To<input name="to" type="date" defaultValue={query.to} /></label>
      <label>Sort<select name="sort" defaultValue={query.sort}><option value="date">Date</option><option value="total">Total</option></select></label>
      <label>Direction<select name="direction" defaultValue={query.direction}><option value="desc">Newest / highest</option><option value="asc">Oldest / lowest</option></select></label>
      <div className="admin-filter-actions"><button className="admin-btn admin-btn-primary" type="submit">Apply</button><Link className="admin-btn admin-btn-outline" href="/admin/orders">Reset</Link></div>
    </form>

    {orders.length === 0 ? <div className="empty-table"><h4>No orders found</h4><p>Try clearing filters or searching with another order or customer detail.</p></div> : <div className="table-responsive admin-orders-table-wrap"><table className="admin-table admin-orders-table"><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Mobile</th><th>Total</th><th>Method</th><th>Payment</th><th>Order status</th><th>COD</th><th>Fulfilment</th><th>Qikink</th><th>Action</th></tr></thead><tbody>{orders.map((order) => { const fulfilment = order.fulfilments[0]; return <tr key={order.id}><td><code>{order.orderNumber}</code></td><td>{order.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td><td><strong>{order.fullName}</strong><small>{order.email}</small></td><td>{order.phone}</td><td><strong>{inr(Number(order.total))}</strong></td><td>{order.paymentMethod}</td><td><AdminStatusBadge value={order.paymentStatus}/></td><td><AdminStatusBadge value={order.status}/></td><td><AdminStatusBadge value={order.codStatus}/></td><td><AdminStatusBadge value={fulfilment?.status}/></td><td>{fulfilment?.externalOrderId ? <code>{fulfilment.externalOrderId}</code> : order.shipment?.trackingNumber ? <code>{order.shipment.trackingNumber}</code> : "—"}</td><td><Link className="view-btn action-btn" href={`/admin/orders/${order.id}`}>View</Link></td></tr>; })}</tbody></table></div>}

    <nav className="admin-pagination" aria-label="Orders pagination"><span>Page {currentPage} of {totalPages} · {totalCount} total</span><div>{currentPage > 1 ? <Link className="admin-btn admin-btn-outline" href={pageHref(currentPage - 1)}>Previous</Link> : <span className="admin-btn admin-btn-disabled">Previous</span>}{currentPage < totalPages ? <Link className="admin-btn admin-btn-outline" href={pageHref(currentPage + 1)}>Next</Link> : <span className="admin-btn admin-btn-disabled">Next</span>}</div></nav>
  </div>;
}
