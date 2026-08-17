import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/security";
import type { AdminPermission } from "@/lib/admin-rbac";
import { hasAdminPermission } from "@/lib/admin-rbac";
import type { AdminRole } from "@prisma/client";

export const ADMIN_COOKIE = "blackxju_admin";

export interface AdminContext {
  id: string;
  adminId: string;
  email: string;
  name: string;
  role: AdminRole;
  sub: string;
  kind: "admin";
}

export async function getAdminSession(): Promise<AdminContext | null> {
  try {
    const token = (await cookies()).get(ADMIN_COOKIE)?.value;
    if (!token) return null;
    const session = await verifySession(token);
    if (session.kind !== "admin" || !session.sub) return null;
    const adminUser = await db.adminUser.findUnique({ where: { id: String(session.sub) } });
    if (!adminUser?.active || adminUser.role !== session.role || adminUser.sessionVersion !== Number(session.sessionVersion ?? 0)) return null;
    return { id: adminUser.id, adminId: adminUser.id, email: adminUser.email, name: adminUser.name, role: adminUser.role, sub: adminUser.id, kind: "admin" };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminContext> {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login?session=invalid");
  return admin;
}

export async function requireAdminPermission(permission: AdminPermission): Promise<AdminContext> {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/login?session=invalid");
  if (!hasAdminPermission(admin.role, permission)) redirect("/admin/forbidden");
  return admin;
}
