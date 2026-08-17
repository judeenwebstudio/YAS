import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/checkout", "/order-confirmation", "/api", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/resend-verification", "/search"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
