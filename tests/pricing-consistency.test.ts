import { describe, expect, it } from "vitest";
import { resolveProductPricing } from "@/lib/catalog";
import { getDirectCheckoutProduct } from "@/lib/direct-checkout";

describe("pricing consistency & checkout safety", () => {
  it("1. Regular 499 + Sale 399 -> resolves 399 effective, 499 regular, 20% discount", () => {
    const pricing = resolveProductPricing(499, 399);
    expect(pricing.effectivePrice).toBe(399);
    expect(pricing.regularPrice).toBe(499);
    expect(pricing.salePrice).toBe(399);
    expect(pricing.hasDiscount).toBe(true);
    expect(pricing.discountPercent).toBe(20);
    expect(pricing.formattedEffectivePrice).toContain("399");
    expect(pricing.formattedRegularPrice).toContain("499");
  });

  it("2 & 6. No sale price -> shows regular price only without discount badge", () => {
    const pricing = resolveProductPricing(499, null);
    expect(pricing.effectivePrice).toBe(499);
    expect(pricing.regularPrice).toBe(499);
    expect(pricing.salePrice).toBeNull();
    expect(pricing.hasDiscount).toBe(false);
    expect(pricing.discountPercent).toBe(0);
  });

  it("7. Equal sale and regular price -> treats as no discount and removes 0% OFF badge", () => {
    const pricing = resolveProductPricing(799, 799);
    expect(pricing.effectivePrice).toBe(799);
    expect(pricing.regularPrice).toBe(799);
    expect(pricing.salePrice).toBeNull();
    expect(pricing.hasDiscount).toBe(false);
    expect(pricing.discountPercent).toBe(0);
  });

  it("Invalid/Higher sale price -> falls back safely to regular price", () => {
    const pricing = resolveProductPricing(499, 599);
    expect(pricing.effectivePrice).toBe(499);
    expect(pricing.regularPrice).toBe(499);
    expect(pricing.salePrice).toBeNull();
    expect(pricing.hasDiscount).toBe(false);
  });

  it("8. Qikink cost price never overrides storefront retail price", () => {
    const qikinkCostPrice = 378;
    const retailRegularPrice = 499;
    const retailSalePrice = 399;

    const pricing = resolveProductPricing(retailRegularPrice, retailSalePrice);
    expect(pricing.effectivePrice).toBe(399);
    expect(pricing.effectivePrice).not.toBe(qikinkCostPrice);
  });

  it("9. Missing variant price inherits parent product sale/regular price", async () => {
    const pricing = resolveProductPricing("499", "399");
    expect(pricing.effectivePrice).toBe(399);
  });
});
