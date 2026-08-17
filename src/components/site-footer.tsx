"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { YasLogo } from "@/components/brand/yas-logo";
import { BRAND } from "@/lib/brand";
import { getPublicContactLinks } from "@/lib/public-contact";
import type { PublicSiteSettings } from "@/lib/site-settings";

const columns = [
  ["Clothing", [["Men", "/men"], ["Women", "/women"], ["Unisex", "/search?q=unisex"], ["Kids", "/kids"]]],
  ["Accessories", [["Caps & Hats", "/search?q=caps+hats"], ["iPhone Gear", "/search?q=iphone+gear"]]],
  ["Collections", [["Tamil", "/search?q=tamil"], ["English", "/search?q=english"], ["Hindi", "/search?q=hindi"], ["Malayalam", "/search?q=malayalam"], ["Telugu", "/search?q=telugu"]]],
  ["Home & Living", [["Wall Art", "/search?q=wall+art"], ["Mugs & Drinkware", "/search?q=mugs+drinkware"]]],
] as const;
const supportLinks = [["About Us", "/about"], ["Contact", "/contact"], ["FAQ", "/faq"], ["Size Guide", "/size-guide"], ["Track Order", "/track-order"]] as const;

const legalLinks = [["Privacy Policy", "/privacy-policy"], ["Terms and Conditions", "/terms-conditions"], ["Shipping Policy", "/shipping-policy"], ["Return and Refund Policy", "/returns-refunds"], ["Cancellation Policy", "/cancellation-policy"]] as const;

function InstagramIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>; }
function FacebookIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8h3V4h-3c-3.3 0-5 2-5 5v2H6v4h3v7h4v-7h3.5l.5-4h-4V9c0-.7.3-1 1-1Z"/></svg>; }
function PinterestIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.1 2C6.6 2 3 5.9 3 10.9c0 3.7 2.1 5.8 4.1 5.8.6 0 .9-1.6.9-2 0-.5-1.2-1.5-1.2-3.4 0-3.5 2.7-6.1 6.3-6.1 3.4 0 5.3 2.1 5.3 4.8 0 3.6-1.6 6.7-4 6.7-1.3 0-2.3-1.1-2-2.4.4-1.6 1.1-3.3 1.1-4.5 0-1-.6-1.9-1.7-1.9-1.4 0-2.5 1.4-2.5 3.3 0 1.2.4 2 .4 2L8 20.5c-.2.9 0 2 .1 2.8.7-.9 1.7-2.3 2.1-3.6l.8-3c.4.8 1.7 1.5 3 1.5 4 0 6.7-3.6 6.7-8.5C20.7 5.5 17.2 2 12.1 2Z"/></svg>; }
export function SiteFooter({ settings }: { settings: PublicSiteSettings }) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;
  const socials = [["Instagram", settings.instagramUrl, InstagramIcon], ["Facebook", settings.facebookUrl, FacebookIcon], ["Pinterest", settings.pinterestUrl, PinterestIcon]] as const;
  const activeSocials = socials.filter(([, url]) => Boolean(url));
  const contact = getPublicContactLinks(settings);
  return <footer className="site-footer"><div className="footer-main footer-main-expanded">
    <section className="footer-brand"><Link className="footer-logo" href="/" aria-label="YAS home"><YasLogo variant="light" size="footer"/></Link><p>Premium Indian streetwear made for those who wear their attitude.</p>{activeSocials.length > 0 && <div className="social-links" aria-label="YAS social media">{activeSocials.map(([label, url, Icon]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={`YAS on ${label}`}><Icon/></a>)}</div>}</section>
    {columns.map(([heading, links]) => <nav className="footer-column" aria-label={heading} key={heading}><h2>{heading}</h2>{links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav>)}
    <nav className="footer-column" aria-label="Customer Support"><h2>Support</h2>{supportLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}{contact.email?<a href={contact.emailHref} target="_blank" rel="noopener noreferrer" aria-label="Email YAS support">{contact.email}</a>:null}</nav>
  </div><div className="footer-bottom"><p className="footer-trust-line">Secure Payments • COD Available • Pan-India Delivery</p><nav className="footer-policy-links" aria-label="Legal links">{legalLinks.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}</nav><div className="footer-copyright"><p>© 2026 YAS. All Rights Reserved.</p><p>{BRAND.tagline}.</p></div></div></footer>;
}
