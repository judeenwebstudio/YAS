import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("homepage shop by category", () => {
  const homepage=readFileSync(resolve("src/app/page.tsx"),"utf8");
  const catalogue=readFileSync(resolve("src/app/[...page]/page.tsx"),"utf8");
  const styles=readFileSync(resolve("src/app/globals.css"),"utf8");

  it("renders exactly the four approved category routes", () => {
    expect(homepage).toContain('["Men","/men","/categories/men.png"');
    expect(homepage).toContain('["Women","/women","/categories/women.png"');
    expect(homepage).toContain('["Unisex","/unisex","/categories/unisex.png"');
    expect(homepage).toContain('["Kids","/kids","/categories/kids.png"');
    expect(homepage).not.toContain('href="/oversized-t-shirts"');
  });

  it("uses responsive image cards and a four-column desktop grid", () => {
    expect(homepage).toContain("<Image");
    expect(homepage).toContain("category-card");
    expect(styles).toContain("grid-template-columns: repeat(4, minmax(0, 1fr))");
    expect(styles).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
  });

  it("handles unisex through the active catalogue category flow", () => {
    expect(catalogue).toContain('unisex: "Unisex"');
    expect(catalogue).toContain('["men", "women", "unisex", "couples", "kids"].includes(key)');
  });
});
