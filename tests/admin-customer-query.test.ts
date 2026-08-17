import { describe, expect, it } from "vitest";
import { buildAdminCustomerWhere, parseAdminCustomerQuery } from "@/lib/admin-customer-query";

describe("admin customer query", () => {
  it("defaults to newest customers and page one", () => {
    expect(parseAdminCustomerQuery({})).toMatchObject({ sort: "created", direction: "desc", page: 1 });
  });

  it("trims search and searches only safe customer identity fields", () => {
    const where = buildAdminCustomerWhere(parseAdminCustomerQuery({ q: "  Devi  " }));
    expect(where.OR).toHaveLength(3);
    expect(where.OR).toEqual(expect.arrayContaining([
      { name: { contains: "Devi", mode: "insensitive" } },
      { email: { contains: "Devi", mode: "insensitive" } },
      { phone: { contains: "Devi" } },
    ]));
  });

  it("supports account, verification and order activity filters", () => {
    const query = parseAdminCustomerQuery({ account: "disabled", verification: "unverified", activity: "no-orders" });
    expect(buildAdminCustomerWhere(query)).toEqual({ isActive: false, emailVerifiedAt: null, orders: { none: {} } });
  });

  it("rejects unsupported filter and pagination values", () => {
    expect(parseAdminCustomerQuery({ account: "blocked", verification: "maybe", activity: "recent", sort: "spend", page: "-4" })).toMatchObject({ account: "", verification: "", activity: "", sort: "created", page: 1 });
  });
});
