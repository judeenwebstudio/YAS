import Link from "next/link";
import { AdminSidebarNav } from "@/components/admin/admin-sidebar-nav";
import { YasLogo } from "@/components/brand/yas-logo";
import { getAdminSession } from "@/lib/admin";

function AdminBrand({ login = false }: { login?: boolean }) {
  return (
    <div className={`admin-brand${login ? " login-brand" : ""}`}>
      <YasLogo variant="light" size="admin" />
    </div>
  );
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminSession();
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/admin" aria-label="YAS admin home">
          <AdminBrand />
        </Link>
        <div className="admin-sidebar-label">CONTROL ROOM</div>
        <AdminSidebarNav role={admin?.role} />
      </aside>
      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
