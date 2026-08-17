import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("homepage featured campaign", () => {
  const homepage=readFileSync(resolve("src/app/page.tsx"),"utf8");
  const styles=readFileSync(resolve("src/app/globals.css"),"utf8");
  const banners=readFileSync(resolve("src/lib/banners.ts"),"utf8");

  it("does not duplicate campaign artwork copy in HTML overlays", () => {
    expect(homepage).not.toContain("<h2>OWN THE STREET.</h2>");
    expect(homepage).not.toContain("Oversized fits, bold graphics and everyday attitude.</p>");
    expect(homepage).not.toContain("LOOK<br />DEEPER");
    expect(homepage).not.toContain("Enter the collection");
  });

  it("uses the dedicated responsive artwork and full-image shop link", () => {
    expect(homepage).toContain('href="/shop"');
    expect(homepage).toContain('featuredCampaign?.desktopMedia.publicUrl||"/campaign/yas-own-the-street.png"');
    expect(homepage).toContain('alt="YAS Own the Street featured streetwear collection campaign"');
    expect(homepage).toContain('width={1672}');
    expect(homepage).toContain('height={941}');
    expect(homepage).toContain('sizes="100vw"');
  });

  it("never reuses the homepage hero image as the campaign fallback", () => {
    const campaignMarkup=homepage.slice(homepage.indexOf('<section className="featured-campaign">'));
    expect(campaignMarkup).not.toContain("BRAND.assets.heroImage");
    expect(campaignMarkup).not.toContain("featured-campaign-fallback");
  });

  it("uses configurable promo media and responsive scoped styles", () => {
    expect(banners).toContain("getActiveHomepageCampaign");
    expect(styles).toContain(".featured-campaign-artwork img");
    expect(styles).toContain("object-fit: contain");
  });
});
