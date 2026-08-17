import { describe, expect, it, beforeEach } from "vitest";
import { db } from "@/lib/db";
import {
  safeBulkArchiveProducts,
  safeBulkDeleteProducts,
} from "@/lib/product-delete-service";

describe("Safe Bulk Product Selection & Delete/Archive Workflow", () => {
  let categoryId: string;
  let adminId: string;

  beforeEach(async () => {
    // 1. Get or create active category
    const category = await db.category.findFirst();
    if (category) {
      categoryId = category.id;
    } else {
      const newCat = await db.category.create({
        data: { name: "Bulk Test Cat", slug: `bulk-cat-${Date.now()}` },
      });
      categoryId = newCat.id;
    }

    // 2. Get or create super admin user for audit log references
    const admin = await db.adminUser.findFirst({ where: { role: "SUPER_ADMIN" } });
    if (admin) {
      adminId = admin.id;
    } else {
      const newAdmin = await db.adminUser.create({
        data: {
          email: `bulk-admin-${Date.now()}@blackxju.local`,
          name: "Bulk Admin Test",
          role: "SUPER_ADMIN",
          active: true,
        },
      });
      adminId = newAdmin.id;
    }
  });

  it("1. Bulk Archive sets product status to ARCHIVED while preserving variant stock counts", async () => {
    const timestamp = Date.now();
    const p1Sku = `BXJ-ARCH-1-${timestamp}`;
    const p2Sku = `BXJ-ARCH-2-${timestamp}`;

    const p1 = await db.product.create({
      data: {
        title: "Bulk Archive Test 1",
        slug: `bulk-arch-1-${timestamp}`,
        sku: p1Sku,
        description: "Bulk archive test 1",
        categoryId,
        price: 899,
        status: "ACTIVE",
        variants: {
          create: [{ size: "M", colour: "Black", sku: `${p1Sku}-M`, stock: 45, inStock: true }],
        },
      },
      include: { variants: true },
    });

    const p2 = await db.product.create({
      data: {
        title: "Bulk Archive Test 2",
        slug: `bulk-arch-2-${timestamp}`,
        sku: p2Sku,
        description: "Bulk archive test 2",
        categoryId,
        price: 1199,
        status: "ACTIVE",
        variants: {
          create: [{ size: "L", colour: "White", sku: `${p2Sku}-L`, stock: 30, inStock: true }],
        },
      },
      include: { variants: true },
    });

    const result = await safeBulkArchiveProducts([p1.id, p2.id], adminId);

    expect(result.success).toBe(true);
    expect(result.summary.archived).toBe(2);

    const fetchedP1 = await db.product.findUnique({
      where: { id: p1.id },
      include: { variants: true },
    });
    const fetchedP2 = await db.product.findUnique({
      where: { id: p2.id },
      include: { variants: true },
    });

    expect(fetchedP1?.status).toBe("ARCHIVED");
    expect(fetchedP1?.variants[0].stock).toBe(45); // Stock preserved
    expect(fetchedP2?.status).toBe("ARCHIVED");
    expect(fetchedP2?.variants[0].stock).toBe(30); // Stock preserved

    // Check Audit Log
    const auditLog = await db.auditLog.findFirst({
      where: { action: "PRODUCT_BULK_ARCHIVE", adminId },
      orderBy: { createdAt: "desc" },
    });
    expect(auditLog).not.toBeNull();
  }, 20000);

  it("2. Bulk Delete hard-deletes unused products and archives order-linked products safely", async () => {
    const timestamp = Date.now();
    const pUnusedSku = `BXJ-BULK-UNUSED-${timestamp}`;
    const pOrderedSku = `BXJ-BULK-ORDERED-${timestamp}`;

    // 1. Create unused product
    const pUnused = await db.product.create({
      data: {
        title: "Unused Bulk Product",
        slug: `unused-bulk-${timestamp}`,
        sku: pUnusedSku,
        description: "Testing hard delete in bulk",
        categoryId,
        price: 599,
        status: "ACTIVE",
        variants: {
          create: [{ size: "S", colour: "Black", sku: `${pUnusedSku}-S`, stock: 20 }],
        },
      },
    });

    // 2. Create ordered product & order reference
    const pOrdered = await db.product.create({
      data: {
        title: "Ordered Bulk Product",
        slug: `ordered-bulk-${timestamp}`,
        sku: pOrderedSku,
        description: "Testing safe archival in bulk",
        categoryId,
        price: 999,
        status: "ACTIVE",
        variants: {
          create: [{ size: "M", colour: "Red", sku: `${pOrderedSku}-M`, stock: 15 }],
        },
      },
      include: { variants: true },
    });

    await db.order.create({
      data: {
        orderNumber: `ORD-BULK-${timestamp}`,
        email: "bulk@blackxju.local",
        phone: "+919876543210",
        fullName: "Bulk Customer",
        shippingAddress: { line1: "Street 1", city: "Delhi", state: "DL", pinCode: "110001" },
        paymentMethod: "COD",
        subtotal: 999,
        total: 999,
        status: "CONFIRMED",
        items: {
          create: [
            {
              productId: pOrdered.id,
              variantId: pOrdered.variants[0].id,
              title: pOrdered.title,
              sku: `${pOrderedSku}-M`,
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
    });

    // Execute bulk delete on both
    const result = await safeBulkDeleteProducts([pUnused.id, pOrdered.id], adminId);

    expect(result.success).toBe(true);
    expect(result.summary.selected).toBe(2);
    expect(result.summary.deleted).toBe(1);
    expect(result.summary.archived).toBe(1);

    // Unused product must be hard deleted
    const fetchedUnused = await db.product.findUnique({ where: { id: pUnused.id } });
    expect(fetchedUnused).toBeNull();

    // Ordered product must be archived safely
    const fetchedOrdered = await db.product.findUnique({ where: { id: pOrdered.id } });
    expect(fetchedOrdered).not.toBeNull();
    expect(fetchedOrdered?.status).toBe("ARCHIVED");

    // Audit log verification
    const auditLog = await db.auditLog.findFirst({
      where: { action: "PRODUCT_BULK_DELETE", adminId },
      orderBy: { createdAt: "desc" },
    });
    expect(auditLog).not.toBeNull();
  }, 20000);
});

