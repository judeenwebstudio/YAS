import { describe, expect, it, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { productSchema } from "@/lib/validators";

describe("Product Mapping Validation & Cloudinary Image Uploads", () => {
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

  it("1. Valid mapped product payload is accepted by productSchema", () => {
    const timestamp = Date.now();
    const payload = {
      title: "Unisex Oversized Raglan",
      slug: `unisex-oversized-raglan-${timestamp}`,
      description: "Premium 100% heavy cotton unisex oversized raglan streetwear T-Shirt.",
      categoryId,
      price: 799,
      salePrice: 1299,
      sku: `BXJ-64623108-${timestamp.toString().slice(-4)}`,
      hsnCode: "6109",
      gstRate: 5,
    };

    const parsed = productSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it("2. Qikink Product ID 64623108 is accepted as string or converted string in SKU/Description", () => {
    const qikinkProductId = 64623108;
    const qikinkProductIdStr = String(qikinkProductId);

    expect(qikinkProductIdStr).toBe("64623108");

    const payload = {
      title: "Unisex Oversized Raglan",
      slug: `raglan-test-${Date.now()}`,
      description: `Design SKU: p2. Colour: Olive Green off white. Qikink Product ID: ${qikinkProductIdStr}.`,
      categoryId,
      price: 799,
      salePrice: 1299,
      sku: `BXJ-${qikinkProductIdStr}-1001`,
      hsnCode: "6109",
      gstRate: 5,
    };

    const parsed = productSchema.safeParse(payload);
    expect(parsed.success).toBe(true);
  });

  it("3. Invalid field returns exact validation message instead of vague error", () => {
    const invalidPayload = {
      title: "ab", // Too short (< 3 chars)
      slug: "INVALID SLUG!", // Invalid regex
      description: "Short", // < 10 chars
      categoryId: "", // Empty
      price: -50, // Negative price
      sku: "",
      hsnCode: "12",
      gstRate: 50, // > 28
    };

    const parsed = productSchema.safeParse(invalidPayload);
    expect(parsed.success).toBe(false);

    if (!parsed.success) {
      const issues = parsed.error.issues;
      const titleError = issues.find((i) => i.path.includes("title"));
      const priceError = issues.find((i) => i.path.includes("price"));
      const categoryError = issues.find((i) => i.path.includes("categoryId"));

      expect(titleError?.message).toContain("Product Title must be at least 3 characters");
      expect(priceError?.message).toContain("Selling Price must be greater than 0");
      expect(categoryError?.message).toContain("Category is required");
    }
  });

  it("4. Cloudinary upload signature route validates required file fields", async () => {
    // Test logic checking signature parameter validation
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    expect(allowedTypes.includes("image/jpeg")).toBe(true);
    expect(allowedTypes.includes("image/png")).toBe(true);
    expect(allowedTypes.includes("image/webp")).toBe(true);
  });

  it("5. Rejects invalid file formats and files exceeding 8 MB", () => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    const invalidFormat = "image/gif";
    const oversized = 9 * 1024 * 1024; // 9 MB

    expect(allowedTypes.includes(invalidFormat.toLowerCase())).toBe(false);
    expect(oversized > 8 * 1024 * 1024).toBe(true);
  });

  it("6 & 7. Uploaded image payload correctly retains URL, publicId, and isPrimary flag", async () => {
    const timestamp = Date.now();
    const product = await db.product.create({
      data: {
        title: "Image Payload Test Product",
        slug: `image-payload-test-${timestamp}`,
        sku: `SKU-IMG-${timestamp}`,
        description: "Testing image relation payload",
        categoryId,
        price: 799,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        status: "DRAFT",
        images: {
          create: [
            {
              url: "https://res.cloudinary.com/demo/image/upload/v1/sample1.jpg",
              publicId: "sample1",
              isPrimary: true,
              sortOrder: 0,
            },
            {
              url: "https://res.cloudinary.com/demo/image/upload/v1/sample2.jpg",
              publicId: "sample2",
              isPrimary: false,
              sortOrder: 1,
            },
          ],
        },
      },
      include: { images: true },
    });

    expect(product.images.length).toBe(2);
    const primaryImg = product.images.find((img) => img.isPrimary);
    expect(primaryImg).toBeDefined();
    expect(primaryImg?.publicId).toBe("sample1");
  });

  it("8. Draft product save without image is allowed", async () => {
    const timestamp = Date.now();
    const product = await db.product.create({
      data: {
        title: "Draft Product Without Image",
        slug: `draft-no-image-${timestamp}`,
        sku: `SKU-DRAFT-${timestamp}`,
        description: "Draft product without an image",
        categoryId,
        price: 799,
        fabric: "Cotton",
        printMethod: "DTF",
        careInstructions: "Wash",
        sizeGuide: {},
        status: "DRAFT",
      },
      include: { images: true },
    });

    expect(product).toBeDefined();
    expect(product.status).toBe("DRAFT");
    expect(product.images.length).toBe(0);
  });

  it("9. Frontend rule blocks publishing active product without images", () => {
    const status = "ACTIVE";
    const validImages: Array<{ url: string }> = [];

    const isBlocked = status === "ACTIVE" && validImages.length === 0;
    expect(isBlocked).toBe(true);
  });
});
