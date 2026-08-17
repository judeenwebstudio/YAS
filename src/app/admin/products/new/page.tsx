import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";

export default async function NewProductPage() {
  await requireAdminPermission("products.manage");
  const dbCategories = await db.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="admin-page">
      <ProductForm categories={dbCategories} />
    </div>
  );
}

