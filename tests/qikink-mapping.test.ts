import { describe, expect, it, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { submitOrderToFulfilment } from "@/lib/fulfilment";
import { getStorefrontProducts } from "@/lib/catalog";

describe("Qikink Product Mapping & Fulfilment Integration", () => {
  let categoryId: string;

  beforeEach(async () => {
    const category = await db.category.findFirst();
    if (category) {
      categoryId = category.id;
    } else {
      const newCat = await db.category.create({
        data: { name: "Streetwear Tees", slug: `streetwear-tees-${Date.now()}` },
      });
      categoryId = newCat.id;
    }
  });

  it("1 & 2 & 3. Creates Qikink product mapping with six variants and correct qikinkSku values", async () => {
    const timestamp = Date.now();
    const slug = `unisex-oversized-raglan-test-${timestamp}`;
    const productSku = `BXJ-UOsRgHs-OgOw-${timestamp.toString().slice(-4)}`;

    const variantsData = [
      { size: "XS", colour: "Olive Green off white", sku: `${productSku}-XS`, qikinkSku: `UOsRgHs-OgOw-XS-${timestamp}`, stock: 100 },
      { size: "S", colour: "Olive Green off white", sku: `${productSku}-S`, qikinkSku: `UOsRgHs-OgOw-S-${timestamp}`, stock: 100 },
      { size: "M", colour: "Olive Green off white", sku: `${productSku}-M`, qikinkSku: `UOsRgHs-OgOw-M-${timestamp}`, stock: 100 },
      { size: "L", colour: "Olive Green off white", sku: `${productSku}-L`, qikinkSku: `UOsRgHs-OgOw-L-${timestamp}`, stock: 100 },
      { size: "XL", colour: "Olive Green off white", sku: `${productSku}-XL`, qikinkSku: `UOsRgHs-OgOw-XL-${timestamp}`, stock: 100 },
      { size: "XXL", colour: "Olive Green off white", sku: `${productSku}-XXL`, qikinkSku: `UOsRgHs-OgOw-XXL-${timestamp}`, stock: 100 },
    ];

    const product = await db.product.create({
      data: {
        title: "Unisex Oversized Raglan Test",
        slug,
        sku: productSku,
        description: "Test description",
        categoryId,
        price: 799,
        salePrice: 1299,
        fabric: "240 GSM Cotton",
        printMethod: "DTF",
        careInstructions: "Cold wash",
        sizeGuide: {},
        status: "ACTIVE",
        variants: {
          create: variantsData,
        },
      },
      include: { variants: true },
    });

    expect(product).toBeDefined();
    expect(product.variants.length).toBe(6);

    // 5. Size M resolves exact qikinkSku
    const sizeMVariant = product.variants.find((v) => v.size === "M");
    expect(sizeMVariant).toBeDefined();
    expect(sizeMVariant?.qikinkSku).toContain("UOsRgHs-OgOw-M");
  }, 15000);

  it("4. Prevents duplicate qikinkSku mapping across variants", async () => {
    const timestamp = Date.now();
    const duplicateSku = `DUPLICATE-QIKINK-SKU-${timestamp}`;
    const slug1 = `product-dup-1-${timestamp}`;
    const slug2 = `product-dup-2-${timestamp}`;

    await db.product.create({
      data: {
        title: "Product Dup 1",
        slug: slug1,
        sku: `SKU-DUP-1-${timestamp}`,
        description: "Desc",
        categoryId,
        price: 799,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        variants: {
          create: [{ size: "M", colour: "Black", sku: `SKU-DUP-1-M-${timestamp}`, qikinkSku: duplicateSku }],
        },
      },
    });

    await expect(
      db.product.create({
        data: {
          title: "Product Dup 2",
          slug: slug2,
          sku: `SKU-DUP-2-${timestamp}`,
          description: "Desc",
          categoryId,
          price: 799,
          fabric: "Cotton",
          printMethod: "DTF",
          careInstructions: "Wash",
          sizeGuide: {},
          variants: {
            create: [{ size: "M", colour: "Black", sku: `SKU-DUP-2-M-${timestamp}`, qikinkSku: duplicateSku }],
          },
        },
      })
    ).rejects.toThrow();
  }, 15000);

  it("6. Blocks Qikink fulfilment submission when line item has no qikinkSku", async () => {
    const timestamp = Date.now();
    const orderNumber = `BXJ-MISSING-SKU-${timestamp}`;

    const dummyProduct = await db.product.create({
      data: {
        title: "Tee without qikinkSku Product",
        slug: `no-qikink-prod-${timestamp}`,
        sku: `BXJ-NO-QIKINK-PROD-${timestamp}`,
        description: "Desc",
        categoryId,
        price: 799,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        variants: {
          create: [
            {
              size: "M",
              colour: "Black",
              sku: `BXJ-NO-QIKINK-VAR-${timestamp}`,
              qikinkSku: null,
              stock: 50,
            },
          ],
        },
      },
      include: { variants: true },
    });

    const order = await db.order.create({
      data: {
        orderNumber,
        email: "test@example.com",
        phone: "9999999999",
        fullName: "Test Customer",
        shippingAddress: { address: "123 Street", city: "Chennai", state: "Tamil Nadu", pinCode: "600001" },
        paymentMethod: "COD",
        status: "CONFIRMED",
        codStatus: "APPROVED",
        subtotal: 799,
        total: 799,
        items: {
          create: [
            {
              productId: dummyProduct.id,
              variantId: dummyProduct.variants[0].id,
              title: "Tee without qikinkSku",
              sku: "BXJ-NO-QIKINK",
              qikinkSku: null,
              hsnCode: "6109",
              gstRate: 5,
              unitPrice: 799,
              quantity: 1,
              taxableValue: 760,
              taxAmount: 39,
              lineTotal: 799,
            },
          ],
        },
      },
    });

    const result = await submitOrderToFulfilment(order.id);
    expect(result.success).toBe(false);
    expect(result.error).toContain("missing a verified Qikink My Products Store SKU");
  }, 15000);

  it("7. Published product appears on storefront catalog query", async () => {
    const timestamp = Date.now();
    const pubSlug = `published-raglan-${timestamp}`;

    const product = await db.product.create({
      data: {
        title: "Published Raglan Tee",
        slug: pubSlug,
        sku: `SKU-PUB-${timestamp}`,
        description: "Streetwear tee",
        categoryId,
        price: 799,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        status: "ACTIVE",
        images: {
          create: [{ url: "https://res.cloudinary.com/test/image/upload/v1/sample.jpg", isPrimary: true, sortOrder: 0 }],
        },
        variants: {
          create: [{ size: "M", colour: "Olive Green", sku: `SKU-PUB-M-${timestamp}`, qikinkSku: `QSKU-PUB-M-${timestamp}` }],
        },
      },
    });

    const storefrontProducts = await getStorefrontProducts();
    const found = storefrontProducts.find((p) => p.id === product.id || p.slug === pubSlug);
    expect(found).toBeDefined();
  }, 15000);
});
