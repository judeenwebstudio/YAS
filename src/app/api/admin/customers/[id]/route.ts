import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/security";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const ip = request.headers.get("x-forwarded-for") ?? "local";
    if (!rateLimit(`admin-customer-status:${admin.id}:${ip}`, 20, 300_000)) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const action = body.action === "disable" || body.action === "enable" ? body.action : null;
    if (!id || !action) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    const customer = await db.customer.findUnique({ where: { id }, select: { id: true, isActive: true } });
    if (!customer) return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    const nextActive = action === "enable";
    if (customer.isActive !== nextActive) {
      await db.$transaction(async (tx) => {
        await tx.customer.update({ where: { id }, data: { isActive: nextActive, sessionVersion: { increment: 1 } } });
        await tx.auditLog.create({
          data: { adminId: admin.id, action: nextActive ? "CUSTOMER_ENABLED" : "CUSTOMER_DISABLED", entity: "Customer", entityId: id, metadata: { accountActive: nextActive } },
        });
      });
    }
    return NextResponse.json({ success: true, isActive: nextActive });
  } catch {
    return NextResponse.json({ error: "Unable to update customer account." }, { status: 401 });
  }
}
