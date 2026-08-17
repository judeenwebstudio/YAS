import type { Prisma } from "@prisma/client";

const ORDER_STATUSES = ["PENDING", "PAYMENT_PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"] as const;
const PAYMENT_METHODS = ["COD", "RAZORPAY"] as const;
const PAYMENT_STATUSES = ["PENDING", "AUTHORIZED", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"] as const;
const COD_STATUSES = ["NOT_APPLICABLE", "PENDING_REVIEW", "APPROVED", "REJECTED"] as const;
const FULFILMENT_STATUSES = ["NOT_SUBMITTED", "QUEUED", "SUBMITTED", "PROCESSING", "READY_TO_SHIP", "IN_PRODUCTION", "SHIPPED", "IN_TRANSIT", "DELIVERED", "RETURNED", "RTO", "EXCEPTION", "FAILED", "CANCELLED", "NEEDS_SKU_MAPPING"] as const;

type RawQuery = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
const enumValue = <T extends readonly string[]>(value: string, allowed: T) => allowed.includes(value as T[number]) ? value as T[number] : undefined;

export type AdminOrderQuery = ReturnType<typeof parseAdminOrderQuery>;

export function parseAdminOrderQuery(raw: RawQuery, now = new Date()) {
  const search = first(raw.q).slice(0, 120);
  const orderStatus = enumValue(first(raw.orderStatus).toUpperCase(), ORDER_STATUSES);
  const paymentMethod = enumValue(first(raw.paymentMethod).toUpperCase(), PAYMENT_METHODS);
  const paymentStatus = enumValue(first(raw.paymentStatus).toUpperCase(), PAYMENT_STATUSES);
  const codStatus = enumValue(first(raw.codStatus).toUpperCase(), COD_STATUSES);
  const fulfilmentStatus = enumValue(first(raw.fulfilmentStatus).toUpperCase(), FULFILMENT_STATUSES);
  const datePreset = ["today", "7d", "30d", "custom"].includes(first(raw.datePreset)) ? first(raw.datePreset) : "";
  const from = first(raw.from);
  const to = first(raw.to);
  const sort = first(raw.sort) === "total" ? "total" : "date";
  const direction = first(raw.direction) === "asc" ? "asc" : "desc";
  const parsedPage = Number.parseInt(first(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let dateFrom: Date | undefined;
  let dateTo: Date | undefined;
  if (datePreset === "today") {
    dateFrom = new Date(now); dateFrom.setHours(0, 0, 0, 0);
  } else if (datePreset === "7d" || datePreset === "30d") {
    dateFrom = new Date(now);
    dateFrom.setDate(dateFrom.getDate() - (datePreset === "7d" ? 7 : 30));
  } else if (datePreset === "custom") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(from)) dateFrom = new Date(`${from}T00:00:00`);
    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) dateTo = new Date(`${to}T23:59:59.999`);
  }

  return { search, orderStatus, paymentMethod, paymentStatus, codStatus, fulfilmentStatus, datePreset, from, to, dateFrom, dateTo, sort, direction, page };
}

export function buildAdminOrderWhere(query: AdminOrderQuery): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if (query.search) {
    where.OR = [
      { orderNumber: { contains: query.search, mode: "insensitive" } },
      { fullName: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
      { phone: { contains: query.search } },
      { fulfilments: { some: { externalOrderId: { contains: query.search, mode: "insensitive" } } } },
      { shipment: { is: { trackingNumber: { contains: query.search, mode: "insensitive" } } } },
    ];
  }
  if (query.orderStatus) where.status = query.orderStatus;
  if (query.paymentMethod) where.paymentMethod = query.paymentMethod;
  if (query.paymentStatus) where.paymentStatus = query.paymentStatus;
  if (query.codStatus) where.codStatus = query.codStatus;
  if (query.fulfilmentStatus) where.fulfilments = { some: { status: query.fulfilmentStatus } };
  if (query.dateFrom || query.dateTo) where.createdAt = { ...(query.dateFrom ? { gte: query.dateFrom } : {}), ...(query.dateTo ? { lte: query.dateTo } : {}) };
  return where;
}

export const adminOrderFilterOptions = { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES, COD_STATUSES, FULFILMENT_STATUSES };
