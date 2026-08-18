"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { YasLogo } from "@/components/brand/yas-logo";
import { CustomerProfileLink } from "@/components/customer-profile-link";
import type { StorefrontNavItem, NavLinkTuple, HeaderSection } from "@/lib/navigation";
import { FALLBACK_HEADER_ITEMS } from "@/lib/navigation";

interface SiteHeaderProps {
  navItems?: StorefrontNavItem[];
}

export function SiteHeader({ navItems }: SiteHeaderProps) {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const itemsToRender = (navItems && navItems.length > 0) ? navItems : FALLBACK_HEADER_ITEMS;

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && Boolean(pathname?.startsWith(`${href}/`)));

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
      setOpenMenu((current) => (current === name ? null : current));
      closeTimerRef.current = null;
    }, 200);
  };

  const renderDropdown = (id: string, label: string, links: NavLinkTuple[]) => (
    <div
      key={id}
      className="nav-item dropdown-wrap"
      onMouseEnter={() => openImmediately(id)}
      onMouseLeave={() => closeAfterDelay(id)}
      onFocus={() => openImmediately(id)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeAfterDelay(id);
      }}
    >
      <button
        type="button"
        className="dropdown-trigger"
        onClick={() => openImmediately(id)}
        aria-expanded={openMenu === id}
        aria-controls={`${id}-menu`}
      >
        {label} <ChevronDown className="chevron" />
      </button>
      {openMenu === id && (
        <div
          id={`${id}-menu`}
          className="dropdown-menu"
          role="menu"
          onMouseEnter={cancelClose}
          onMouseLeave={() => closeAfterDelay(id)}
        >
          {links.map(([text, href]) => (
            <Link role="menuitem" key={text} href={href}>
              {text}
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  const renderMegaMenu = (id: string, label: string, sections: HeaderSection[]) => (
    <div
      key={id}
      className="nav-item dropdown-wrap clothing-wrap"
      onMouseEnter={() => openImmediately(id)}
      onMouseLeave={() => closeAfterDelay(id)}
      onFocus={() => openImmediately(id)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) closeAfterDelay(id);
      }}
    >
      <button
        type="button"
        className="dropdown-trigger"
        onClick={() => openImmediately(id)}
        aria-expanded={openMenu === id}
        aria-controls={`${id}-menu`}
      >
        {label} <ChevronDown className="chevron" />
      </button>
      {openMenu === id && (
        <div
          id={`${id}-menu`}
          className="dropdown-menu mega-menu"
          role="menu"
          onMouseEnter={cancelClose}
          onMouseLeave={() => closeAfterDelay(id)}
        >
          {sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.links.map(([text, href]) => (
                <Link role="menuitem" key={text} href={href}>
                  {text}
                </Link>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <header ref={headerRef} className="site-header">
      <Link href="/" className="logo-link" aria-label="YAS Home">
        <YasLogo className="brand-logo-img" variant="light" size="header" />
      </Link>

      {/* DESKTOP NAVIGATION */}
      <nav className="header-nav" aria-label="Primary navigation">
        {itemsToRender.map((item) => {
          if (item.type === "MEGA_MENU" && item.sections) {
            return renderMegaMenu(item.id, item.label, item.sections);
          }
          if (item.type === "DROPDOWN" && item.items) {
            return renderDropdown(item.id, item.label, item.items);
          }
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`nav-item ${isActive(item.href) ? "is-active" : ""}`}
              target={item.openInNewTab ? "_blank" : undefined}
              rel={item.openInNewTab ? "noopener noreferrer" : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="header-actions storefront-header-actions">
        <Link href="/search" aria-label="Search">
          <Search className="icon" />
        </Link>
        <Link href="/account/wishlist" aria-label="Wishlist">
          <Heart className="icon" />
        </Link>
        <Link href="/cart" aria-label="Cart" className="cart-icon-link">
          <ShoppingBag className="icon" />
        </Link>
        <CustomerProfileLink />
        <button
          className="mobile-menu-toggle"
          type="button"
          onClick={() => setMobileOpen((value) => !value)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
        >
          {mobileOpen ? <X /> : <Menu />}
        </button>
      </div>

      {/* MOBILE NAVIGATION */}
      {mobileOpen && (
        <nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation">
          {itemsToRender.map((item) => {
            if (item.type === "MEGA_MENU" && item.sections) {
              return (
                <MobileSection key={item.id} label={item.label}>
                  {item.sections.map((section) => (
                    <div className="mobile-menu-group" key={section.heading}>
                      <h3>{section.heading}</h3>
                      {section.links.map(([text, href]) => (
                        <Link key={text} href={href}>
                          {text}
                        </Link>
                      ))}
                    </div>
                  ))}
                </MobileSection>
              );
            }

            if (item.type === "DROPDOWN" && item.items) {
              return (
                <MobileSection key={item.id} label={item.label}>
                  {item.items.map(([text, href]) => (
                    <Link key={text} href={href}>
                      {text}
                    </Link>
                  ))}
                </MobileSection>
              );
            }

            return (
              <Link key={item.id} href={item.href}>
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}

function MobileSection({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mobile-menu-section">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        {label}
        <ChevronDown />
      </button>
      {open && <div className="mobile-menu-panel">{children}</div>}
    </div>
  );
}
