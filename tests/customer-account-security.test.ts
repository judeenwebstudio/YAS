import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  customerFindUnique: vi.fn(), tokenFindUnique: vi.fn(), tokenFindFirst: vi.fn(),
  tokenUpdateMany: vi.fn(), tokenCreate: vi.fn(), customerUpdate: vi.fn(), transaction: vi.fn(),
  resetEmail: vi.fn(), verificationEmail: vi.fn(), changedEmail: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db: {
  customer: { findUnique: mocks.customerFindUnique, update: mocks.customerUpdate },
  customerAuthToken: { findUnique: mocks.tokenFindUnique, findFirst: mocks.tokenFindFirst, updateMany: mocks.tokenUpdateMany, create: mocks.tokenCreate },
  $transaction: mocks.transaction,
} }));
vi.mock("@/lib/email", () => ({
  sendPasswordResetEmail: mocks.resetEmail,
  sendEmailVerificationEmail: mocks.verificationEmail,
  sendPasswordChangedEmail: mocks.changedEmail,
}));

import { isStrongCustomerPassword, requestPasswordReset, resetCustomerPassword, sendCustomerVerification, verifyCustomerEmail } from "@/lib/customer-account-security";
import { tokenHash, verifyPassword } from "@/lib/security";

describe("customer account recovery and verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.tokenFindFirst.mockResolvedValue(null);
    mocks.tokenUpdateMany.mockResolvedValue({ count: 1 });
    mocks.tokenCreate.mockResolvedValue({ id: "token-row" });
    mocks.customerUpdate.mockResolvedValue({ id: "customer" });
    mocks.resetEmail.mockResolvedValue({ success: true });
    mocks.verificationEmail.mockResolvedValue({ success: true });
    mocks.changedEmail.mockResolvedValue({ success: true });
    mocks.transaction.mockImplementation(async (input: unknown) => {
      if (typeof input === "function") return input({ customerAuthToken: { updateMany: mocks.tokenUpdateMany }, customer: { update: mocks.customerUpdate } });
      return Promise.all(input as Promise<unknown>[]);
    });
  });

  it("issues a reset for a real customer and stores only a token hash", async () => {
    mocks.customerFindUnique.mockResolvedValue({ id: "customer", email: "person@example.com" });
    await requestPasswordReset(" PERSON@example.com ");
    const data = mocks.tokenCreate.mock.calls[0][0].data;
    expect(data.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(mocks.resetEmail).toHaveBeenCalledWith("person@example.com", expect.not.stringMatching(data.tokenHash));
  });

  it("does nothing observable for a nonexistent email", async () => {
    mocks.customerFindUnique.mockResolvedValue(null);
    await expect(requestPasswordReset("missing@example.com")).resolves.toBeUndefined();
    expect(mocks.resetEmail).not.toHaveBeenCalled();
  });

  it("enforces a database-backed issuance cooldown", async () => {
    mocks.customerFindUnique.mockResolvedValue({ id: "customer", email: "person@example.com" });
    mocks.tokenFindFirst.mockResolvedValue({ id: "recent" });
    await requestPasswordReset("person@example.com");
    expect(mocks.tokenCreate).not.toHaveBeenCalled();
  });

  it("changes the password, consumes tokens, and revokes sessions", async () => {
    mocks.tokenFindUnique.mockResolvedValue({ id: "reset", customerId: "customer", type: "PASSWORD_RESET", usedAt: null, expiresAt: new Date(Date.now() + 60_000) });
    mocks.customerFindUnique.mockResolvedValue({ email: "person@example.com" });
    expect((await resetCustomerPassword("secret-token", "NewPassword9")).ok).toBe(true);
    const update = mocks.customerUpdate.mock.calls[0][0].data;
    expect(await verifyPassword("NewPassword9", update.password)).toBe(true);
    expect(await verifyPassword("OldPassword9", update.password)).toBe(false);
    expect(update.sessionVersion).toEqual({ increment: 1 });
  });

  it.each([
    ["expired", { usedAt: null, expiresAt: new Date(Date.now() - 1) }],
    ["used", { usedAt: new Date(), expiresAt: new Date(Date.now() + 60_000) }],
  ])("rejects an %s reset token", async (_label, state) => {
    mocks.tokenFindUnique.mockResolvedValue({ id: "reset", customerId: "customer", type: "PASSWORD_RESET", ...state });
    expect((await resetCustomerPassword("bad-token", "NewPassword9")).ok).toBe(false);
  });

  it("verifies email with a valid single-use token", async () => {
    mocks.tokenFindUnique.mockResolvedValue({ id: "verify", customerId: "customer", type: "EMAIL_VERIFICATION", usedAt: null, expiresAt: new Date(Date.now() + 60_000) });
    expect((await verifyCustomerEmail("verify-token")).ok).toBe(true);
    expect(mocks.customerUpdate).toHaveBeenCalledWith(expect.objectContaining({ data: { emailVerifiedAt: expect.any(Date) } }));
  });

  it("rejects an expired verification token", async () => {
    mocks.tokenFindUnique.mockResolvedValue({ id: "verify", customerId: "customer", type: "EMAIL_VERIFICATION", usedAt: null, expiresAt: new Date(Date.now() - 1) });
    expect((await verifyCustomerEmail("expired")).ok).toBe(false);
  });

  it("resends verification only for an unverified customer", async () => {
    mocks.customerFindUnique.mockResolvedValue({ id: "customer", email: "person@example.com", emailVerifiedAt: null });
    await sendCustomerVerification("customer");
    expect(mocks.verificationEmail).toHaveBeenCalledWith("person@example.com", expect.any(String));
  });

  it("uses strong password rules", () => {
    expect(isStrongCustomerPassword("short9A")).toBe(false);
    expect(isStrongCustomerPassword("SecurePass9")).toBe(true);
    expect(tokenHash("same")).toBe(tokenHash("same"));
  });
});
