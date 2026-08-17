import { db } from "../src/lib/db";
import { YAS_RAGLAN_QIKINK_MAPPING } from "../src/lib/qikink-product-mapping";

async function main() {
  const mapping = YAS_RAGLAN_QIKINK_MAPPING;
  const product = await db.product.findUnique({
    where: { slug: mapping.slug },
    include: { variants: true },
  });

  if (!product) throw new Error(`Canonical product '${mapping.slug}' was not found. No changes made.`);
  const expectedSizes = Object.keys(mapping.variants);
  const variantsBySize = new Map(product.variants.map((variant) => [variant.size, variant]));
  const missing = expectedSizes.filter((size) => !variantsBySize.has(size));
  if (missing.length) throw new Error(`Missing canonical variant(s): ${missing.join(", ")}. No changes made.`);

  const storeSkus = Object.values(mapping.variants).map((entry) => entry.storeSku);
  if (new Set(storeSkus).size !== storeSkus.length) throw new Error("Verified Store SKUs are not unique. No changes made.");
  const conflicts = await db.productVariant.findMany({
    where: { qikinkSku: { in: storeSkus }, productId: { not: product.id } },
    select: { id: true, qikinkSku: true },
  });
  if (conflicts.length) throw new Error(`Store SKU conflict found: ${conflicts.map((item) => item.qikinkSku).join(", ")}. No changes made.`);

  await db.$transaction([
    db.product.update({
      where: { id: product.id },
      data: { qikinkProductId: mapping.myProductId, qikinkDesignSku: mapping.designSku },
    }),
    ...expectedSizes.map((size) => {
      const variant = variantsBySize.get(size)!;
      const verified = mapping.variants[size as keyof typeof mapping.variants];
      return db.productVariant.update({
        where: { id: variant.id },
        data: { qikinkProductSku: verified.productSku, qikinkSku: verified.storeSku },
      });
    }),
  ]);

  const saved = await db.product.findUnique({
    where: { id: product.id },
    select: { qikinkProductId: true, qikinkDesignSku: true, variants: { select: { size: true, qikinkProductSku: true, qikinkSku: true }, orderBy: { size: "asc" } } },
  });
  console.log(JSON.stringify(saved, null, 2));
}

main().finally(() => db.$disconnect());
