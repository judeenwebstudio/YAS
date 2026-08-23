import { db } from "@/lib/db";
import { FulfillmentProvider, FulfilmentStatus } from "@prisma/client";
import { submitOrderToFulfilment, syncQikinkOrderStatus } from "@/lib/fulfilment";
import { submitOrderToGetPrintX } from "@/lib/getprintx";

export interface FulfilmentRouterResult {
  success: boolean;
  provider: FulfillmentProvider;
  externalOrderId?: string;
  status: string;
  error?: string;
}

export async function resolveOrderFulfilmentProvider(orderId: string): Promise<FulfillmentProvider> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: { select: { fulfillmentProvider: true } },
          variant: { select: { fulfillmentProvider: true } },
        },
      },
    },
  });

  if (!order || order.items.length === 0) return "QIKINK";

  const firstItem = order.items[0];
  const itemProvider =
    firstItem.variant?.fulfillmentProvider ||
    firstItem.product?.fulfillmentProvider ||
    firstItem.fulfillmentProvider ||
    "QIKINK";

  return itemProvider;
}

export async function dispatchOrderFulfilment(
  orderId: string,
  adminId?: string
): Promise<FulfilmentRouterResult> {
  const provider = await resolveOrderFulfilmentProvider(orderId);

  if (provider === "MANUAL") {
    const idempotencyKey = `manual:${orderId}`;

    await db.fulfilmentRecord.upsert({
      where: { idempotencyKey },
      create: {
        orderId,
        idempotencyKey,
        provider: "MANUAL",
        status: "SUBMITTED",
        lastError: null,
      },
      update: {
        provider: "MANUAL",
        status: "SUBMITTED",
        lastError: null,
      },
    });

    await db.order.update({
      where: { id: orderId },
      data: {
        status: "CONFIRMED",
      },
    });

    if (adminId) {
      await db.auditLog.create({
        data: {
          adminId,
          action: "MANUAL_FULFILMENT_ASSIGNED",
          entity: "Order",
          entityId: orderId,
          metadata: { provider: "MANUAL" },
        },
      });
    }

    return {
      success: true,
      provider: "MANUAL",
      status: "SUBMITTED",
    };
  }

  if (provider === "GETPRINTX") {
    const result = await submitOrderToGetPrintX(orderId, adminId);
    return {
      ...result,
      provider: "GETPRINTX",
    };
  }

  const result = await submitOrderToFulfilment(orderId, adminId);
  return {
    ...result,
    provider: "QIKINK",
  };
}

export async function changeOrderFulfilmentProvider(
  orderId: string,
  newProvider: FulfillmentProvider,
  adminId: string
): Promise<{ success: boolean; error?: string }> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      fulfilments: true,
      items: true,
    },
  });

  if (!order) {
    return { success: false, error: "Order not found." };
  }

  const activeFulfilment = order.fulfilments.find(
    (f) =>
      f.externalOrderId ||
      ["SUBMITTED", "PROCESSING", "IN_PRODUCTION", "READY_TO_SHIP", "SHIPPED", "IN_TRANSIT", "DELIVERED"].includes(
        f.status
      )
  );

  if (activeFulfilment) {
    return {
      success: false,
      error: `Cannot change fulfilment provider after external fulfilment has been accepted (${activeFulfilment.provider} order: ${activeFulfilment.externalOrderId || activeFulfilment.status}).`,
    };
  }

  await db.$transaction(async (tx) => {
    for (const item of order.items) {
      await tx.orderItem.update({
        where: { id: item.id },
        data: { fulfillmentProvider: newProvider },
      });
    }

    await tx.auditLog.create({
      data: {
        adminId,
        action: "FULFILLMENT_PROVIDER_CHANGED",
        entity: "Order",
        entityId: orderId,
        metadata: { newProvider },
      },
    });
  });

  return { success: true };
}
