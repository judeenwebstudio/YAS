"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  Package,
  ScrollText,
  Settings,
  Shield,
  ShoppingCart,
  Tags,
  Truck,
  Users,
} from "lucide-react";
import type { AdminRole } from "@prisma/client";
import type { AdminPermission } from "@/lib/admin-rbac";
import { hasAdminPermission } from "@/lib/admin-rbac";

const areas = [
  ["Dashboard", "", LayoutDashboard,"dashboard.view"],
  ["Products", "products", Package,"products.view"],
  ["Orders", "orders", ShoppingCart,"orders.view"],
  ["Customers", "customers", Users,"customers.view"],
  ["Navigation", "navigation", Menu,"navigation.view"],
  ["Categories", "categories", Tags,"categories.manage"],
  ["Inventory", "inventory", Package,"inventory.view"],
  ["Coupons", "coupons", Tags,"coupons.view"],
  ["Banners", "banners", ImageIcon,"banners.view"],
  ["Media library", "media", ImageIcon,"media.view"],
  ["Fulfilment", "fulfilment", Truck,"orders.fulfil"],
  ["Site settings", "settings", Settings,"settings.view"],
  ["Policies", "policies", ScrollText,"policies.view"],
  ["Admin users & roles", "admins", Shield,"admins.view"],
  ["Audit logs", "audit", ScrollText,"audit.view"],
] as const;


export function AdminSidebarNav({role}:{role?:AdminRole}) {
  const pathname = usePathname();

  if (pathname === "/admin/login") return null;

  const currentSection = pathname === "/admin" || pathname === "/admin/"
    ? ""
    : pathname.split("/")[2] || "";

  return (
    <nav style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      {areas.filter(([, , , permission])=>role&&hasAdminPermission(role,permission as AdminPermission)).map(([name, href, AreaIcon]) => {
        const isActive = href === "" ? currentSection === "" : currentSection === href;
        const linkHref = href ? `/admin/${href}` : "/admin";

        return (
          <Link
            className={`admin-nav-item ${isActive ? "active" : ""}`}
            href={linkHref}
            key={name}
            prefetch={true}
          >
            <AreaIcon />
            <span>{name}</span>
          </Link>
        );
      })}
      <form action="/api/auth/admin/logout" method="post"><button className="admin-nav-item admin-logout" type="submit"><span>Sign out</span></button></form>
    </nav>
  );
}
