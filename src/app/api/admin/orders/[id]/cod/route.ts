import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { sendCodApprovalEmail } from "@/lib/email";
import { cancelCodOrder, OrderCancellationError } from "@/lib/order-cancellation";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const { action, reason } = await request.json();

    if (!["APPROVED", "REJECTED"].includes(action)) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    if (action === "REJECTED") {
      await db.auditLog.create({ data: { adminId: String(admin.sub), action: "COD_CANCELLATION_REQUESTED", entity: "Order", entityId: id, metadata: { reason: typeof reason === "string" ? reason.slice(0, 250) : "COD rejected" } } });
      try {
        const result = await cancelCodOrder(id, String(admin.sub), typeof reason === "string" ? reason : "COD rejected");
        return NextResponse.json(result);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Cancellation failed.";
        await db.auditLog.create({ data: { adminId: String(admin.sub), action: "COD_CANCELLATION_BLOCKED", entity: "Order", entityId: id, metadata: { error: message } } });
        return NextResponse.json({ error: message }, { status: error instanceof OrderCancellationError ? error.statusCode : 500 });
      }
    }

    const order = await db.order.update({
      where: { id, paymentMethod: "COD" },
      data: {
        codStatus: action,
        status: "CONFIRMED",
      },
    });

    await db.auditLog.create({
      data: {
        adminId: String(admin.sub),
        action: `COD_${action}`,
        entity: "Order",
        entityId: id,
      },
    });

    // Approval and provider submission are intentionally separate admin actions.
    if (action === "APPROVED") {
      sendCodApprovalEmail(id).catch((err) => {
        console.error("[Email Error] Failed to send COD approval email:", err);
      });

    }

    return NextResponse.json(order);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unauthorized or unavailable" }, { status: 401 });
  }
}
