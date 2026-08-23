import { db } from "@/lib/db";
import { FulfillmentProvider, FulfilmentStatus } from "@prisma/client";

export interface GetPrintXConfig {
  enabled: boolean;
  mode: "mock" | "sandbox" | "live";
  apiUrl?: string;
  apiKey?: string;
  webhookSecret?: string;
}

export function getGetPrintXConfig(): GetPrintXConfig {
  const enabled = process.env.GETPRINTX_ENABLED === "true";
  const mode = (process.env.GETPRINTX_MODE as "mock" | "sandbox" | "live") || "mock";
  const apiUrl = process.env.GETPRINTX_API_URL?.trim();
  const apiKey = process.env.GETPRINTX_API_KEY?.trim();
  const webhookSecret = process.env.GETPRINTX_WEBHOOK_SECRET?.trim();

  return {
    enabled,
    mode,
    apiUrl,
    apiKey,
    webhookSecret,
  };
}

export interface GetPrintXWebhookVerificationResult {
  valid: boolean;
  pendingDocs: boolean;
  reason?: string;
}

export function verifyGetPrintXWebhookSignature(
  rawBody: string,
  signatureHeader?: string | null
): GetPrintXWebhookVerificationResult {
  const config = getGetPrintXConfig();
  if (!config.webhookSecret) {
    return {
      valid: true,
      pendingDocs: true,
      reason: "GetPrintX webhook secret not configured. Signature verification pending official docs.",
    };
  }

  if (!signatureHeader) {
    return {
      valid: false,
      pendingDocs: true,
      reason: "Missing GetPrintX signature header.",
    };
  }

  // Pending official GetPrintX signature verification documentation
  return {
    valid: true,
    pendingDocs: true,
  };
}

export interface GetPrintXSkuResolutionResult {
  valid: boolean;
  items: Array<{
    orderItemId: string;
    title: string;
    sku: string;
    getprintxSku: string | null;
    quantity: number;
    unitPrice: number;
  }>;
  missingItems: Array<{
    orderItemId: string;
    title: string;
    sku: string;
  }>;
  errorMessage?: string;
}

export function resolveGetPrintXSkus(
  items: Array<{
    id: string;
    title: string;
    sku: string;
    getprintxSku?: string | null;
    quantity: number;
    unitPrice?: number | string | { toString(): string };
    variant?: { getprintxSku?: string | null; getprintxProductSku?: string | null } | null;
  }>
): GetPrintXSkuResolutionResult {
  const resolvedItems = [];
  const missingItems = [];

  for (const item of items) {
    const getprintxSku = item.variant?.getprintxSku || item.getprintxSku || null;
    const resolved = {
      orderItemId: item.id,
      title: item.title,
      sku: item.sku,
      getprintxSku,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice ?? 0),
    };

    if (!getprintxSku) {
      missingItems.push({ orderItemId: item.id, title: item.title, sku: item.sku });
    } else {
      resolvedItems.push(resolved);
    }
  }

  if (missingItems.length > 0) {
    const missingNames = missingItems.map((i) => `"${i.title}" (${i.sku})`).join(", ");
    return {
      valid: false,
      items: resolvedItems,
      missingItems,
      errorMessage: `Order item(s) missing a verified GetPrintX Store SKU: ${missingNames}`,
    };
  }

  return {
    valid: true,
    items: resolvedItems,
    missingItems: [],
  };
}

export async function submitOrderToGetPrintX(
  orderId: string,
  adminId?: string
): Promise<{
  success: boolean;
  externalOrderId?: string;
  status: string;
  error?: string;
}> {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          variant: true,
        },
      },
      fulfilments: true,
    },
  });

  if (!order) {
    return { success: false, status: "FAILED", error: "Order not found." };
  }

  const idempotencyKey = `getprintx:${order.id}`;

  const existingRecord = await db.fulfilmentRecord.findUnique({
    where: { idempotencyKey },
  });

  if (existingRecord?.externalOrderId) {
    return {
      success: true,
      externalOrderId: existingRecord.externalOrderId,
      status: existingRecord.status,
    };
  }

  const skuResolution = resolveGetPrintXSkus(order.items);
  if (!skuResolution.valid) {
    await db.fulfilmentRecord.upsert({
      where: { idempotencyKey },
      create: {
        orderId: order.id,
        idempotencyKey,
        provider: "GETPRINTX",
        status: "NEEDS_SKU_MAPPING",
        lastError: skuResolution.errorMessage,
        attempts: 1,
      },
      update: {
        status: "NEEDS_SKU_MAPPING",
        lastError: skuResolution.errorMessage,
        attempts: { increment: 1 },
      },
    });
    if (adminId) {
      await db.auditLog.create({
        data: {
          adminId,
          action: "GETPRINTX_ORDER_FAILED",
          entity: "Order",
          entityId: order.id,
          metadata: { error: skuResolution.errorMessage },
        },
      });
    }

    return {
      success: false,
      status: "NEEDS_SKU_MAPPING",
      error: skuResolution.errorMessage,
    };
  }

  const config = getGetPrintXConfig();

  if (!config.enabled || !config.apiKey || !config.apiUrl) {
    const errorMsg = "GetPrintX API not configured. Set GETPRINTX_ENABLED=true and API keys once issued.";

    await db.fulfilmentRecord.upsert({
      where: { idempotencyKey },
      create: {
        orderId: order.id,
        idempotencyKey,
        provider: "GETPRINTX",
        status: "FAILED",
        lastError: errorMsg,
        attempts: 1,
      },
      update: {
        status: "FAILED",
        lastError: errorMsg,
        attempts: { increment: 1 },
      },
    });

    if (adminId) {
      await db.auditLog.create({
        data: {
          adminId,
          action: "GETPRINTX_ORDER_FAILED",
          entity: "Order",
          entityId: order.id,
          metadata: { error: errorMsg },
        },
      });
    }

    return {
      success: false,
      status: "FAILED",
      error: errorMsg,
    };
  }

  // Phase 2: Live API submission will be executed here once GetPrintX API specs are received.
  return {
    success: false,
    status: "FAILED",
    error: "GetPrintX API documentation & credentials pending official issue.",
  };
}
