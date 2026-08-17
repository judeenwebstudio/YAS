import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignJWT } from "jose";

const mocks = vi.hoisted(() => ({ adminFindUnique: vi.fn(), verifyPassword: vi.fn(), signSession: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { adminUser: { findUnique: mocks.adminFindUnique } } }));
vi.mock("@/lib/security", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/security")>();
  return { ...actual, verifyPassword: mocks.verifyPassword, signSession: mocks.signSession };
});

import { POST as login } from "@/app/api/auth/admin/route";
import { POST as logout } from "@/app/api/auth/admin/logout/route";
import { proxy } from "@/proxy";
import { NextRequest } from "next/server";

const request = (email: string, password: string) => new Request("http://localhost/api/auth/admin", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": Math.random().toString() }, body: JSON.stringify({ email, password }) });

describe("admin authentication flow", () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.signSession.mockResolvedValue("signed-admin-session"); });

  it("returns generic JSON and no cookie for invalid credentials", async () => {
    mocks.adminFindUnique.mockResolvedValue(null);
    const response = await login(request("missing@example.com", "wrong"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Invalid email or password" });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("creates a secure cookie for an active database admin", async () => {
    mocks.adminFindUnique.mockResolvedValue({ id: "admin-1", role: "SUPER_ADMIN", active: true, passwordHash: "hash", password: null });
    mocks.verifyPassword.mockResolvedValue(true);
    const response = await login(request("admin@example.com", "StrongPassword"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ success: true });
    expect(response.headers.get("set-cookie")).toContain("blackxju_admin=signed-admin-session");
  });

  it("rejects inactive admins even with a valid password", async () => {
    mocks.adminFindUnique.mockResolvedValue({ id: "admin-1", role: "ADMIN", active: false, passwordHash: "hash", password: null });
    mocks.verifyPassword.mockResolvedValue(true);
    expect((await login(request("admin@example.com", "StrongPassword"))).status).toBe(401);
  });

  it("redirects an unauthenticated protected admin request to login", async () => {
    const response = await proxy(new NextRequest("http://localhost/admin"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/admin/login");
  });

  it("allows a valid admin cookie and redirects it away from login", async () => {
    const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-secret-change-me");
    const token = await new SignJWT({ sub: "admin-1", role: "ADMIN", kind: "admin" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("5m").sign(secret);
    const dashboard = await proxy(new NextRequest("http://localhost/admin", { headers: { cookie: `blackxju_admin=${token}` } }));
    const loginPage = await proxy(new NextRequest("http://localhost/admin/login", { headers: { cookie: `blackxju_admin=${token}` } }));
    expect(dashboard.status).toBe(200);
    expect(loginPage.headers.get("location")).toBe("http://localhost/admin");
  });

  it("rejects an invalid or expired admin cookie", async () => {
    const response = await proxy(new NextRequest("http://localhost/admin/orders", { headers: { cookie: "blackxju_admin=invalid" } }));
    expect(response.headers.get("location")).toBe("http://localhost/admin/login");
  });

  it("logout expires the admin cookie and redirects to login", async () => {
    const response = await logout(new Request("http://localhost/api/auth/admin/logout", { method: "POST" }));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("http://localhost/admin/login");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
