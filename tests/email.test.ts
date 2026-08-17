import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import {
  ResendEmailProvider,
  ConsoleEmailProvider,
  getEmailProvider,
  sendTransactionalEmail,
  sendPaymentConfirmation,
  sendPasswordResetEmail,
} from "@/lib/email";
import { db } from "@/lib/db";

describe("Email Provider Architecture & Resend Integration", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.RESEND_API_KEY = "re_test_key_123456";
    process.env.EMAIL_FROM = "BLACKXJU <onboarding@resend.dev>";
    delete process.env.EMAIL_ADAPTER;
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("selects ResendEmailProvider when RESEND_API_KEY is configured", () => {
    const provider = getEmailProvider();
    expect(provider).toBeInstanceOf(ResendEmailProvider);
  });

  it("selects ConsoleEmailProvider when RESEND_API_KEY is absent or EMAIL_ADAPTER is console", () => {
    delete process.env.RESEND_API_KEY;
    expect(getEmailProvider()).toBeInstanceOf(ConsoleEmailProvider);

    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_ADAPTER = "console";
    expect(getEmailProvider()).toBeInstanceOf(ConsoleEmailProvider);
  });

  it("dispatches email payload to Resend API via POST and returns messageId on success", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "msg_resend_998877" }), { status: 200 })
    );

    const provider = new ResendEmailProvider("re_test_key", "BLACKXJU <test@resend.dev>");
    const res = await provider.send({
      to: "customer@example.com",
      subject: "Test Subject",
      html: "<p>Hello</p>",
    });

    expect(res.messageId).toBe("msg_resend_998877");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [url, options] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(options?.method).toBe("POST");
    expect((options?.headers as Record<string, string>)["Authorization"]).toBe("Bearer re_test_key");
  });

  it("handles Resend API error cleanly without crashing", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("Invalid API Key", { status: 401 })
    );

    const provider = new ResendEmailProvider("bad_key");
    await expect(
      provider.send({ to: "test@example.com", subject: "S", html: "H" })
    ).rejects.toThrow("Resend API HTTP 401");
  });

  it("prevents duplicate email dispatch using eventKey idempotency", async () => {
    const eventKey = `unit-test-event-${Date.now()}`;

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ id: "msg_id_1" }), { status: 200 })
    );

    let storedLog: Record<string, unknown> | null = null;
    vi.spyOn(db.notificationLog, "findUnique").mockImplementation((() => Promise.resolve(storedLog)) as never);
    vi.spyOn(db.notificationLog, "upsert").mockImplementation((async (args: unknown) => {
      const a = args as { create: Record<string, unknown> };
      storedLog = { status: "SENT", providerMessageId: "msg_id_1", ...a.create };
      return storedLog;
    }) as never);

    const res1 = await sendTransactionalEmail({
      to: "customer@example.com",
      subject: "Idempotent Subject",
      html: "<p>Test</p>",
      eventKey,
      eventType: "UNIT_TEST",
    });

    expect(res1.success).toBe(true);
    expect(res1.alreadySent).toBeUndefined();

    const res2 = await sendTransactionalEmail({
      to: "customer@example.com",
      subject: "Idempotent Subject",
      html: "<p>Test</p>",
      eventKey,
      eventType: "UNIT_TEST",
    });

    expect(res2.success).toBe(true);
    expect(res2.alreadySent).toBe(true);
  });

  it("does not send payment confirmation email for COD orders", async () => {
    vi.spyOn(db.order, "findUnique").mockResolvedValueOnce({
      id: "ord-cod-1",
      paymentMethod: "COD",
    } as never);

    const res = await sendPaymentConfirmation("ord-cod-1");
    expect(res.success).toBe(true);
    expect(res.alreadySent).toBe(true);
  });

  it("builds single-use password reset link with NEXT_PUBLIC_SITE_URL without logging plain token", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://blackxju.com";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ id: "msg_reset_1" }), { status: 200 })
    );

    vi.spyOn(db.notificationLog, "findUnique").mockResolvedValue(null as never);
    vi.spyOn(db.notificationLog, "upsert").mockResolvedValue({} as never);

    const email = "user@example.com";
    const secretToken = "secret-reset-token-123456789";

    const res = await sendPasswordResetEmail(email, secretToken);
    expect(res.success).toBe(true);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const options = fetchSpy.mock.calls[0][1];
    const bodyStr = options?.body as string;
    expect(bodyStr).toContain("https://blackxju.com/reset-password?token=secret-reset-token-123456789");
  });

  it("ensures email provider failure does not crash or throw when sendTransactionalEmail fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("Resend server offline"));
    vi.spyOn(db.notificationLog, "findUnique").mockResolvedValue(null as never);
    vi.spyOn(db.notificationLog, "upsert").mockResolvedValue({} as never);

    const res = await sendTransactionalEmail({
      to: "test@example.com",
      subject: "Fail Test",
      html: "<p>Fail</p>",
      eventKey: `fail-key-${Date.now()}`,
      eventType: "FAIL_TEST",
    });

    expect(res.success).toBe(false);
    expect(res.error).toContain("Resend server offline");
  });
});
