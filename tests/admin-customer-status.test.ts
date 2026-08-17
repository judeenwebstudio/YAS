import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("admin customer account status security", () => {
  const route = readFileSync(resolve("src/app/api/admin/customers/[id]/route.ts"), "utf8");
  const login = readFileSync(resolve("src/app/api/auth/customer/login/route.ts"), "utf8");
  const session = readFileSync(resolve("src/lib/customer-auth.ts"), "utf8");

  it("requires admin access and rate limits status mutations", () => {
    expect(route).toContain("requireAdmin()");
    expect(route).toContain("rateLimit(");
  });

  it("invalidates sessions and records enable or disable audit events", () => {
    expect(route).toContain("sessionVersion: { increment: 1 }");
    expect(route).toContain("CUSTOMER_DISABLED");
    expect(route).toContain("CUSTOMER_ENABLED");
  });

  it("blocks disabled accounts at login and on existing sessions", () => {
    expect(login).toContain("!customer?.isActive");
    expect(session).toContain("!customer?.isActive");
  });
});
