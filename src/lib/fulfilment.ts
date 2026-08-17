import { db } from "@/lib/db";
import { getQikinkLiveConfig, getQikinkLiveToken, getQikinkSandboxToken, qikinkRateLimiter } from "./qikink";
import {
  QikinkInvalidCredentialsError,
  QikinkMalformedResponseError,
  QikinkRateLimitError,
  QikinkUnavailableError,
} from "./qikink-errors";
import { FulfilmentStatus } from "@prisma/client";

function safeProviderError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Qikink operation failed.";
  return message
    .replace(/(access[_-]?token|client[_-]?secret|authorization)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]")
    .slice(0, 500);
}

export type FulfilmentOrder = {
  id: string;
  orderNumber: string;
  items: { sku: string; quantity: number }[];
  address: Record<string, string>;
  rawQikinkPayload?: QikinkCreateOrderPayload;
};

export type FulfilmentResult = {
  externalOrderId: string;
  status: string;
  responsePayload?: Record<string, unknown>;
};

export interface FulfilmentService {
  submit(order: FulfilmentOrder, idempotencyKey: string): Promise<FulfilmentResult>;
  sync(externalOrderId: string): Promise<QikinkSingleOrderResponse>;
}

export interface QikinkLineItem {
  search_from_my_products: 0 | 1;
  sku: string;
  quantity: number;
  price: number;
}

export interface QikinkShippingAddress {
  first_name: string;
  last_name: string;
  address1: string;
  address2?: string;
  city: string;
  province: string;
  zip: string;
  country_code: "IN";
  phone: string;
  email: string;
}

export interface QikinkCreateOrderPayload {
  order_number: string;
  qikink_shipping: 1;
  gateway: "COD" | "Prepaid";
  total_order_value: number;
  line_items: QikinkLineItem[];
  shipping_address: QikinkShippingAddress;
}

export interface QikinkSingleOrderResponse {
  order_id: number | string;
  created_on?: string;
  live_date?: string;
  status: string;
  shipping_type?: string;
  payment_type?: string;
  total_order_value?: string | number;
  line_items?: Array<{
    sku: string;
    quantity: number;
    price?: number | string;
    designs?: Array<{
      design_code?: string;
      placement?: string;
      height_inches?: number;
      width_inches?: number;
      design_url?: string;
      mockup_url?: string;
    }>;
  }>;
  shipping?: {
    first_name?: string | null;
    last_name?: string | null;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
    zip?: string | null;
    province?: string | null;
    country_code?: string | null;
    awb?: number | string | null;
    tracking_link?: string | null;
    courier?: string | null;
    courier_name?: string | null;
  } | null;
}

export interface ResolvedItemSku {
  orderItemId: string;
  title: string;
  sku: string;
  qikinkSku: string | null;
  quantity: number;
  unitPrice?: number;
}

export interface OrderSkuResolutionResult {
  valid: boolean;
  items: ResolvedItemSku[];
  missingItems: ResolvedItemSku[];
  errorMessage?: string;
}

export function mapQikinkStatusToFulfilmentStatus(rawStatus: string): FulfilmentStatus {
  const normalized = (rawStatus || "").trim().toLowerCase();

  switch (normalized) {
    case "order placed":
    case "order received":
    case "submitted":
      return "SUBMITTED";

    case "processing":
    case "in process":
    case "accepted":
      return "PROCESSING";

    case "in production":
    case "printing":
    case "production":
      return "IN_PRODUCTION";

    case "ready to ship":
    case "packed":
    case "dispatched":
      return "READY_TO_SHIP";

    case "shipped":
      return "SHIPPED";

    case "in transit":
    case "out for delivery":
      return "IN_TRANSIT";

    case "delivered":
    case "completed":
      return "DELIVERED";

    case "cancelled":
    case "canceled":
      return "CANCELLED";

    case "returned":
      return "RETURNED";

    case "rto":
    case "return to origin":
      return "RTO";

    case "exception":
    case "on hold":
    case "failed":
      return "EXCEPTION";

    default:
      console.warn(`[Qikink Sync] Unmapped Qikink status string received: "${rawStatus}"`);
      return "PROCESSING";
  }
}

export function resolveOrderSkus(
  items: Array<{
    id: string;
    title: string;
    sku: string;
    qikinkSku?: string | null;
    quantity: number;
    unitPrice?: number | string | { toString(): string };
    variant?: { qikinkSku?: string | null; qikinkProductSku?: string | null; size?: string; colour?: string } | null;
  }>
): OrderSkuResolutionResult {
  const resolvedItems: ResolvedItemSku[] = [];
  const missingItems: ResolvedItemSku[] = [];

  for (const item of items) {
    // The current variant mapping is authoritative. The OrderItem value is only a
    // historical snapshot and must never silently override a verified Store SKU.
    const qikinkSku = item.variant?.qikinkSku || null;
    const resolved: ResolvedItemSku = {
      orderItemId: item.id,
      title: item.title,
      sku: item.sku,
      qikinkSku,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice ?? 0),
    };

    if (!qikinkSku) {
      missingItems.push(resolved);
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
      errorMessage: `Order item(s) missing a verified Qikink My Products Store SKU: ${missingNames}`,
    };
  }

  return {
    valid: true,
    items: resolvedItems,
    missingItems: [],
  };
}

export function buildQikinkCreateOrderPayload(
  order: {
    orderNumber: string;
    paymentMethod: string;
    total: number | string | { toString(): string };
    shippingAddress: unknown;
    email: string;
    phone: string;
    fullName: string;
  },
  resolvedSkus: ResolvedItemSku[]
): QikinkCreateOrderPayload {
  const addr = (typeof order.shippingAddress === "string"
    ? JSON.parse(order.shippingAddress)
    : order.shippingAddress) as Record<string, string> || {};

  const gateway: "COD" | "Prepaid" = order.paymentMethod === "COD" ? "COD" : "Prepaid";

  return {
    order_number: order.orderNumber,
    qikink_shipping: 1,
    gateway,
    total_order_value: Number(order.total),
    line_items: resolvedSkus.map((item) => ({
      search_from_my_products: 1,
      sku: item.qikinkSku!,
      quantity: item.quantity,
      price: Number(item.unitPrice ?? 0),
    })),
    shipping_address: {
      first_name: addr.fullName || order.fullName || "Customer",
      last_name: "",
      address1: addr.address || addr.line1 || "Line 1",
      address2: addr.addressLine2 || addr.landmark || addr.line2 || "",
      city: addr.city || "City",
      province: addr.state || "State",
      zip: String(addr.pinCode || addr.pincode || "000000"),
      country_code: "IN",
      phone: addr.phone || order.phone || "",
      email: addr.email || order.email || "",
    },
  };
}

export interface OrderEligibilityResult {
  eligible: boolean;
  reason?: string;
}

export function checkOrderEligibility(order: {
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  codStatus: string;
  fulfilments?: Array<{ status: string; externalOrderId?: string | null }>;
}): OrderEligibilityResult {
  if (order.status === "CANCELLED") {
    return { eligible: false, reason: "Order is cancelled." };
  }

  const hasActiveSubmission = order.fulfilments?.some(
    (f) =>
      f.externalOrderId ||
      f.status === "SUBMITTED" ||
      f.status === "PROCESSING" ||
      f.status === "IN_PRODUCTION" ||
      f.status === "READY_TO_SHIP" ||
      f.status === "SHIPPED" ||
      f.status === "IN_TRANSIT" ||
      f.status === "DELIVERED"
  );

  if (hasActiveSubmission) {
    return { eligible: false, reason: "Order has already been submitted to Qikink." };
  }

  if (order.paymentMethod === "COD") {
    if (order.codStatus === "REJECTED") {
      return { eligible: false, reason: "COD order was rejected by admin." };
    }
    if (order.codStatus !== "APPROVED") {
      return { eligible: false, reason: "COD order requires admin approval before Qikink submission." };
    }
  } else {
    if (order.paymentStatus !== "PAID") {
      return { eligible: false, reason: "Prepaid order payment is not verified/paid." };
    }
  }

  return { eligible: true };
}

const mockStore = new Map<string, FulfilmentResult>();

export class MockQikinkAdapter implements FulfilmentService {
  async submit(order: FulfilmentOrder, key: string) {
    const found = mockStore.get(key);
    if (found) return found;
    const result = { externalOrderId: `QK-MOCK-${order.orderNumber}`, status: "SUBMITTED" };
    mockStore.set(key, result);
    return result;
  }

  async sync(externalOrderId: string): Promise<QikinkSingleOrderResponse> {
    return {
      order_id: externalOrderId,
      status: "In Production",
      shipping: {
        awb: `AWB-${externalOrderId.slice(-6)}`,
        tracking_link: `https://courierupdates.com/?awb=${externalOrderId.slice(-6)}`,
      },
    };
  }
}

export class QikinkSandboxAdapter implements FulfilmentService {
  protected baseUrl = process.env.QIKINK_SANDBOX_URL || "https://sandbox.qikink.com";
  protected mode: "sandbox" | "live" = "sandbox";

  async getToken(forceRefresh = false): Promise<string> {
    return getQikinkSandboxToken(forceRefresh);
  }

  async submit(order: FulfilmentOrder, key: string): Promise<FulfilmentResult> {
    qikinkRateLimiter.checkAndRecord();
    const clientId = process.env.QIKINK_CLIENT_ID;
    console.log(`[Qikink ${this.mode}] Submitting order ${order.orderNumber} with idempotency key: ${key}`);

    if (!clientId) {
      throw new QikinkInvalidCredentialsError("QIKINK_CLIENT_ID environment variable is missing.");
    }

    let token = await this.getToken();
    const endpoint = `${this.baseUrl.replace(/\/+$/, "")}/api/order/create`;
    const payload = order.rawQikinkPayload;

    if (!payload) {
      throw new Error("Missing structured Qikink order payload for submission.");
    }
    // The payload decides between My Products (1) and catalogue mode (0).
    // Never rewrite a verified Store SKU submission into catalogue mode.
    const providerPayload = payload;

    const sendRequest = async (accessToken: string) => {
      return fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ClientId: clientId,
          Accesstoken: accessToken,
        },
        body: JSON.stringify(providerPayload),
      });
    };

    let response = await sendRequest(token);

    if (response.status === 401 || response.status === 403) {
      console.warn(`[Qikink ${this.mode}] Access token expired or invalid (HTTP 401/403). Refreshing token once...`);
      token = await this.getToken(true);
      response = await sendRequest(token);
    }

    if (response.status === 401 || response.status === 403) {
      throw new QikinkInvalidCredentialsError(`Qikink ${this.mode} returned 401/403 Unauthorized after token refresh.`);
    }

    if (response.status === 429) {
      throw new QikinkRateLimitError();
    }

    if (!response.ok) {
      let errText = "";
      try {
        errText = await response.text();
      } catch {}
      throw new QikinkUnavailableError(`Qikink order creation failed (HTTP ${response.status}): ${safeProviderError(new Error(errText))}`);
    }

    let data: Record<string, unknown>;
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      throw new QikinkMalformedResponseError("Qikink response was not valid JSON.");
    }

    if (data.status === "error" || (typeof data.error === "string" && data.error)) {
      const errMsg = (data.message as string) || (data.error as string) || "Qikink rejected order creation.";
      throw new Error(errMsg);
    }

    const externalOrderId = String(
      data.order_id || data.qikink_order_id || data.id || data.order_number || ""
    );

    if (!externalOrderId) {
      throw new QikinkMalformedResponseError("Qikink order creation response missing 'order_id'.");
    }

    return {
      externalOrderId,
      status: "SUBMITTED",
      responsePayload: {
        order_id: externalOrderId,
        status: data.status,
        status_code: data.status_code,
        message: data.message,
      },
    };
  }

  async sync(externalOrderId: string): Promise<QikinkSingleOrderResponse> {
    qikinkRateLimiter.checkAndRecord();
    const clientId = process.env.QIKINK_CLIENT_ID;

    if (!clientId) {
      throw new QikinkInvalidCredentialsError("QIKINK_CLIENT_ID environment variable is missing.");
    }

    if (!externalOrderId) {
      throw new Error("Missing externalOrderId for Qikink order sync.");
    }

    let token = await this.getToken();
    const endpoint = `${this.baseUrl.replace(/\/+$/, "")}/api/order?id=${encodeURIComponent(externalOrderId)}`;

    console.log(`[Qikink ${this.mode} sync] Requesting provider order status.`);

    const sendRequest = async (accessToken: string) => {
      return fetch(endpoint, {
        method: "GET",
        headers: {
          ClientId: clientId,
          Accesstoken: accessToken,
        },
      });
    };

    let response = await sendRequest(token);

    if (response.status === 401 || response.status === 403) {
      console.warn(`[Qikink ${this.mode} sync] Access token expired or invalid (HTTP 401/403). Refreshing token once...`);
      token = await this.getToken(true);
      response = await sendRequest(token);
    }

    if (response.status === 401 || response.status === 403) {
      throw new QikinkInvalidCredentialsError(`Qikink ${this.mode} returned 401/403 Unauthorized after token refresh.`);
    }

    if (response.status === 429) {
      throw new QikinkRateLimitError();
    }

    if (response.status === 404) {
      throw new QikinkUnavailableError(`Qikink order ID '${externalOrderId}' was not found on Qikink server (HTTP 404).`);
    }

    if (!response.ok) {
      let errText = "";
      try { errText = await response.text(); } catch {}
      throw new QikinkUnavailableError(`Qikink status sync error (HTTP ${response.status}): ${safeProviderError(new Error(errText))}`);
    }

    let data: QikinkSingleOrderResponse;
    try {
      data = (await response.json()) as QikinkSingleOrderResponse;
    } catch {
      throw new QikinkMalformedResponseError("Qikink single order sync response was not valid JSON.");
    }

    if (!data || typeof data !== "object") {
      throw new QikinkMalformedResponseError("Qikink single order sync returned an empty payload.");
    }

    if (!data.status && typeof (data as unknown as Record<string, unknown>).error === "string") {
      throw new Error((data as unknown as Record<string, unknown>).error as string);
    }

    return data;
  }
}

export class QikinkLiveAdapter extends QikinkSandboxAdapter {
  protected mode: "sandbox" | "live" = "live";

  constructor() {
    super();
    this.baseUrl = getQikinkLiveConfig().baseUrl;
  }

  async getToken(forceRefresh = false): Promise<string> {
    return getQikinkLiveToken(forceRefresh);
  }
}

export function getFulfilmentService(): FulfilmentService {
  const mode = process.env.QIKINK_MODE;
  if (mode === "sandbox") {
    return new QikinkSandboxAdapter();
  }
  if (mode === "live") {
    return new QikinkLiveAdapter();
  }
  return new MockQikinkAdapter();
}

export const fulfilmentService: FulfilmentService = getFulfilmentService();

export async function submitOrderToFulfilment(orderId: string, adminId?: string): Promise<{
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

  const eligibility = checkOrderEligibility(order);
  if (!eligibility.eligible) {
    return { success: false, status: "INELIGIBLE", error: eligibility.reason };
  }

  const idempotencyKey = `qikink:${order.id}`;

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

  const skuResolution = resolveOrderSkus(order.items);
  if (!skuResolution.valid) {
    await db.fulfilmentRecord.upsert({
      where: { idempotencyKey },
      create: {
        orderId: order.id,
        idempotencyKey,
        provider: "QIKINK",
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
    if (adminId) await db.auditLog.create({ data: { adminId, action: "QIKINK_SUBMISSION_FAILED", entity: "Order", entityId: order.id, metadata: { error: skuResolution.errorMessage } } });

    return {
      success: false,
      status: "NEEDS_SKU_MAPPING",
      error: skuResolution.errorMessage,
    };
  }

  const payload = buildQikinkCreateOrderPayload(order, skuResolution.items);
  const address = payload.shipping_address;
  if (
    !address.first_name.trim() ||
    !address.address1.trim() ||
    !address.city.trim() ||
    !address.province.trim() ||
    !/^\d{6}$/.test(address.zip) ||
    !/^[6-9]\d{9}$/.test(address.phone.replace(/\D/g, "")) ||
    skuResolution.items.some((item) => item.quantity < 1)
  ) {
    const error = "Complete customer name, address, city, state, valid mobile, PIN and positive item quantities are required.";
    await db.fulfilmentRecord.upsert({
      where: { idempotencyKey },
      create: { orderId: order.id, idempotencyKey, provider: "QIKINK", status: "FAILED", lastError: error, attempts: 1 },
      update: { status: "FAILED", lastError: error, attempts: { increment: 1 } },
    });
    if (adminId) await db.auditLog.create({ data: { adminId, action: "QIKINK_SUBMISSION_FAILED", entity: "Order", entityId: order.id, metadata: { error } } });
    return { success: false, status: "FAILED", error };
  }

  const fulfilmentOrder: FulfilmentOrder = {
    id: order.id,
    orderNumber: order.orderNumber,
    items: skuResolution.items.map((i) => ({ sku: i.qikinkSku!, quantity: i.quantity })),
    address: typeof order.shippingAddress === "string" ? JSON.parse(order.shippingAddress) : order.shippingAddress,
    rawQikinkPayload: payload,
  };

  const record = await db.fulfilmentRecord.upsert({
    where: { idempotencyKey },
    create: { orderId: order.id, idempotencyKey, provider: "QIKINK", status: "NOT_SUBMITTED" },
    update: {},
  });
  const claim = await db.fulfilmentRecord.updateMany({
    where: {
      id: record.id,
      externalOrderId: null,
      status: { in: ["NOT_SUBMITTED", "FAILED", "NEEDS_SKU_MAPPING"] },
    },
    data: {
      status: "QUEUED",
      requestPayload: JSON.parse(JSON.stringify({
        order_number: payload.order_number,
        gateway: payload.gateway,
        total_order_value: payload.total_order_value,
        line_items: payload.line_items,
      })),
      lastError: null,
    },
  });
  if (claim.count !== 1) {
    const current = await db.fulfilmentRecord.findUnique({ where: { id: record.id } });
    if (current?.externalOrderId) return { success: true, externalOrderId: current.externalOrderId, status: current.status };
    return { success: false, status: current?.status || "QUEUED", error: "Qikink submission is already in progress. Refresh before retrying." };
  }

  if (adminId) {
    await db.auditLog.create({ data: { adminId, action: "QIKINK_SUBMISSION_REQUESTED", entity: "Order", entityId: order.id, metadata: { fulfilmentRecordId: record.id } } });
  }
  console.info("[Qikink Operation]", { operation: "submit", orderId: order.id, orderNumber: order.orderNumber, fulfilmentRecordId: record.id, mode: process.env.QIKINK_MODE || "mock" });

  try {
    const service = getFulfilmentService();
    const result = await service.submit(fulfilmentOrder, idempotencyKey);

    await db.fulfilmentRecord.update({
      where: { id: record.id },
      data: {
        externalOrderId: result.externalOrderId,
        status: "SUBMITTED",
        attempts: { increment: 1 },
        responsePayload: JSON.parse(JSON.stringify(result.responsePayload || result)),
        lastError: null,
      },
    });

    await db.order.update({
      where: { id: order.id },
      data: {
        status: order.status === "PENDING" ? "CONFIRMED" : order.status,
      },
    });
    if (adminId) {
      await db.auditLog.create({ data: { adminId, action: "QIKINK_SUBMISSION_SUCCEEDED", entity: "Order", entityId: order.id, metadata: { fulfilmentRecordId: record.id, externalOrderId: result.externalOrderId } } });
    }
    console.info("[Qikink Operation]", { operation: "submit", success: true, orderId: order.id, fulfilmentRecordId: record.id, externalOrderId: result.externalOrderId });

    return {
      success: true,
      externalOrderId: result.externalOrderId,
      status: "SUBMITTED",
    };
  } catch (err: unknown) {
    const safeMsg = safeProviderError(err);

    await db.fulfilmentRecord.update({
      where: { id: record.id },
      data: {
        status: "FAILED",
        attempts: { increment: 1 },
        lastError: safeMsg,
      },
    });
    if (adminId) {
      await db.auditLog.create({ data: { adminId, action: "QIKINK_SUBMISSION_FAILED", entity: "Order", entityId: order.id, metadata: { fulfilmentRecordId: record.id, error: safeMsg } } });
    }
    console.error("[Qikink Operation]", { operation: "submit", success: false, orderId: order.id, fulfilmentRecordId: record.id, error: safeMsg });

    return {
      success: false,
      status: "FAILED",
      error: safeMsg,
    };
  }
}

export interface FulfilmentSyncResult {
  success: boolean;
  fulfilmentStatus: FulfilmentStatus;
  rawProviderStatus: string;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  lastSyncAt: Date;
  changed: boolean;
  error?: string;
}

export async function syncQikinkOrderStatus(
  orderId: string,
  adminId?: string
): Promise<FulfilmentSyncResult> {
  const fulfilmentRecord = await db.fulfilmentRecord.findFirst({
    where: { orderId, provider: "QIKINK" },
    include: { order: true },
  });

  if (!fulfilmentRecord) {
    throw new Error("No Qikink fulfilment record found for this order.");
  }

  if (!fulfilmentRecord.externalOrderId) {
    throw new Error("Fulfilment record has no external Qikink order_id.");
  }

  const existingShipment = await db.shipment.findUnique({
    where: { orderId },
  });

  const service = getFulfilmentService();
  let qikinkData: QikinkSingleOrderResponse;
  try {
    qikinkData = await service.sync(fulfilmentRecord.externalOrderId);
  } catch (error) {
    const safeError = safeProviderError(error);
    await db.fulfilmentRecord.update({ where: { id: fulfilmentRecord.id }, data: { lastError: safeError, lastSyncAt: new Date() } });
    if (adminId) await db.auditLog.create({ data: { adminId, action: "QIKINK_STATUS_REFRESH_FAILED", entity: "Order", entityId: orderId, metadata: { fulfilmentRecordId: fulfilmentRecord.id, error: safeError } } });
    console.error("[Qikink Operation]", { operation: "sync", success: false, orderId, fulfilmentRecordId: fulfilmentRecord.id, error: safeError });
    throw new Error(safeError);
  }

  const rawProviderStatus = qikinkData.status || "Unknown";
  const mappedStatus = mapQikinkStatusToFulfilmentStatus(rawProviderStatus);

  const newAwbRaw = qikinkData.shipping?.awb;
  const newAwb = newAwbRaw !== null && newAwbRaw !== undefined && String(newAwbRaw).trim() !== ""
    ? String(newAwbRaw).trim()
    : null;

  const newTrackingUrlRaw = qikinkData.shipping?.tracking_link;
  const newTrackingUrl = newTrackingUrlRaw !== null && newTrackingUrlRaw !== undefined && String(newTrackingUrlRaw).trim() !== ""
    ? String(newTrackingUrlRaw).trim()
    : null;

  // Preserve existing tracking data if provider response omits awb or tracking_link
  const finalTrackingNumber = newAwb || existingShipment?.trackingNumber || null;
  const finalTrackingUrl = newTrackingUrl || existingShipment?.trackingUrl || null;
  const finalCourier = qikinkData.shipping?.courier_name || qikinkData.shipping?.courier || existingShipment?.courier || null;

  const now = new Date();

  const hasStatusChanged =
    fulfilmentRecord.status !== mappedStatus ||
    fulfilmentRecord.rawProviderStatus !== rawProviderStatus;

  const hasTrackingChanged =
    (newAwb !== null && existingShipment?.trackingNumber !== newAwb) ||
    (newTrackingUrl !== null && existingShipment?.trackingUrl !== newTrackingUrl);

  const isMeaningfulChange = hasStatusChanged || hasTrackingChanged;

  // Transactionally update FulfilmentRecord and Shipment
  await db.$transaction(async (tx) => {
    await tx.fulfilmentRecord.update({
      where: { id: fulfilmentRecord.id },
      data: {
        status: mappedStatus,
        rawProviderStatus,
        lastSyncAt: now,
        lastError: null,
        responsePayload: {
          order_id: String(qikinkData.order_id),
          status: rawProviderStatus,
          shipping: {
            awb: finalTrackingNumber,
            tracking_link: finalTrackingUrl,
            courier: finalCourier,
          },
        },
      },
    });

    if (existingShipment) {
      await tx.shipment.update({
        where: { id: existingShipment.id },
        data: {
          trackingNumber: finalTrackingNumber,
          trackingUrl: finalTrackingUrl,
          courier: finalCourier,
          status: mappedStatus,
        },
      });
    } else if (finalTrackingNumber || finalTrackingUrl || mappedStatus) {
      await tx.shipment.create({
        data: {
          orderId,
          trackingNumber: finalTrackingNumber,
          trackingUrl: finalTrackingUrl,
          courier: finalCourier,
          status: mappedStatus,
        },
      });
    }

    if (adminId) {
      await tx.auditLog.create({
        data: {
          adminId,
          action: "QIKINK_STATUS_REFRESHED",
          entity: "Order",
          entityId: orderId,
          metadata: {
            previousStatus: fulfilmentRecord.status,
            newStatus: mappedStatus,
            rawProviderStatus,
            awb: finalTrackingNumber,
            trackingUrl: finalTrackingUrl,
            changed: isMeaningfulChange,
          },
        },
      });
    }

    if (fulfilmentRecord.order.status !== "CANCELLED" && fulfilmentRecord.order.status !== "REFUNDED") {
      const nextOrderStatus =
        mappedStatus === "DELIVERED" ? "DELIVERED" :
        mappedStatus === "SHIPPED" || mappedStatus === "IN_TRANSIT" ? "SHIPPED" :
        ["PROCESSING", "IN_PRODUCTION", "READY_TO_SHIP"].includes(mappedStatus) ? "PROCESSING" :
        null;
      if (nextOrderStatus) await tx.order.update({ where: { id: orderId }, data: { status: nextOrderStatus } });
    }
  });

  return {
    success: true,
    fulfilmentStatus: mappedStatus,
    rawProviderStatus,
    trackingNumber: finalTrackingNumber,
    trackingUrl: finalTrackingUrl,
    lastSyncAt: now,
    changed: isMeaningfulChange,
  };
}
