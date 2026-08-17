import { describe, expect, it } from "vitest";
import { cancellationBlockReason } from "@/lib/order-cancellation";
import { checkOrderEligibility } from "@/lib/fulfilment";

describe("COD cancellation safety rules", () => {
  it("allows an unsubmitted COD order", () => {
    expect(cancellationBlockReason({ paymentMethod: "COD", status: "PENDING", inventoryRestoredAt: null, fulfilments: [] })).toBeNull();
  });

  it("treats an already cancelled and restored order as idempotent", () => {
    expect(cancellationBlockReason({ paymentMethod: "COD", status: "CANCELLED", inventoryRestoredAt: new Date(), fulfilments: [] })).toBeNull();
  });

  it.each(["QUEUED", "SUBMITTED", "PROCESSING", "IN_PRODUCTION", "SHIPPED", "DELIVERED"])("blocks provider state %s", (status) => {
    expect(cancellationBlockReason({ paymentMethod: "COD", status: "CONFIRMED", fulfilments: [{ status }] })).toContain("Qikink");
  });

  it("blocks any record with an external provider order ID", () => {
    expect(cancellationBlockReason({ paymentMethod: "COD", status: "CONFIRMED", fulfilments: [{ status: "FAILED", externalOrderId: "QK-1" }] })).toContain("Qikink");
  });

  it("blocks cancelled orders from fulfilment", () => {
    expect(checkOrderEligibility({ status: "CANCELLED", paymentMethod: "COD", paymentStatus: "PENDING", codStatus: "REJECTED" }).eligible).toBe(false);
  });
});
