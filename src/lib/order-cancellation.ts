import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

const PROVIDER_ACTIVE_STATUSES = ["QUEUED", "SUBMITTED", "PROCESSING", "IN_PRODUCTION", "READY_TO_SHIP", "SHIPPED", "IN_TRANSIT", "DELIVERED"] as const;

export class OrderCancellationError extends Error {
  constructor(message: string, public statusCode = 409) {
    super(message);
    this.name = "OrderCancellationError";
  }
}

export function cancellationBlockReason(order: {
  paymentMethod: string;
  status: string;
  inventoryRestoredAt?: Date | null;
  shipment?: { status: string } | null;
  fulfilments?: Array<{ status: string; externalOrderId?: string | null }>;
}) {
  if (order.paymentMethod !== "COD") return "Only COD orders can be rejected through this workflow.";
  if (order.status === "CANCELLED" && order.inventoryRestoredAt) return null;
  const providerActive = order.fulfilments?.some((record) => record.externalOrderId || PROVIDER_ACTIVE_STATUSES.includes(record.status as typeof PROVIDER_ACTIVE_STATUSES[number]));
  if (providerActive) return "Order has already entered Qikink fulfilment. Reconcile and cancel it with Qikink before changing local inventory.";
  if (["SHIPPED", "DELIVERED"].includes(order.status) || ["SHIPPED", "IN_TRANSIT", "DELIVERED"].includes(order.shipment?.status ?? "")) {
    return "Shipped or delivered orders cannot be cancelled through COD review.";
  }
  return null;
}

export async function cancelCodOrder(orderId: string, adminId: string, reason = "COD rejected") {
  const safeReason = reason.trim().slice(0, 250) || "COD rejected";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await db.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id: orderId },
          include: { items: true, shipment: true, fulfilments: { where: { provider: "QIKINK" } } },
        });
        if (!order) throw new OrderCancellationError("Order not found.", 404);

        const blocked = cancellationBlockReason(order);
        if (blocked) throw new OrderCancellationError(blocked);
        if (order.status === "CANCELLED" && order.inventoryRestoredAt) {
          return { order, inventoryRestored: false, idempotent: true };
        }

        const now = new Date();
        const claim = await tx.order.updateMany({
          where: { id: order.id, paymentMethod: "COD", inventoryRestoredAt: null },
          data: { status: "CANCELLED", codStatus: "REJECTED", cancelledAt: now, cancellationReason: safeReason, inventoryRestoredAt: now },
        });
        if (claim.count !== 1) {
          const current = await tx.order.findUnique({ where: { id: order.id } });
          if (current?.status === "CANCELLED" && current.inventoryRestoredAt) return { order: current, inventoryRestored: false, idempotent: true };
          throw new OrderCancellationError("Order cancellation state changed. Refresh and try again.");
        }

        for (const item of order.items) {
          const restored = await tx.productVariant.updateMany({ where: { id: item.variantId }, data: { stock: { increment: item.quantity }, inStock: true } });
          if (restored.count !== 1) throw new OrderCancellationError(`Could not restore inventory for order item '${item.title}'.`);
        }
        await tx.fulfilmentRecord.updateMany({
          where: { orderId: order.id, provider: "QIKINK", externalOrderId: null, status: { in: ["NOT_SUBMITTED", "FAILED", "NEEDS_SKU_MAPPING"] } },
          data: { status: "CANCELLED", lastError: "Cancelled locally before provider submission." },
        });
        await tx.auditLog.createMany({ data: [
          { adminId, action: "COD_CANCELLATION_SUCCEEDED", entity: "Order", entityId: order.id, metadata: { reason: safeReason } },
          { adminId, action: "ORDER_INVENTORY_RESTORED", entity: "Order", entityId: order.id, metadata: { items: order.items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })) } },
        ] });
        const updated = await tx.order.findUniqueOrThrow({ where: { id: order.id } });
        return { order: updated, inventoryRestored: true, idempotent: false };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, maxWait: 10_000, timeout: 30_000 });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034" && attempt < 2) continue;
      throw error;
    }
  }
  throw new OrderCancellationError("Cancellation could not acquire a safe inventory transaction. Try again.");
}
