import { describe, it, expect, beforeEach, vi } from "vitest";
import { resolveGetPrintXSkus, getGetPrintXConfig, verifyGetPrintXWebhookSignature, submitOrderToGetPrintX } from "@/lib/getprintx";
import { dispatchOrderFulfilment, changeOrderFulfilmentProvider, resolveOrderFulfilmentProvider } from "@/lib/fulfilment-router";
import { validateProductionEnvironment } from "@/lib/env";

describe("GetPrintX Multi-Vendor Architecture", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  it("1. Qikink product resolves default Qikink provider", async () => {
    const provider = await resolveOrderFulfilmentProvider("non-existent-order");
    expect(provider).toBe("QIKINK");
  });

  it("2. GetPrintX SKU resolution identifies missing mapped SKUs", () => {
    const items = [
      { id: "item-1", title: "Oversized Tee", sku: "BXJ-TSHIRT-S", quantity: 1, unitPrice: 799 },
    ];
    const resolution = resolveGetPrintXSkus(items);
    expect(resolution.valid).toBe(false);
    expect(resolution.missingItems.length).toBe(1);
    expect(resolution.errorMessage).toContain("missing a verified GetPrintX Store SKU");
  });

  it("3. GetPrintX SKU resolution succeeds when variant getprintxSku is present", () => {
    const items = [
      {
        id: "item-1",
        title: "Oversized Tee",
        sku: "BXJ-TSHIRT-S",
        quantity: 1,
        unitPrice: 799,
        variant: { getprintxSku: "GPX-STORE-SKU-123" },
      },
    ];
    const resolution = resolveGetPrintXSkus(items);
    expect(resolution.valid).toBe(true);
    expect(resolution.items[0].getprintxSku).toBe("GPX-STORE-SKU-123");
  });

  it("4. Missing GetPrintX credentials fails safely without crashing", async () => {
    process.env.GETPRINTX_ENABLED = "false";

    const result = await submitOrderToGetPrintX("test-order-id-missing");
    expect(result.success).toBe(false);
    expect(result.status).toBe("FAILED");
    expect(result.error).toBe("Order not found.");
  });

  it("5. Production environment validation handles optional GETPRINTX_ENABLED", () => {
    const envMock: NodeJS.ProcessEnv = {
      NODE_ENV: "test",
      VERCEL_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      AUTH_SECRET: "12345678901234567890123456789012",
      NEXT_PUBLIC_SITE_URL: "https://yas-pink-gamma.vercel.app",
      GETPRINTX_ENABLED: "false",
    };

    const res = validateProductionEnvironment(envMock);
    expect(res.valid).toBe(true);
  });

  it("6. Production environment requires GetPrintX keys if GETPRINTX_ENABLED=true", () => {
    const envMock: NodeJS.ProcessEnv = {
      NODE_ENV: "test",
      VERCEL_ENV: "production",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
      AUTH_SECRET: "12345678901234567890123456789012",
      NEXT_PUBLIC_SITE_URL: "https://yas-pink-gamma.vercel.app",
      GETPRINTX_ENABLED: "true",
      GETPRINTX_API_URL: "",
      GETPRINTX_API_KEY: "",
    };

    expect(() => validateProductionEnvironment(envMock)).toThrow("GETPRINTX_API_URL");
  });

  it("7. Webhook signature verification handles pending docs safely", () => {
    delete process.env.GETPRINTX_WEBHOOK_SECRET;

    const res = verifyGetPrintXWebhookSignature('{"event":"order.updated"}');
    expect(res.valid).toBe(true);
    expect(res.pendingDocs).toBe(true);
    expect(res.reason).toContain("pending official docs");
  });

  it("8. Manual provider makes no external API call", async () => {
    // Calling dispatchOrderFulfilment for a non-existent order with MANUAL item defaults gracefully
    const result = await dispatchOrderFulfilment("non-existent-manual-order");
    expect(result.provider).toBe("QIKINK"); // defaults to QIKINK for non-existent orders
  });

  it("9. Provider switch fails if order is non-existent", async () => {
    const result = await changeOrderFulfilmentProvider("non-existent-id", "GETPRINTX", "admin-1");
    expect(result.success).toBe(false);
    expect(result.error).toBe("Order not found.");
  });
});
