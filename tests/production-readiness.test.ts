import { describe, expect, it, vi } from "vitest";

const productFindMany = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db: { product: { findMany: productFindMany } } }));

import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { getSiteUrl } from "@/lib/site-url";
import { validateProductionEnvironment } from "@/lib/env";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

describe("production SEO and environment readiness", () => {
  it("sitemap includes only active query results and excludes private routes", async () => {
    productFindMany.mockResolvedValue([{ slug: "active-product", updatedAt: new Date("2026-08-01"), images: [] }]);
    const entries = await sitemap();
    const paths = entries.map((entry) => new URL(entry.url).pathname);
    expect(paths).toContain("/product/active-product");
    expect(paths).not.toContain("/admin");
    expect(paths).not.toContain("/account");
    expect(paths).not.toContain("/checkout");
    expect(productFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { status: "ACTIVE", demoContent: false } }));
  });

  it("robots disallows private and internal routes and references the sitemap", () => {
    const result = robots();
    const rule = Array.isArray(result.rules) ? result.rules[0] : result.rules;
    expect(rule?.disallow).toEqual(expect.arrayContaining(["/admin", "/account", "/checkout", "/order-confirmation", "/api"]));
    expect(result.sitemap).toContain("/sitemap.xml");
  });

  it("rejects localhost canonical metadata in production", () => {
    expect(() => getSiteUrl({ NODE_ENV: "production", VERCEL_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" })).toThrow(/localhost/);
    expect(getSiteUrl({ NODE_ENV: "development" }).origin).toBe("http://localhost:3000");
  });

  it("fails clearly for missing critical production variables", () => {
    expect(() => validateProductionEnvironment({ NODE_ENV: "production", VERCEL_ENV: "production" })).toThrow(/DATABASE_URL/);
    expect(validateProductionEnvironment({ NODE_ENV: "development" }).valid).toBe(true);
  });

  it("sets compatible storefront security headers", async () => {
    const response = await proxy(new NextRequest("http://localhost/men"));
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("content-security-policy")).toContain("checkout.razorpay.com");
    expect(response.headers.get("content-security-policy")).toContain("api.cloudinary.com");
  });
});
