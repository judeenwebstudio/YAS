import Link from "next/link";
import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import {
  auditDateInput,
  auditQueryParams,
  auditResult,
  auditSummary,
  buildAuditWhere,
  parseAuditFilters,
} from "@/lib/audit-log";

const PAGE_SIZE = 25;
export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPermission("audit.view");
  const raw = await searchParams,
    filters = parseAuditFilters(raw),
    n = Number(Array.isArray(raw.page) ? raw.page[0] : raw.page),
    page = Number.isFinite(n) && n > 0 ? Math.trunc(n) : 1,
    where = await buildAuditWhere(filters);
  const [total, actions, admins, entities] = await Promise.all([
      db.auditLog.count({ where }),
      db.auditLog.findMany({
        distinct: ["action"],
        select: { action: true },
        orderBy: { action: "asc" },
      }),
      db.adminUser.findMany({
        where: { auditLogs: { some: {} } },
        select: { id: true, name: true, email: true },
        orderBy: { name: "asc" },
      }),
      db.auditLog.findMany({
        distinct: ["entity"],
        select: { entity: true },
        orderBy: { entity: "asc" },
      }),
    ]),
    pages = Math.max(1, Math.ceil(total / PAGE_SIZE)),
    current = Math.min(page, pages),
    logs = await db.auditLog.findMany({
      where,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        metadata: true,
        createdAt: true,
        admin: { select: { email: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (current - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    href = (p: number) => `/admin/audit?${auditQueryParams(filters, p)}`,
    exportHref = `/api/admin/audit/export?${auditQueryParams(filters)}`;
  return (
    <div className="admin-page">
      <div className="admin-top">
        <div>
          <span className="eyebrow">ADMIN AUDIT</span>
          <h1>Audit logs</h1>
          <p>Immutable administrative and operational security events.</p>
        </div>
        <a className="admin-btn admin-btn-outline" href={exportHref}>
          Export filtered CSV
        </a>
      </div>
      <form className="admin-audit-filters">
        <label className="admin-audit-search">
          Search
          <input
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Action, admin, entity ID, order or customer"
          />
        </label>
        <label>
          Action
          <select name="action" defaultValue={filters.action}>
            <option value="">All actions</option>
            {actions.map((x) => (
              <option key={x.action}>{x.action}</option>
            ))}
          </select>
        </label>
        <label>
          Admin
          <select name="adminId" defaultValue={filters.adminId}>
            <option value="">All admins</option>
            {admins.map((a) => (
              <option value={a.id} key={a.id}>
                {a.name} · {a.email}
              </option>
            ))}
          </select>
        </label>
        <label>
          Entity
          <select name="entity" defaultValue={filters.entity}>
            <option value="">All entities</option>
            {entities.map((x) => (
              <option key={x.entity}>{x.entity}</option>
            ))}
          </select>
        </label>
        <label>
          Result
          <select name="result" defaultValue={filters.result}>
            <option value="">Any result</option>
            <option value="success">Success/non-failure</option>
            <option value="failure">Failure</option>
          </select>
        </label>
        <label>
          From
          <input
            name="from"
            type="date"
            defaultValue={auditDateInput(filters.from)}
          />
        </label>
        <label>
          To
          <input
            name="to"
            type="date"
            defaultValue={auditDateInput(filters.to)}
          />
        </label>
        <div className="admin-filter-actions">
          <button className="admin-btn admin-btn-primary">Apply</button>
          <Link className="admin-btn admin-btn-outline" href="/admin/audit">
            Reset
          </Link>
        </div>
      </form>
      {logs.length ? (
        <div className="table-responsive admin-orders-table-wrap">
          <table className="admin-table admin-audit-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Action</th>
                <th>Admin</th>
                <th>Entity</th>
                <th>Reference</th>
                <th>Result</th>
                <th>Safe summary</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>
                    {log.createdAt.toLocaleString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}
                  </td>
                  <td>
                    <code>{log.action}</code>
                  </td>
                  <td>
                    <strong>{log.admin.name}</strong>
                    <small>{log.admin.email}</small>
                  </td>
                  <td>{log.entity}</td>
                  <td>
                    <code>{log.entityId || "—"}</code>
                  </td>
                  <td>
                    <span
                      className={`audit-result ${auditResult(log.action, log.metadata).toLowerCase()}`}
                    >
                      {auditResult(log.action, log.metadata)}
                    </span>
                  </td>
                  <td className="audit-summary">
                    {auditSummary(log.metadata)}
                  </td>
                  <td>
                    <Link
                      className="admin-btn admin-btn-outline"
                      href={`/admin/audit/${log.id}`}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-table">
          <h4>No audit records match these filters</h4>
        </div>
      )}
      <nav className="admin-pagination">
        <span>
          Page {current} of {pages} · {total} records
        </span>
        <div>
          {current > 1 ? (
            <Link
              className="admin-btn admin-btn-outline"
              href={href(current - 1)}
            >
              Previous
            </Link>
          ) : null}
          {current < pages ? (
            <Link
              className="admin-btn admin-btn-outline"
              href={href(current + 1)}
            >
              Next
            </Link>
          ) : null}
        </div>
      </nav>
    </div>
  );
}
