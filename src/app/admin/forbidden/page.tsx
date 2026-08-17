import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin";

export default async function AdminForbiddenPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login?session=invalid");

  return (
    <div className="admin-page">
      <div className="admin-content-card">
        <span className="eyebrow">ACCESS DENIED</span>
        <h1>Permission required</h1>
        <p>Your admin account does not have permission to open this area.</p>
        <Link className="admin-btn admin-btn-primary" href="/admin">
          Return to dashboard
        </Link>
      </div>
    </div>
  );
}
