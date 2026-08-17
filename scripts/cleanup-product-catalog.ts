import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const APPLY = process.argv.includes("--apply");
const CANONICAL_SLUG = "unisex-oversized-raglan";
const CANONICAL_TITLE = "Unisex Oversized Raglan";
const QIKINK_PRODUCT_ID = "64623108";
const REQUIRED_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

async function main() {
  const products = await db.product.findMany({
    include: {
      category: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: [{ size: "asc" }, { colour: "asc" }] },
      _count: { select: { orderItems: true, cartItems: true, wishlistItems: true, reviews: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  const canonical = products.filter((product) => product.slug === CANONICAL_SLUG);
  if (canonical.length !== 1) {
    throw new Error(`Expected exactly one canonical slug '${CANONICAL_SLUG}', found ${canonical.length}. No changes made.`);
  }

  const keep = canonical[0];
  if (keep.title !== CANONICAL_TITLE) {
    throw new Error(`Canonical title mismatch: expected '${CANONICAL_TITLE}', found '${keep.title}'. No changes made.`);
  }

  const qikinkIdentityPresent =
    keep.sku.includes(QIKINK_PRODUCT_ID) ||
    keep.description.includes(QIKINK_PRODUCT_ID) ||
    keep.variants.some((variant) => variant.qikinkSku?.includes(QIKINK_PRODUCT_ID));
  if (!qikinkIdentityPresent) {
    throw new Error(`Canonical product does not contain Qikink Product ID ${QIKINK_PRODUCT_ID} in its persisted SKU/mapping data. No changes made.`);
  }

  const sizes = new Set(keep.variants.map((variant) => variant.size.toUpperCase()));
  const missingSizes = REQUIRED_SIZES.filter((size) => !sizes.has(size));
  const unmappedVariants = keep.variants.filter((variant) => !variant.qikinkSku);
  if (missingSizes.length > 0 || unmappedVariants.length > 0) {
    throw new Error(`Canonical variant validation failed. Missing sizes: ${missingSizes.join(", ") || "none"}; unmapped variants: ${unmappedVariants.length}. No changes made.`);
  }

  const others = products.filter((product) => product.id !== keep.id);
  const toArchive = others.filter((product) => product._count.orderItems > 0);
  const toDelete = others.filter((product) => product._count.orderItems === 0);

  if (APPLY) {
    const archiveIds = toArchive.map((product) => product.id);
    const deleteIds = toDelete.map((product) => product.id);

    await db.$transaction(async (tx) => {
      if (archiveIds.length > 0) {
        await tx.product.updateMany({ where: { id: { in: archiveIds } }, data: { status: "ARCHIVED" } });
      }
      if (deleteIds.length > 0) {
        await tx.cartItem.deleteMany({ where: { productId: { in: deleteIds } } });
        await tx.wishlistItem.deleteMany({ where: { productId: { in: deleteIds } } });
        await tx.review.deleteMany({ where: { productId: { in: deleteIds } } });
        await tx.product.deleteMany({ where: { id: { in: deleteIds } } });
      }
      await tx.product.update({ where: { id: keep.id }, data: { status: "ACTIVE" } });
    }, { maxWait: 20_000, timeout: 120_000 });
  }

  const duplicateQikinkSkus = await db.productVariant.groupBy({
    by: ["qikinkSku"],
    where: { qikinkSku: { not: null } },
    _count: { qikinkSku: true },
    having: { qikinkSku: { _count: { gt: 1 } } },
  });

  console.log(JSON.stringify({
    mode: APPLY ? "applied" : "dry-run",
    productsFound: products.length,
    productsToDelete: toDelete.length,
    productsToArchive: toArchive.length,
    canonical: {
      id: keep.id,
      title: keep.title,
      slug: keep.slug,
      sku: keep.sku,
      status: keep.status,
      category: keep.category,
      images: keep.images.length,
      variants: keep.variants.map((variant) => ({ size: variant.size, colour: variant.colour, sku: variant.sku, qikinkSku: variant.qikinkSku, stock: variant.stock, inStock: variant.inStock })),
    },
    delete: toDelete.map((product) => ({ id: product.id, title: product.title, slug: product.slug })),
    archive: toArchive.map((product) => ({ id: product.id, title: product.title, slug: product.slug, orderItems: product._count.orderItems })),
    duplicateQikinkSkus,
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
