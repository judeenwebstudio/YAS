import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { getAdminSession } from "@/lib/admin";

export default async function AdminLoginPage() {
  if (await getAdminSession()) redirect("/admin");
  return <section className="admin-login"><AdminLoginForm/></section>;
}
