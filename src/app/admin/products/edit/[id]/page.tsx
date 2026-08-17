import { notFound } from "next/navigation";
import { requireAdminPermission } from "@/lib/admin";
import { db } from "@/lib/db";
import { ProductForm } from "@/components/admin/product-form";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPermission("products.manage");
  const { id } = await params;

  const [dbCategories, fetched] = await Promise.all([
    db.category.findMany({ where: { isActive: true }, select: { id: true, name: true, slug: true }, orderBy: { name: "asc" } }),
    db.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: "asc" } }, category: true },
    }),
  ]);

  if (!fetched) notFound();

  const editProduct = {
    ...fetched,
    price: Number(fetched.price),
    salePrice: fetched.salePrice ? Number(fetched.salePrice) : null,
    gstRate: Number(fetched.gstRate),
    images: fetched.images.map((img) => ({
      id: img.id,
      url: img.url,
      publicId: img.publicId,
      width: img.width,
      height: img.height,
      alt: img.alt ?? undefined,
      sortOrder: img.sortOrder,
      isPrimary: img.isPrimary,
    })),
  };

  return (
    <div className="admin-page">
      <ProductForm initialData={editProduct} categories={dbCategories} />
    </div>
  );
}

