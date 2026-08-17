import { describe, expect, it, beforeEach } from "vitest";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/security";

describe("Admin AuditLog Foreign Key Integrity", () => {
  let validAdminId: string;

  beforeEach(async () => {
    // Guarantee at least one valid database AdminUser exists
    const admin = await db.adminUser.findFirst();
    if (admin) {
      validAdminId = admin.id;
    } else {
      const passwordHash = await hashPassword("admin123");
      const created = await db.adminUser.create({
        data: {
          email: `test-admin-${Date.now()}@blackxju.local`,
          name: "Test Admin User",
          password: passwordHash,
          passwordHash,
          role: "SUPER_ADMIN",
          active: true,
        },
      });
      validAdminId = created.id;
    }
  });

  it("1. Product creation creates AuditLog referencing valid database AdminUser.id", async () => {
    const timestamp = Date.now();
    const productSku = `BXJ-TEST-${timestamp}`;

    const category = await db.category.findFirst();
    const categoryId = category?.id || (await db.category.create({ data: { name: "Men", slug: `men-${timestamp}` } })).id;

    // Transactional product creation matching POST /api/admin/products
    const product = await db.$transaction(async (tx) => {
      const createdProduct = await tx.product.create({
        data: {
          title: "Audit Test Product",
          slug: `audit-test-${timestamp}`,
          sku: productSku,
          description: "Testing audit log creation with valid adminId FK",
          categoryId,
          price: 999,
          fabric: "Cotton",
          printMethod: "DTF",
          careInstructions: "Wash cold",
          sizeGuide: {},
          status: "DRAFT",
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: validAdminId,
          action: "CREATE",
          entity: "Product",
          entityId: createdProduct.id,
        },
      });

      return createdProduct;
    });

    expect(product.id).toBeDefined();

    // Verify AuditLog was created referencing validAdminId
    const audit = await db.auditLog.findFirst({
      where: { entityId: product.id, action: "CREATE" },
    });

    expect(audit).not.toBeNull();
    expect(audit?.adminId).toBe(validAdminId);
  });

  it("2. Foreign key constraint prevents AuditLog creation with invalid adminId", async () => {
    const invalidAdminId = "non-existent-cuid-9999999999";

    await expect(
      db.auditLog.create({
        data: {
          adminId: invalidAdminId,
          action: "CREATE",
          entity: "Product",
          entityId: "prod_fake_123",
        },
      })
    ).rejects.toThrow();
  });

  it("3. Wrong admin identifier (email string instead of cuid) is blocked from AuditLog.adminId", async () => {
    const emailAsId = "sirajubai4646@gmail.com";

    await expect(
      db.auditLog.create({
        data: {
          adminId: emailAsId,
          action: "CREATE",
          entity: "Product",
          entityId: "prod_fake_456",
        },
      })
    ).rejects.toThrow();
  });

  it("4. Product mapping succeeds with correct AdminUser.id", async () => {
    const timestamp = Date.now();
    const productSku = `BXJ-MAP-${timestamp}`;

    const category = await db.category.findFirst();
    const categoryId = category?.id || (await db.category.create({ data: { name: "Men", slug: `men-${timestamp}` } })).id;

    const mappedProduct = await db.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          title: "Qikink Mapped Product",
          slug: `qikink-map-${timestamp}`,
          sku: productSku,
          description: "Mapped product description",
          categoryId,
          price: 799,
          status: "ACTIVE",
          variants: {
            create: [
              { size: "S", colour: "Black", sku: `${productSku}-S`, qikinkSku: `QIK-${timestamp}-S`, stock: 20 },
              { size: "M", colour: "Black", sku: `${productSku}-M`, qikinkSku: `QIK-${timestamp}-M`, stock: 20 },
            ],
          },
        },
        include: { variants: true },
      });

      await tx.auditLog.create({
        data: {
          adminId: validAdminId,
          action: "MAP_QIKINK_PRODUCT",
          entity: "Product",
          entityId: p.id,
          metadata: { variantCount: p.variants.length },
        },
      });

      return p;
    });

    expect(mappedProduct.variants.length).toBe(2);

    const audit = await db.auditLog.findFirst({
      where: { entityId: mappedProduct.id, action: "MAP_QIKINK_PRODUCT" },
    });

    expect(audit).not.toBeNull();
    expect(audit?.adminId).toBe(validAdminId);
  });
});
