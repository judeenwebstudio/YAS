import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import { NavigationManager } from "@/components/admin/navigation-manager";
import { seedDefaultNavigation } from "@/lib/navigation";

export default async function AdminNavigationPage() {
  await requireAdminPermission("navigation.view");

  // Ensure default YAS menus are seeded if database table is completely empty
  await seedDefaultNavigation();

  // Fetch all non-archived items with recursive 3-level children
  const rawItems = await db.navigationItem.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      children: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          children: {
            orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });

  // Filter top-level items (parentId === null) for tree representation
  const topLevel = rawItems.filter((i) => i.parentId === null);

  const formattedItems = topLevel.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    children: item.children.map((child) => ({
      ...child,
      createdAt: child.createdAt.toISOString(),
      updatedAt: child.updatedAt.toISOString(),
      children: child.children.map((grandchild) => ({
        ...grandchild,
        createdAt: grandchild.createdAt.toISOString(),
        updatedAt: grandchild.updatedAt.toISOString(),
      })),
    })),
  }));

  return (
    <div className="admin-page">
      <div className="admin-top">
        <div>
          <span className="eyebrow">ADMIN STOREFRONT</span>
          <h1>Navigation</h1>
          <p>Manage storefront header menus, dropdowns, mega menus and links.</p>
        </div>
      </div>

      <NavigationManager items={formattedItems} />
    </div>
  );
}
