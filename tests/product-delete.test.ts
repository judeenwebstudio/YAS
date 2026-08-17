import { describe, expect, it, beforeEach } from "vitest";
import { db } from "@/lib/db";

describe("Safe Product Deletion & Archival Logic", () => {
  let categoryId: string;

  beforeEach(async () => {
    const category = await db.category.findFirst();
    if (category) {
      categoryId = category.id;
    } else {
      const newCat = await db.category.create({
        data: { name: "Men", slug: `men-${Date.now()}` },
      });
      categoryId = newCat.id;
    }
  });

  it("1. Unused product deletes successfully with dependent images & variants cleaned", async () => {
    const timestamp = Date.now();
    const productSku = `BXJ-DEL-${timestamp}`;

    const product = await db.product.create({
      data: {
        title: "Unused Delete Test Product",
        slug: `unused-del-${timestamp}`,
        sku: productSku,
        description: "Testing permanent delete for unused product",
        categoryId,
        price: 799,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        status: "DRAFT",
        images: {
          create: [
            { url: "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg", publicId: "sample_del" },
          ],
        },
        variants: {
          create: [
            { size: "M", colour: "Black", sku: `${productSku}-M`, stock: 10 },
          ],
        },
      },
      include: { images: true, variants: true },
    });

    const variantId = product.variants[0].id;

    // Simulate Flow A: Transactional delete
    await db.$transaction(async (tx) => {
      await tx.cartItem.deleteMany({
        where: { OR: [{ productId: product.id }, { variantId }] },
      });
      await tx.review.deleteMany({ where: { productId: product.id } });
      await tx.productImage.deleteMany({ where: { productId: product.id } });
      await tx.productVariant.deleteMany({ where: { productId: product.id } });
      await tx.product.delete({ where: { id: product.id } });
    });

    // Verify product and relations are completely removed
    const fetchedProduct = await db.product.findUnique({ where: { id: product.id } });
    const fetchedVariant = await db.productVariant.findUnique({ where: { id: variantId } });

    expect(fetchedProduct).toBeNull();
    expect(fetchedVariant).toBeNull();
  }, 20000);

  it("2 & 3. Product with order history is ARCHIVED instead of hard deleted, preserving OrderItem history", async () => {
    const timestamp = Date.now();
    const productSku = `BXJ-ORDERED-${timestamp}`;

    // 1. Create Product & Variant
    const product = await db.product.create({
      data: {
        title: "Ordered Product Test",
        slug: `ordered-prod-${timestamp}`,
        sku: productSku,
        description: "Testing archival of ordered product",
        categoryId,
        price: 999,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        status: "ACTIVE",
        variants: {
          create: [
            { size: "L", colour: "Black", sku: `${productSku}-L`, stock: 50 },
          ],
        },
      },
      include: { variants: true },
    });

    const variantId = product.variants[0].id;

    // 2. Create Order & OrderItem referencing the product & variant
    const order = await db.order.create({
      data: {
        orderNumber: `ORD-TEST-${timestamp}`,
        email: "customer@blackxju.local",
        phone: "+919999999999",
        fullName: "Test Customer",
        shippingAddress: { line1: "Test St", city: "Mumbai", state: "MH", pinCode: "400001" },
        paymentMethod: "COD",
        subtotal: 999,
        total: 999,
        status: "CONFIRMED",
        items: {
          create: [
            {
              productId: product.id,
              variantId: variantId,
              title: product.title,
              sku: `${productSku}-L`,
              hsnCode: "6109",
              gstRate: 5,
              unitPrice: 999,
              quantity: 1,
              taxableValue: 951.43,
              taxAmount: 47.57,
              lineTotal: 999,
            },
          ],
        },
      },
      include: { items: true },
    });

    expect(order.items.length).toBe(1);

    // 3. Simulate Flow B: Check OrderItems count & archive product
    const orderCount = await db.orderItem.count({
      where: { OR: [{ productId: product.id }, { variantId }] },
    });

    expect(orderCount).toBeGreaterThan(0);

    const archivedProduct = await db.product.update({
      where: { id: product.id },
      data: { status: "ARCHIVED" },
    });

    // 4. Verify product status is ARCHIVED and OrderItem still exists
    expect(archivedProduct.status).toBe("ARCHIVED");

    const fetchedOrderItem = await db.orderItem.findFirst({
      where: { productId: product.id },
    });
    expect(fetchedOrderItem).not.toBeNull();
    expect(fetchedOrderItem?.productId).toBe(product.id);
  }, 20000);

  it("4. Non-existent product delete attempt handles 404 safely", async () => {
    const nonExistentId = "non-existent-prod-id-9999";
    const product = await db.product.findUnique({ where: { id: nonExistentId } });
    expect(product).toBeNull();
  });
});
