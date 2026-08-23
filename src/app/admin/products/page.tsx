import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import { ProductListTable } from "@/components/admin/product-list-table";

export default async function AdminProductsPage() {
  await requireAdminPermission("products.view");

  const rawProducts = await db.product.findMany({
    where: { status: "ACTIVE" },
    select: {
      id: true,
      title: true,
      slug: true,
      sku: true,
      price: true,
      salePrice: true,
      status: true,
      fulfillmentProvider: true,
      category: {
        select: { name: true },
      },
      images: {
        select: {
          id: true,
          url: true,
          isPrimary: true,
          sortOrder: true,
        },
        orderBy: { sortOrder: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const dbProducts = rawProducts.map((p) => ({
    ...p,
    price: Number(p.price),
    salePrice: p.salePrice ? Number(p.salePrice) : null,
  }));

  return (
    <div className="admin-page">
      <div className="admin-top">
        <div>
          <span className="eyebrow">ADMIN CATALOG</span>
          <h1>Products</h1>
        </div>
      </div>
      <ProductListTable initialProducts={dbProducts} title="Active Products" />
    </div>
  );
}
