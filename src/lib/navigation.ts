import { db } from "@/lib/db";
import type { NavigationPlacement, NavigationItemType, NavigationItem } from "@prisma/client";

export type NavItemWithChildren = NavigationItem & {
  children: (NavigationItem & {
    children: NavigationItem[];
  })[];
};

export type NavLinkTuple = readonly [label: string, href: string];

export type HeaderSection = {
  heading: string;
  links: NavLinkTuple[];
};

export type HeaderDropdown = {
  name: string;
  label: string;
  href?: string;
  links: NavLinkTuple[];
};

export type StorefrontNavItem = {
  id: string;
  label: string;
  href: string;
  type: NavigationItemType;
  placement: NavigationPlacement;
  openInNewTab: boolean;
  sections?: HeaderSection[];
  items?: NavLinkTuple[];
};

// Hardcoded fallback data structure matching live YAS header
export const FALLBACK_CLOTHING_SECTIONS: HeaderSection[] = [
  {
    heading: "Men",
    links: [
      ["Men’s T-shirts", "/men"],
      ["Men’s Hoodies & Sweatshirts", "/search?q=mens+hoodies+sweatshirts"],
      ["Men’s Zip Hoodies & Jackets", "/search?q=mens+zip+hoodies+jackets"],
      ["Men’s Polo Shirts", "/search?q=mens+polo+shirts"],
      ["Men’s Longsleeve Shirts", "/search?q=mens+longsleeve+shirts"],
      ["Men’s Bottoms", "/search?q=mens+bottoms"],
      ["Men’s Tank Tops", "/search?q=mens+tank+tops"],
      ["Men’s New Products", "/new-arrivals?category=men"],
    ],
  },
  {
    heading: "Women",
    links: [
      ["Women’s T-Shirts", "/women"],
      ["Women’s Hoodies & Sweatshirts", "/search?q=womens+hoodies+sweatshirts"],
      ["Women’s Zip Hoodies & Jackets", "/search?q=womens+zip+hoodies+jackets"],
      ["Women’s Polo Shirts", "/search?q=womens+polo+shirts"],
      ["Women’s Longsleeve Shirts", "/search?q=womens+longsleeve+shirts"],
      ["Women’s Bottoms", "/search?q=womens+bottoms"],
      ["Women’s Tank Tops", "/search?q=womens+tank+tops"],
    ],
  },
  {
    heading: "Unisex",
    links: [
      ["Unisex Bottoms", "/search?q=unisex+bottoms"],
      ["Unisex Hoodies & Sweatshirts", "/search?q=unisex+hoodies+sweatshirts"],
      ["Unisex Longsleeve Shirts", "/search?q=unisex+longsleeve+shirts"],
      ["Unisex New Products", "/new-arrivals?category=unisex"],
      ["Unisex Polo Shirts", "/search?q=unisex+polo+shirts"],
      ["Unisex T-Shirts", "/search?q=unisex+t-shirts"],
      ["Unisex Zip Hoodies & Jackets", "/search?q=unisex+zip+hoodies+jackets"],
    ],
  },
  {
    heading: "Kids",
    links: [
      ["Boys & Girls T-Shirts", "/kids"],
      ["Boys & Girls Polo Shirts", "/search?q=kids+polo+shirts"],
      ["Boys & Girls Clothing", "/kids"],
      ["Boys & Girls Hoodies & Sweatshirts", "/search?q=kids+hoodies+sweatshirts"],
      ["Boys & Girls Longsleeve Shirts", "/search?q=kids+longsleeve+shirts"],
      ["Boys & Girls Tank Tops", "/search?q=kids+tank+tops"],
      ["Boys & Girls New Products", "/new-arrivals?category=kids"],
    ],
  },
];

export const FALLBACK_ACCESSORIES: NavLinkTuple[] = [
  ["Caps & Hats", "/search?q=caps+hats"],
  ["iPhone Gear", "/search?q=iphone+gear"],
];

export const FALLBACK_COLLECTIONS: NavLinkTuple[] = [
  ["Tamil", "/search?q=tamil"],
  ["English", "/search?q=english"],
  ["Hindi", "/search?q=hindi"],
  ["Malayalam", "/search?q=malayalam"],
  ["Telugu", "/search?q=telugu"],
];

export const FALLBACK_HOME_LIVING: NavLinkTuple[] = [
  ["Wall Art", "/search?q=wall+art"],
  ["Mugs & Drinkware", "/search?q=mugs+drinkware"],
];

export const FALLBACK_HEADER_ITEMS: StorefrontNavItem[] = [
  {
    id: "fallback-home",
    label: "HOME",
    href: "/",
    type: "LINK",
    placement: "HEADER",
    openInNewTab: false,
  },
  {
    id: "fallback-clothing",
    label: "CLOTHING",
    href: "/shop",
    type: "MEGA_MENU",
    placement: "HEADER",
    openInNewTab: false,
    sections: FALLBACK_CLOTHING_SECTIONS,
  },
  {
    id: "fallback-accessories",
    label: "ACCESSORIES",
    href: "/search?q=accessories",
    type: "DROPDOWN",
    placement: "HEADER",
    openInNewTab: false,
    items: FALLBACK_ACCESSORIES,
  },
  {
    id: "fallback-new-arrivals",
    label: "NEW ARRIVALS",
    href: "/new-arrivals",
    type: "LINK",
    placement: "HEADER",
    openInNewTab: false,
  },
  {
    id: "fallback-collections",
    label: "COLLECTIONS",
    href: "/shop",
    type: "DROPDOWN",
    placement: "HEADER",
    openInNewTab: false,
    items: FALLBACK_COLLECTIONS,
  },
  {
    id: "fallback-home-living",
    label: "HOME & LIVING",
    href: "/search?q=home+living",
    type: "DROPDOWN",
    placement: "HEADER",
    openInNewTab: false,
    items: FALLBACK_HOME_LIVING,
  },
];

/**
 * URL Safety Validation
 */
export function isValidUrl(url: string): boolean {
  if (!url) return true; // Href can be null/empty for structural dropdowns
  const trimmed = url.trim();

  // Prevent unsafe schemes
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:")
  ) {
    return false;
  }

  // Internal relative URLs
  if (trimmed.startsWith("/")) return true;

  // External HTTP/HTTPS URLs
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Idempotent Seed for /**
 * Idempotent Seed & Repair for live YAS Header structure
 */
export async function seedDefaultNavigation(options: { forceRepair?: boolean } = {}): Promise<void> {
  const marker = await db.navigationItem.findFirst({
    where: { label: "SYSTEM_SEED_INITIALIZED" },
  });

  // If initial seed was completed in the past and forceRepair is false, exit early
  if (marker && !options.forceRepair) return;

  const allExisting: NavigationItem[] = await db.navigationItem.findMany();

  const findExisting = (label: string, parentId: string | null = null): NavigationItem | undefined =>
    allExisting.find(
      (item: NavigationItem) =>
        item.label.trim().toLowerCase() === label.trim().toLowerCase() &&
        item.parentId === parentId
    );

  // 1. HOME
  let homeParent = findExisting("HOME", null);
  if (!homeParent) {
    homeParent = await db.navigationItem.create({
      data: {
        label: "HOME",
        href: "/",
        type: "LINK",
        placement: "HEADER",
        sortOrder: 10,
        isActive: true,
      },
    });
    allExisting.push(homeParent);
  }

  // 2. CLOTHING (MEGA_MENU)
  let clothingParent = findExisting("CLOTHING", null);
  if (!clothingParent) {
    clothingParent = await db.navigationItem.create({
      data: {
        label: "CLOTHING",
        href: "/shop",
        type: "MEGA_MENU",
        placement: "HEADER",
        sortOrder: 20,
        isActive: true,
      },
    });
    allExisting.push(clothingParent);
  }

  // Clothing sub-sections (Men, Women, Unisex, Kids)
  for (let sIdx = 0; sIdx < FALLBACK_CLOTHING_SECTIONS.length; sIdx++) {
    const section = FALLBACK_CLOTHING_SECTIONS[sIdx];
    let groupHeading = findExisting(section.heading, clothingParent.id);

    if (!groupHeading) {
      groupHeading = await db.navigationItem.create({
        data: {
          label: section.heading,
          parentId: clothingParent.id,
          type: "GROUP_HEADING",
          placement: "HEADER",
          groupLabel: section.heading,
          sortOrder: (sIdx + 1) * 10,
          isActive: true,
        },
      });
      allExisting.push(groupHeading);
    }

    for (let lIdx = 0; lIdx < section.links.length; lIdx++) {
      const [lText, lHref] = section.links[lIdx];
      const existingLink = findExisting(lText, groupHeading.id);
      if (!existingLink) {
        const createdLink = await db.navigationItem.create({
          data: {
            label: lText,
            href: lHref,
            parentId: groupHeading.id,
            type: "LINK",
            placement: "HEADER",
            sortOrder: (lIdx + 1) * 10,
            isActive: true,
          },
        });
        allExisting.push(createdLink);
      }
    }
  }

  // 3. ACCESSORIES (DROPDOWN)
  let accessoriesParent = findExisting("ACCESSORIES", null);
  if (!accessoriesParent) {
    accessoriesParent = await db.navigationItem.create({
      data: {
        label: "ACCESSORIES",
        href: "/search?q=accessories",
        type: "DROPDOWN",
        placement: "HEADER",
        sortOrder: 30,
        isActive: true,
      },
    });
    allExisting.push(accessoriesParent);
  }

  for (let aIdx = 0; aIdx < FALLBACK_ACCESSORIES.length; aIdx++) {
    const [aText, aHref] = FALLBACK_ACCESSORIES[aIdx];
    const existingLink = findExisting(aText, accessoriesParent.id);
    if (!existingLink) {
      const createdLink = await db.navigationItem.create({
        data: {
          label: aText,
          href: aHref,
          parentId: accessoriesParent.id,
          type: "LINK",
          placement: "HEADER",
          sortOrder: (aIdx + 1) * 10,
          isActive: true,
        },
      });
      allExisting.push(createdLink);
    }
  }

  // 4. NEW ARRIVALS
  let newArrivals = findExisting("NEW ARRIVALS", null);
  if (!newArrivals) {
    newArrivals = await db.navigationItem.create({
      data: {
        label: "NEW ARRIVALS",
        href: "/new-arrivals",
        type: "LINK",
        placement: "HEADER",
        sortOrder: 40,
        isActive: true,
      },
    });
    allExisting.push(newArrivals);
  }

  // 5. COLLECTIONS (DROPDOWN)
  let collectionsParent = findExisting("COLLECTIONS", null);
  if (!collectionsParent) {
    collectionsParent = await db.navigationItem.create({
      data: {
        label: "COLLECTIONS",
        href: "/shop",
        type: "DROPDOWN",
        placement: "HEADER",
        sortOrder: 50,
        isActive: true,
      },
    });
    allExisting.push(collectionsParent);
  }

  for (let cIdx = 0; cIdx < FALLBACK_COLLECTIONS.length; cIdx++) {
    const [cText, cHref] = FALLBACK_COLLECTIONS[cIdx];
    const existingLink = findExisting(cText, collectionsParent.id);
    if (!existingLink) {
      const createdLink = await db.navigationItem.create({
        data: {
          label: cText,
          href: cHref,
          parentId: collectionsParent.id,
          type: "LINK",
          placement: "HEADER",
          sortOrder: (cIdx + 1) * 10,
          isActive: true,
        },
      });
      allExisting.push(createdLink);
    }
  }

  // 6. HOME & LIVING (DROPDOWN)
  let homeLivingParent = findExisting("HOME & LIVING", null);
  if (!homeLivingParent) {
    homeLivingParent = await db.navigationItem.create({
      data: {
        label: "HOME & LIVING",
        href: "/search?q=home+living",
        type: "DROPDOWN",
        placement: "HEADER",
        sortOrder: 60,
        isActive: true,
      },
    });
    allExisting.push(homeLivingParent);
  }

  for (let hIdx = 0; hIdx < FALLBACK_HOME_LIVING.length; hIdx++) {
    const [hText, hHref] = FALLBACK_HOME_LIVING[hIdx];
    const existingLink = findExisting(hText, homeLivingParent.id);
    if (!existingLink) {
      const createdLink = await db.navigationItem.create({
        data: {
          label: hText,
          href: hHref,
          parentId: homeLivingParent.id,
          type: "LINK",
          placement: "HEADER",
          sortOrder: (hIdx + 1) * 10,
          isActive: true,
        },
      });
      allExisting.push(createdLink);
    }
  }

  // Create or confirm SYSTEM_SEED_INITIALIZED marker
  if (!marker) {
    await db.navigationItem.create({
      data: {
        label: "SYSTEM_SEED_INITIALIZED",
        href: null,
        type: "LINK",
        placement: "HEADER",
        sortOrder: 9999,
        isActive: false,
        isArchived: true,
      },
    });
  }
}

/**
 * Public Storefront Navigation Fetcher with Robust Fallback Safety
 */
export async function getStorefrontNavigation(): Promise<StorefrontNavItem[]> {
  try {
    // Ensure initialization is complete before querying
    const marker = await db.navigationItem.findFirst({
      where: { label: "SYSTEM_SEED_INITIALIZED" },
    });

    if (!marker) {
      await seedDefaultNavigation();
    }

    // Query DB for active, non-archived items
    const rawItems = await db.navigationItem.findMany({
      where: {
        isActive: true,
        isArchived: false,
        OR: [{ placement: "HEADER" }, { placement: "BOTH" }],
      },
      orderBy: { sortOrder: "asc" },
      include: {
        children: {
          where: { isActive: true, isArchived: false },
          orderBy: { sortOrder: "asc" },
          include: {
            children: {
              where: { isActive: true, isArchived: false },
              orderBy: { sortOrder: "asc" },
            },
          },
        },
      },
    });

    // Filter top-level items only (parentId is null)
    const topLevel = (rawItems as NavItemWithChildren[]).filter((i: NavItemWithChildren) => i.parentId === null);

    if (topLevel.length === 0) {
      return FALLBACK_HEADER_ITEMS;
    }

    return topLevel.map((item: NavItemWithChildren): StorefrontNavItem => {
      if (item.type === "MEGA_MENU") {
        const sections: HeaderSection[] = item.children.map((group) => ({
          heading: group.groupLabel || group.label,
          links: group.children.map((c: NavigationItem) => [c.label, c.href || "#"] as NavLinkTuple),
        }));

        return {
          id: item.id,
          label: item.label,
          href: item.href || "/shop",
          type: item.type,
          placement: item.placement,
          openInNewTab: item.openInNewTab,
          sections,
        };
      }

      if (item.type === "DROPDOWN") {
        const items: NavLinkTuple[] = item.children.map((c: NavigationItem) => [c.label, c.href || "#"]);

        return {
          id: item.id,
          label: item.label,
          href: item.href || "/shop",
          type: item.type,
          placement: item.placement,
          openInNewTab: item.openInNewTab,
          items,
        };
      }

      return {
        id: item.id,
        label: item.label,
        href: item.href || "/",
        type: item.type,
        placement: item.placement,
        openInNewTab: item.openInNewTab,
      };
    });
  } catch (error) {
    console.error("Navigation fetch error, serving hardcoded fallback:", error);
    return FALLBACK_HEADER_ITEMS;
  }
}

