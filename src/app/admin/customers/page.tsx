import Link from "next/link";
import { Users } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { AdminStatusBadge } from "@/components/admin/admin-status-badge";
import { requireAdminPermission } from "@/lib/admin";
import { buildAdminCustomerWhere, parseAdminCustomerQuery } from "@/lib/admin-customer-query";
import { inr } from "@/lib/catalog";
import { db } from "@/lib/db";

const PAGE_SIZE = 25;

export default async function AdminCustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPermission("customers.view");
  const raw = await searchParams;
  const query = parseAdminCustomerQuery(raw);
  const where = buildAdminCustomerWhere(query);
  const direction: Prisma.SortOrder = query.direction === "asc" ? "asc" : "desc";
  const orderBy: Prisma.CustomerOrderByWithRelationInput = query.sort === "name" ? { name: direction } : { createdAt: direction };
  const totalCount = await db.customer.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(query.page, totalPages);
  const customers = await db.customer.findMany({
    where,
    select: {
      id: true, name: true, email: true, phone: true, emailVerifiedAt: true, isActive: true, createdAt: true,
      _count: { select: { orders: true } },
      orders: { select: { createdAt: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy,
    skip: (currentPage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const customerIds = customers.map((customer) => customer.id);
  const spendRows = customerIds.length ? await db.order.groupBy({
    by: ["customerId"],
    where: {
      customerId: { in: customerIds },
      status: { notIn: ["CANCELLED", "REFUNDED"] },
      OR: [{ paymentStatus: "PAID" }, { paymentMethod: "COD", codStatus: "APPROVED" }],
    },
    _sum: { total: true },
  }) : [];
  const spendByCustomer = new Map(spendRows.map((row) => [row.customerId, Number(row._sum.total || 0)]));

  const pageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
      const item = Array.isArray(value) ? value[0] : value;
      if (item && key !== "page") params.set(key, item);
    }
    params.set("page", String(page));
    return `/admin/customers?${params.toString()}`;
  };

  return <div className="admin-page">
    <div className="admin-top"><div><span className="eyebrow">ADMIN CUSTOMERS</span><h1>Customers</h1><p>{totalCount} matching customer{totalCount === 1 ? "" : "s"}</p></div></div>
    <div className="admin-panel admin-orders-intro"><Users /><div><h2>Customer management</h2><p>Review account state, verification, addresses, order activity and reliable customer value.</p></div></div>
    <form className="admin-customer-filters" method="get">
      <label className="admin-customer-search">Search<input type="search" name="q" defaultValue={query.search} placeholder="Name, email or mobile" /></label>
      <label>Account<select name="account" defaultValue={query.account}><option value="">All</option><option value="active">Active</option><option value="disabled">Disabled</option></select></label>
      <label>Verification<select name="verification" defaultValue={query.verification}><option value="">All</option><option value="verified">Verified</option><option value="unverified">Unverified</option></select></label>
      <label>Activity<select name="activity" defaultValue={query.activity}><option value="">All</option><option value="has-orders">Has orders</option><option value="no-orders">No orders</option></select></label>
      <label>Sort<select name="sort" defaultValue={query.sort}><option value="created">Created date</option><option value="name">Name</option></select></label>
      <label>Direction<select name="direction" defaultValue={query.direction}><option value="desc">Descending</option><option value="asc">Ascending</option></select></label>
      <div className="admin-filter-actions"><button className="admin-btn admin-btn-primary" type="submit">Apply</button><Link className="admin-btn admin-btn-outline" href="/admin/customers">Reset</Link></div>
    </form>
    {customers.length === 0 ? <div className="empty-table"><h4>No customers found</h4><p>Try clearing the filters or using another name, email or mobile.</p></div> : <div className="table-responsive admin-orders-table-wrap"><table className="admin-table admin-customers-table"><thead><tr><th>Customer</th><th>Email</th><th>Mobile</th><th>Verification</th><th>Account</th><th>Orders</th><th>Valid order value</th><th>Last order</th><th>Created</th><th>Action</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}>
      <td><strong>{customer.name}</strong></td><td>{customer.email}</td><td>{customer.phone || "—"}</td>
      <td><AdminStatusBadge value={customer.emailVerifiedAt ? "VERIFIED" : "UNVERIFIED"} /></td><td><AdminStatusBadge value={customer.isActive ? "ACTIVE" : "DISABLED"} /></td>
      <td>{customer._count.orders}</td><td><strong>{inr(spendByCustomer.get(customer.id) || 0)}</strong></td>
      <td>{customer.orders[0]?.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" }) || "—"}</td><td>{customer.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
      <td><Link className="view-btn action-btn" href={`/admin/customers/${customer.id}`}>View</Link></td>
    </tr>)}</tbody></table></div>}
    <nav className="admin-pagination" aria-label="Customers pagination"><span>Page {currentPage} of {totalPages} · {totalCount} total</span><div>{currentPage > 1 ? <Link className="admin-btn admin-btn-outline" href={pageHref(currentPage - 1)}>Previous</Link> : <span className="admin-btn admin-btn-disabled">Previous</span>}{currentPage < totalPages ? <Link className="admin-btn admin-btn-outline" href={pageHref(currentPage + 1)}>Next</Link> : <span className="admin-btn admin-btn-disabled">Next</span>}</div></nav>
  </div>;
}
