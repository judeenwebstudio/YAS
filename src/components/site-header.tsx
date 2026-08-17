"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { YasLogo } from "@/components/brand/yas-logo";
import { CustomerProfileLink } from "@/components/customer-profile-link";

type MenuLink = readonly [label: string, href: string];
type MenuSection = { heading: string; links: readonly MenuLink[] };

const clothing: readonly MenuSection[] = [
  { heading: "Men", links: [["Men’s T-shirts", "/men"], ["Men’s Hoodies & Sweatshirts", "/search?q=mens+hoodies+sweatshirts"], ["Men’s Zip Hoodies & Jackets", "/search?q=mens+zip+hoodies+jackets"], ["Men’s Polo Shirts", "/search?q=mens+polo+shirts"], ["Men’s Longsleeve Shirts", "/search?q=mens+longsleeve+shirts"], ["Men’s Bottoms", "/search?q=mens+bottoms"], ["Men’s Tank Tops", "/search?q=mens+tank+tops"], ["Men’s New Products", "/new-arrivals?category=men"]] },
  { heading: "Women", links: [["Women’s T-Shirts", "/women"], ["Women’s Hoodies & Sweatshirts", "/search?q=womens+hoodies+sweatshirts"], ["Women’s Zip Hoodies & Jackets", "/search?q=womens+zip+hoodies+jackets"], ["Women’s Polo Shirts", "/search?q=womens+polo+shirts"], ["Women’s Longsleeve Shirts", "/search?q=womens+longsleeve+shirts"], ["Women’s Bottoms", "/search?q=womens+bottoms"], ["Women’s Tank Tops", "/search?q=womens+tank+tops"]] },
  { heading: "Unisex", links: [["Unisex Bottoms", "/search?q=unisex+bottoms"], ["Unisex Hoodies & Sweatshirts", "/search?q=unisex+hoodies+sweatshirts"], ["Unisex Longsleeve Shirts", "/search?q=unisex+longsleeve+shirts"], ["Unisex New Products", "/new-arrivals?category=unisex"], ["Unisex Polo Shirts", "/search?q=unisex+polo+shirts"], ["Unisex T-Shirts", "/search?q=unisex+t-shirts"], ["Unisex Zip Hoodies & Jackets", "/search?q=unisex+zip+hoodies+jackets"]] },
  { heading: "Kids", links: [["Boys & Girls T-Shirts", "/kids"], ["Boys & Girls Polo Shirts", "/search?q=kids+polo+shirts"], ["Boys & Girls Clothing", "/kids"], ["Boys & Girls Hoodies & Sweatshirts", "/search?q=kids+hoodies+sweatshirts"], ["Boys & Girls Longsleeve Shirts", "/search?q=kids+longsleeve+shirts"], ["Boys & Girls Tank Tops", "/search?q=kids+tank+tops"], ["Boys & Girls New Products", "/new-arrivals?category=kids"]] },
];

const accessories: readonly MenuLink[] = [["Caps & Hats", "/search?q=caps+hats"], ["iPhone Gear", "/search?q=iphone+gear"]];
const collections: readonly MenuLink[] = [["Tamil", "/search?q=tamil"], ["English", "/search?q=english"], ["Hindi", "/search?q=hindi"], ["Malayalam", "/search?q=malayalam"], ["Telugu", "/search?q=telugu"]];
const homeLiving: readonly MenuLink[] = [["Wall Art", "/search?q=wall+art"], ["Mugs & Drinkware", "/search?q=mugs+drinkware"]];

export function SiteHeader() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isActive = (href: string) => pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, [pathname]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
        setOpenMenu(null);
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOnOutsideClick);
    };
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  if (pathname?.startsWith("/admin")) return null;

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };
  const openImmediately = (name: string) => {
    cancelClose();
    setOpenMenu(name);
  };
  const closeAfterDelay = (name: string) => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu((current) => current === name ? null : current);
      closeTimerRef.current = null;
    }, 200);
  };

  const dropdown = (name: string, label: string, links: readonly MenuLink[]) => (
    <div className="nav-item dropdown-wrap" onMouseEnter={() => openImmediately(name)} onMouseLeave={() => closeAfterDelay(name)} onFocus={() => openImmediately(name)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) closeAfterDelay(name); }}>
      <button type="button" className="dropdown-trigger" onClick={() => openImmediately(name)} aria-expanded={openMenu === name} aria-controls={`${name}-menu`}>{label} <ChevronDown className="chevron" /></button>
      {openMenu === name && <div id={`${name}-menu`} className="dropdown-menu" role="menu" onMouseEnter={cancelClose} onMouseLeave={() => closeAfterDelay(name)}>{links.map(([text, href]) => <Link role="menuitem" key={text} href={href}>{text}</Link>)}</div>}
    </div>
  );

  return <header ref={headerRef} className="site-header">
    <Link href="/" className="logo-link" aria-label="YAS Home"><YasLogo className="brand-logo-img" variant="light" size="header" /></Link>
    <nav className="header-nav" aria-label="Primary navigation">
      <Link href="/" className={`nav-item ${isActive("/") ? "is-active" : ""}`}>HOME</Link>
      <div className="nav-item dropdown-wrap clothing-wrap" onMouseEnter={() => openImmediately("clothing")} onMouseLeave={() => closeAfterDelay("clothing")} onFocus={() => openImmediately("clothing")} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) closeAfterDelay("clothing"); }}>
        <button type="button" className="dropdown-trigger" onClick={() => openImmediately("clothing")} aria-expanded={openMenu === "clothing"} aria-controls="clothing-menu">CLOTHING <ChevronDown className="chevron" /></button>
        {openMenu === "clothing" && <div id="clothing-menu" className="dropdown-menu mega-menu" role="menu" onMouseEnter={cancelClose} onMouseLeave={() => closeAfterDelay("clothing")}>{clothing.map((section) => <section key={section.heading}><h2>{section.heading}</h2>{section.links.map(([text, href]) => <Link role="menuitem" key={text} href={href}>{text}</Link>)}</section>)}</div>}
      </div>
      {dropdown("accessories", "ACCESSORIES", accessories)}
      <Link href="/new-arrivals" className={`nav-item ${isActive("/new-arrivals") ? "is-active" : ""}`}>NEW ARRIVALS</Link>
      {dropdown("collections", "COLLECTIONS", collections)}
      {dropdown("home-living", "HOME & LIVING", homeLiving)}
    </nav>
    <div className="header-actions storefront-header-actions">
      <Link href="/search" aria-label="Search"><Search className="icon" /></Link>
      <Link href="/account/wishlist" aria-label="Wishlist"><Heart className="icon" /></Link>
      <Link href="/cart" aria-label="Cart" className="cart-icon-link"><ShoppingBag className="icon" /></Link>
      <CustomerProfileLink />
      <button className="mobile-menu-toggle" type="button" onClick={() => setMobileOpen((value) => !value)} aria-expanded={mobileOpen} aria-controls="mobile-navigation" aria-label={mobileOpen ? "Close menu" : "Open menu"}>{mobileOpen ? <X /> : <Menu />}</button>
    </div>
    {mobileOpen && <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation">
      <Link href="/">Home</Link>
      <MobileSection label="Clothing">{clothing.map((section) => <div className="mobile-menu-group" key={section.heading}><h3>{section.heading}</h3>{section.links.map(([text, href]) => <Link key={text} href={href}>{text}</Link>)}</div>)}</MobileSection>
      <MobileSection label="Accessories">{accessories.map(([text, href]) => <Link key={text} href={href}>{text}</Link>)}</MobileSection>
      <Link href="/new-arrivals">New Arrivals</Link>
      <MobileSection label="Collections">{collections.map(([text, href]) => <Link key={text} href={href}>{text}</Link>)}</MobileSection>
      <MobileSection label="Home & Living">{homeLiving.map(([text, href]) => <Link key={text} href={href}>{text}</Link>)}</MobileSection>
    </nav>}
  </header>;
}

function MobileSection({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return <div className="mobile-menu-section"><button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>{label}<ChevronDown /></button>{open && <div className="mobile-menu-panel">{children}</div>}</div>;
}
