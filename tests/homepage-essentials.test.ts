import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("homepage YAS Essentials", () => {
  const homepage=readFileSync(resolve("src/app/page.tsx"),"utf8");
  const catalogue=readFileSync(resolve("src/lib/catalog.ts"),"utf8");

  it("replaces Best Sellers branding with YAS Essentials", () => {
    expect(homepage).toContain("YAS PICKS");
    expect(homepage).toContain("YAS ESSENTIALS.");
    expect(homepage).not.toContain("Best sellers.");
    expect(homepage).not.toContain("MOST WANTED");
  });

  it("hides the entire section when no eligible products exist", () => {
    expect(homepage).toContain("essentials.length > 0 ?");
    expect(homepage).toContain("<ProductGrid products={essentials} />");
    expect(homepage).not.toContain('emptyMessage="Best sellers will appear');
  });

  it("uses only active catalogue products with real images and prioritizes curated products", () => {
    expect(catalogue).toContain("getHomepageEssentialProducts");
    expect(catalogue).toContain('image !== "/products/product-1.svg"');
    expect(catalogue).toContain("product.bestSeller || product.featured");
    expect(catalogue).toContain(".slice(0, 4)");
  });
});
