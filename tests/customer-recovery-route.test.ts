import { describe, expect, it, vi } from "vitest";

const requestReset = vi.hoisted(() => vi.fn());
vi.mock("@/lib/customer-account-security", () => ({ requestPasswordReset: requestReset }));

import { POST } from "@/app/api/auth/customer/forgot-password/route";

describe("forgot password public response", () => {
  it("returns the same public destination regardless of account existence", async () => {
    requestReset.mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined);
    const makeRequest = (email: string, ip: string) => new Request("http://localhost/api/auth/customer/forgot-password", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip }, body: new URLSearchParams({ email }),
    });
    const real = await POST(makeRequest("real@example.com", "10.0.0.1"));
    const missing = await POST(makeRequest("missing@example.com", "10.0.0.2"));
    expect(real.status).toBe(303);
    expect(missing.status).toBe(303);
    expect(real.headers.get("location")).toBe(missing.headers.get("location"));
  });
});
