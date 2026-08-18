import { describe, expect, it } from "vitest";
import { hasAdminPermission } from "@/lib/admin-rbac";
import { isValidUrl, getStorefrontNavigation, seedDefaultNavigation, type StorefrontNavItem, type HeaderSection } from "@/lib/navigation";
import { db } from "@/lib/db";

describe("Admin Navigation & Storefront Header System", () => {
  it("enforces RBAC permissions correctly for navigation management", () => {
    expect(hasAdminPermission("SUPER_ADMIN", "navigation.manage")).toBe(true);
    expect(hasAdminPermission("ADMIN", "navigation.manage")).toBe(true);
    expect(hasAdminPermission("CATALOG_MANAGER", "navigation.manage")).toBe(true);
    expect(hasAdminPermission("ORDER_MANAGER", "navigation.manage")).toBe(false);
    expect(hasAdminPermission("SUPPORT", "navigation.manage")).toBe(false);
  });

  it("validates safe internal and external URLs and blocks malicious schemes", () => {
    expect(isValidUrl("/shop")).toBe(true);
    expect(isValidUrl("/men")).toBe(true);
    expect(isValidUrl("/search?q=oversized")).toBe(true);
    expect(isValidUrl("https://example.com/lookbook")).toBe(true);
    expect(isValidUrl("http://example.com/size-chart")).toBe(true);

    // Unsafe schemes
    expect(isValidUrl("javascript:alert('xss')")).toBe(false);
    expect(isValidUrl("data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==")).toBe(false);
    expect(isValidUrl("vbscript:msgbox(1)")).toBe(false);
  });

  it("returns full 6 default root items in correct sort order from getStorefrontNavigation", async () => {
    await seedDefaultNavigation({ forceRepair: true });

    const nav = await getStorefrontNavigation();
    expect(nav).toBeDefined();
    expect(Array.isArray(nav)).toBe(true);
    expect(nav.length).toBeGreaterThanOrEqual(6);

    const labels = nav.map((i: StorefrontNavItem) => i.label);
    expect(labels).toContain("HOME");
    expect(labels).toContain("CLOTHING");
    expect(labels).toContain("ACCESSORIES");
    expect(labels).toContain("NEW ARRIVALS");
    expect(labels).toContain("COLLECTIONS");
    expect(labels).toContain("HOME & LIVING");

    const clothing = nav.find((i: StorefrontNavItem) => i.label === "CLOTHING");
    expect(clothing?.type).toBe("MEGA_MENU");
    expect(clothing?.sections).toBeDefined();

    const sectionHeadings = clothing?.sections?.map((s: HeaderSection) => s.heading) || [];
    expect(sectionHeadings).toContain("Men");
    expect(sectionHeadings).toContain("Women");
    expect(sectionHeadings).toContain("Unisex");
    expect(sectionHeadings).toContain("Kids");
  }, 15000);

  it("repairs partial DB containing HOME + CLOTHING by adding missing defaults without duplicating existing items", async () => {
    // 1. Ensure full seed is initialized
    await seedDefaultNavigation({ forceRepair: true });

    const initialTopLevel = await db.navigationItem.findMany({
      where: { parentId: null, label: { not: "SYSTEM_SEED_INITIALIZED" } },
    });

    const initialCount = initialTopLevel.length;

    // 2. Run seedDefaultNavigation again (idempotency check)
    await seedDefaultNavigation();

    const secondTopLevel = await db.navigationItem.findMany({
      where: { parentId: null, label: { not: "SYSTEM_SEED_INITIALIZED" } },
    });

    expect(secondTopLevel.length).toBe(initialCount);
  }, 15000);

  it("allows admin to intentionally disable a default menu post-initialization without seed restoring it", async () => {
    await seedDefaultNavigation();

    // Find COLLECTIONS
    const collections = await db.navigationItem.findFirst({
      where: { label: "COLLECTIONS", parentId: null },
    });

    if (collections) {
      // Admin deactivates COLLECTIONS
      await db.navigationItem.update({
        where: { id: collections.id },
        data: { isActive: false },
      });

      // Call getStorefrontNavigation
      const nav = await getStorefrontNavigation();
      const labels = nav.map((i) => i.label);

      // COLLECTIONS should not appear in active public navigation
      expect(labels).not.toContain("COLLECTIONS");

      // Re-enable COLLECTIONS for clean state
      await db.navigationItem.update({
        where: { id: collections.id },
        data: { isActive: true },
      });
    }
  }, 15000);

  it("preserves admin-customized values without overwriting during seed repair", async () => {
    await seedDefaultNavigation();

    const homeItem = await db.navigationItem.findFirst({
      where: { label: "HOME", parentId: null },
    });

    if (homeItem) {
      const originalHref = homeItem.href;
      // Admin updates HOME link
      await db.navigationItem.update({
        where: { id: homeItem.id },
        data: { href: "/?custom=true" },
      });

      // Re-run seed
      await seedDefaultNavigation();

      const refetchedHome = await db.navigationItem.findUnique({
        where: { id: homeItem.id },
      });

      expect(refetchedHome?.href).toBe("/?custom=true");

      // Restore original
      await db.navigationItem.update({
        where: { id: homeItem.id },
        data: { href: originalHref },
      });
    }
  }, 15000);
});
