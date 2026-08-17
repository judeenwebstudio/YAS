import type { Prisma } from "@prisma/client";

type RawQuery = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

export type AdminCustomerQuery = ReturnType<typeof parseAdminCustomerQuery>;

export function parseAdminCustomerQuery(raw: RawQuery) {
  const search = first(raw.q).slice(0, 120);
  const account = ["active", "disabled"].includes(first(raw.account)) ? first(raw.account) : "";
  const verification = ["verified", "unverified"].includes(first(raw.verification)) ? first(raw.verification) : "";
  const activity = ["has-orders", "no-orders"].includes(first(raw.activity)) ? first(raw.activity) : "";
  const sort = first(raw.sort) === "name" ? "name" : "created";
  const direction = first(raw.direction) === "asc" ? "asc" : "desc";
  const parsedPage = Number.parseInt(first(raw.page), 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  return { search, account, verification, activity, sort, direction, page };
}

export function buildAdminCustomerWhere(query: AdminCustomerQuery): Prisma.CustomerWhereInput {
  const where: Prisma.CustomerWhereInput = {};
  if (query.search) {
    where.OR = [
      { name: { contains: query.search, mode: "insensitive" } },
      { email: { contains: query.search, mode: "insensitive" } },
      { phone: { contains: query.search } },
    ];
  }
  if (query.account) where.isActive = query.account === "active";
  if (query.verification) where.emailVerifiedAt = query.verification === "verified" ? { not: null } : null;
  if (query.activity) where.orders = query.activity === "has-orders" ? { some: {} } : { none: {} };
  return where;
}
