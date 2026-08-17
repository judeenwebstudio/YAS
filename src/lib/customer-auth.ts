import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifySession } from "@/lib/security";

export const CUSTOMER_COOKIE = "yas_customer";

export async function getCustomerSession() {
  const token = (await cookies()).get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  try {
    const payload = await verifySession(token);
    if (payload.kind !== "customer" || !payload.sub) return null;
    const customerId = String(payload.sub);
    const customer = await db.customer.findUnique({ where: { id: customerId }, select: { sessionVersion: true, isActive: true } });
    if (!customer?.isActive) return null;
    const tokenVersion = typeof payload.sessionVersion === "number" ? payload.sessionVersion : 0;
    if (tokenVersion !== customer.sessionVersion) return null;
    return { customerId };
  } catch { return null; }
}

export async function getCurrentCustomer() {
  const session = await getCustomerSession();
  return session ? db.customer.findUnique({ where: { id: session.customerId } }) : null;
}

export async function requireCustomer() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login?next=/account");
  return customer;
}
