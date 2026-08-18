import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AnnouncementBar, StorefrontWhatsApp } from "@/components/announcement-bar";
import { BRAND } from "@/lib/brand";
import { getSiteUrl } from "@/lib/site-url";
import { getPublicSiteSettings } from "@/lib/site-settings";
import { getStorefrontNavigation } from "@/lib/navigation";
import "./globals.css";
import "./footer.css";
import "./account.css";
import "./info-pages.css";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: { default: `${BRAND.name} — Premium Indian Streetwear`, template: `%s | ${BRAND.name}` },
  description: BRAND.description,
  alternates: { canonical: "/" },
  applicationName: BRAND.name,
  openGraph: { title: `${BRAND.name} — Premium Indian Streetwear`, description: BRAND.description, type: "website", locale: "en_IN", siteName: BRAND.name, url: "/", images: [{ url: BRAND.assets.heroImage, alt: "YAS premium Indian streetwear" }] },
  twitter: { card: "summary_large_image", title: `${BRAND.name} — Premium Indian Streetwear`, description: BRAND.description, images: [BRAND.assets.heroImage] },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [siteSettings, navItems] = await Promise.all([
    getPublicSiteSettings(),
    getStorefrontNavigation(),
  ]);

  return (
    <html lang="en">
      <body>
        <AnnouncementBar />
        <SiteHeader navItems={navItems} />
        <main>{children}</main>
        <SiteFooter settings={siteSettings} />
        <StorefrontWhatsApp whatsappNumber={siteSettings.whatsappNumber} />
      </body>
    </html>
  );
}

