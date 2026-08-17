import { describe, expect, it } from "vitest";
import { buildQikinkCreateOrderPayload, resolveOrderSkus } from "@/lib/fulfilment";
import { YAS_RAGLAN_QIKINK_MAPPING } from "@/lib/qikink-product-mapping";

describe("verified Qikink My Products Store SKU mapping", () => {
  it("contains six unique Store SKUs and preserves six base Product SKUs", () => {
    const variants = Object.values(YAS_RAGLAN_QIKINK_MAPPING.variants);
    expect(variants).toHaveLength(6);
    expect(new Set(variants.map((entry) => entry.storeSku)).size).toBe(6);
    expect(new Set(variants.map((entry) => entry.productSku)).size).toBe(6);
  });

  it.each(Object.entries(YAS_RAGLAN_QIKINK_MAPPING.variants))(
    "maps size %s to its verified Store SKU",
    (size, mapping) => {
      const result = resolveOrderSkus([{
        id: `item-${size}`,
        title: "Unisex Oversized Raglan",
        sku: `BXJ-${mapping.productSku}`,
        qikinkSku: mapping.productSku,
        quantity: 1,
        unitPrice: 799,
        variant: { size, colour: YAS_RAGLAN_QIKINK_MAPPING.colour, qikinkSku: mapping.storeSku, qikinkProductSku: mapping.productSku },
      }]);
      expect(result.valid).toBe(true);
      expect(result.items[0].qikinkSku).toBe(mapping.storeSku);
    }
  );

  it("builds My Products payload with Store SKU and no print_type_id", () => {
    const mapping = YAS_RAGLAN_QIKINK_MAPPING.variants.M;
    const payload = buildQikinkCreateOrderPayload({
      orderNumber: "YAS-SAFE-001",
      paymentMethod: "COD",
      total: 799,
      shippingAddress: { fullName: "Test Customer", address: "Test Address", city: "Chennai", state: "Tamil Nadu", pinCode: "600001", phone: "9876543210" },
      email: "test@example.com",
      phone: "9876543210",
      fullName: "Test Customer",
    }, [{ orderItemId: "item-M", title: "Unisex Oversized Raglan", sku: "BXJ-UOsRgHs-OgOw-M", qikinkSku: mapping.storeSku, quantity: 1, unitPrice: 799 }]);

    expect(payload.line_items[0]).toEqual({ search_from_my_products: 1, sku: mapping.storeSku, quantity: 1, price: 799 });
    expect(payload.line_items[0]).not.toHaveProperty("print_type_id");
    expect(payload.line_items[0]).not.toHaveProperty("designs");
  });

  it("blocks when the current variant lacks a verified Store SKU", () => {
    const result = resolveOrderSkus([{ id: "item", title: "Raglan", sku: "BXJ-BASE", qikinkSku: "OLD-BASE", quantity: 1, variant: { qikinkSku: null } }]);
    expect(result.valid).toBe(false);
    expect(result.errorMessage).toContain("verified Qikink My Products Store SKU");
  });
});
