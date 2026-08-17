import { describe, expect, it } from "vitest";
import { buildAdminOrderWhere, parseAdminOrderQuery } from "../src/lib/admin-order-query";

describe("admin order query", () => {
  it("normalizes valid filters, pagination, and total sorting", () => {
    const query = parseAdminOrderQuery({ orderStatus: "shipped", paymentMethod: "cod", paymentStatus: "paid", codStatus: "approved", fulfilmentStatus: "in_transit", sort: "total", direction: "asc", page: "3" });
    expect(query).toMatchObject({ orderStatus: "SHIPPED", paymentMethod: "COD", paymentStatus: "PAID", codStatus: "APPROVED", fulfilmentStatus: "IN_TRANSIT", sort: "total", direction: "asc", page: 3 });
    expect(buildAdminOrderWhere(query)).toMatchObject({ status: "SHIPPED", paymentMethod: "COD", paymentStatus: "PAID", codStatus: "APPROVED", fulfilments: { some: { status: "IN_TRANSIT" } } });
  });

  it("builds safe search across operational identifiers", () => {
    const query = parseAdminOrderQuery({ q: "  YAS-1001  " });
    const where = buildAdminOrderWhere(query);
    expect(query.search).toBe("YAS-1001");
    expect(where.OR).toHaveLength(6);
  });

  it("supports preset and custom date ranges", () => {
    const now = new Date("2026-08-13T12:00:00+05:30");
    expect(parseAdminOrderQuery({ datePreset: "7d" }, now).dateFrom).toBeInstanceOf(Date);
    const custom = parseAdminOrderQuery({ datePreset: "custom", from: "2026-08-01", to: "2026-08-13" }, now);
    expect(buildAdminOrderWhere(custom).createdAt).toMatchObject({ gte: custom.dateFrom, lte: custom.dateTo });
  });

  it("rejects unsupported enum values and invalid pages", () => {
    const query = parseAdminOrderQuery({ orderStatus: "invented", paymentMethod: "cash", page: "-9" });
    expect(query.orderStatus).toBeUndefined();
    expect(query.paymentMethod).toBeUndefined();
    expect(query.page).toBe(1);
  });
});
