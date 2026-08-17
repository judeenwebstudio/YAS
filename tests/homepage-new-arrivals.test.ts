import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("homepage new arrivals", () => {
  const homepage=readFileSync(resolve("src/app/page.tsx"),"utf8");
  const cataloguePage=readFileSync(resolve("src/app/[...page]/page.tsx"),"utf8");

  it("hides the complete homepage section when there are no new arrivals", () => {
    expect(homepage).toContain("newArrivals.length > 0 ?");
    expect(homepage).not.toContain('emptyMessage="No new arrivals have been published yet."');
  });

  it("keeps the heading, link, shared cards and four-product limit", () => {
    expect(homepage).toContain("New arrivals.");
    expect(homepage).toContain('href="/new-arrivals"');
    expect(homepage).toContain("<ProductGrid products={newArrivals.slice(0, 4)} />");
  });

  it("preserves the dedicated route empty state", () => {
    expect(cataloguePage).toContain('emptyMessage = "No new arrivals have been published yet."');
  });
});
