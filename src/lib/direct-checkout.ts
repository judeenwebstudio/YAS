import { db } from "@/lib/db";
import { resolveProductPricing } from "@/lib/catalog";

export async function getDirectCheckoutProduct(productId: string, variantId: string) {
  const variant = await db.productVariant.findFirst({
    where: { id: variantId, productId, product: { status: "ACTIVE" } },
    include: {
      product: {
        include: { images: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  if (!variant || !variant.inStock || variant.stock < 1) return null;
  const image = variant.product.images.find((item) => item.isPrimary)?.url
    ?? variant.product.images[0]?.url
    ?? "/products/product-1.svg";

  return {
    productId: variant.productId,
    variantId: variant.id,
    productName: variant.product.title,
    image,
    sku: variant.sku,
    qikinkSku: variant.qikinkSku,
    size: variant.size,
    colour: variant.colour,
    stock: variant.stock,
    unitPrice: resolveProductPricing(variant.product.price, variant.product.salePrice).effectivePrice,
    gstRate: Number(variant.product.gstRate),
  };
}
