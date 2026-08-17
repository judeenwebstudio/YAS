import { describe, expect, it } from "vitest";
import { formatIndianPhone, getPublicContactLinks, normalizeIndianPhone } from "@/lib/public-contact";
import type { PublicSiteSettings } from "@/lib/site-settings";

describe("public contact links", () => {
  it("adds India's country code to a ten-digit number", () => {
    expect(normalizeIndianPhone("91765 85663")).toBe("919176585663");
  });

  it("does not duplicate an existing country code", () => {
    expect(normalizeIndianPhone("+91 91765 85663")).toBe("919176585663");
  });

  it("formats and builds safe public links from settings", () => {
    const settings = {
      supportEmail: "yaspod2004@gmail.com",
      whatsappNumber: "9176585663",
      publicPhone: "",
    } as PublicSiteSettings;
    expect(formatIndianPhone(settings.whatsappNumber)).toBe("+91 91765 85663");
    expect(getPublicContactLinks(settings)).toMatchObject({
      emailHref: "https://mail.google.com/mail/?view=cm&fs=1&to=yaspod2004%40gmail.com",
      phoneHref: "tel:+919176585663",
      whatsappHref: "https://wa.me/919176585663",
    });
  });

  it("hides invalid or blank contact values", () => {
    const settings = { supportEmail: "", whatsappNumber: "123", publicPhone: "" } as PublicSiteSettings;
    expect(getPublicContactLinks(settings)).toMatchObject({ email: "", phone: "", whatsappHref: "" });
  });

  it("hides an invalid support email", () => {
    const settings = { supportEmail: "not-an-email", whatsappNumber: "9176585663", publicPhone: "" } as PublicSiteSettings;
    expect(getPublicContactLinks(settings)).toMatchObject({ email: "", emailHref: "" });
  });
});
