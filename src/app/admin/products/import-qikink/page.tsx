import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { QikinkProductMappingForm } from "@/components/admin/qikink-product-mapping-form";

export default async function ImportQikinkProductPage() {
  await requireAdmin();
  const dbCategories = await db.category.findMany({
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="admin-page">
      <div className="admin-top">
        <div>
          <span className="eyebrow">QIKINK FULFILMENT INTEGRATION</span>
          <h1>Import / Map Qikink Product</h1>
        </div>
      </div>
      <QikinkProductMappingForm categories={dbCategories} />
    </div>
  );
}
