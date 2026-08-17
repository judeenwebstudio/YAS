import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { cancelCodOrder, OrderCancellationError } from "@/lib/order-cancellation";

const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
let adminId: string;
let categoryId: string;
const orderIds: string[] = [];
const productIds: string[] = [];
let fixtureIndex = 0;

async function fixture(quantities: number[]) {
  const index = fixtureIndex++;
  const product = await db.product.create({
    data: {
      title: `Cancellation fixture ${run}`,
      slug: `cancellation-fixture-${run}-${index}`,
      sku: `CANCEL-${run}-${index}`,
      description: "Controlled cancellation test fixture",
      categoryId,
      price: 500,
      status: "DRAFT",
      variants: { create: quantities.map((_, variantIndex) => ({ size: `T${variantIndex}`, colour: "Test", sku: `CANCEL-${run}-${index}-V${variantIndex}`, stock: 10 + variantIndex })) },
    },
    include: { variants: true },
  });
  productIds.push(product.id);
  const order = await db.order.create({
    data: {
      orderNumber: `C${Date.now().toString(36)}${orderIds.length}`.slice(0, 15).toUpperCase(),
      email: "cancel-test@example.invalid",
      phone: "9876543210",
      fullName: "Cancellation Test",
      shippingAddress: {},
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      codStatus: "PENDING_REVIEW",
      subtotal: 500,
      total: 500,
      items: { create: product.variants.map((variant, index) => ({ productId: product.id, variantId: variant.id, title: product.title, sku: variant.sku, hsnCode: "6109", gstRate: 5, unitPrice: 500, quantity: quantities[index], taxableValue: 476.19, taxAmount: 23.81, lineTotal: 500 })) },
    },
    include: { items: true },
  });
  orderIds.push(order.id);
  return { product, order };
}

describe.sequential("COD cancellation database transaction", () => {
  beforeAll(async () => {
    const admin = await db.adminUser.findFirst();
    if (!admin) throw new Error("A database admin is required for cancellation audit tests.");
    adminId = admin.id;
    const category = await db.category.create({ data: { name: `Cancel Test ${run}`, slug: `cancel-test-${run}` } });
    categoryId = category.id;
  }, 30_000);

  afterAll(async () => {
    await db.auditLog.deleteMany({ where: { entity: "Order", entityId: { in: orderIds } } });
    await db.order.deleteMany({ where: { id: { in: orderIds } } });
    await db.product.deleteMany({ where: { id: { in: productIds } } });
    if (categoryId) await db.category.delete({ where: { id: categoryId } });
  }, 30_000);

  it("restores quantity exactly once and writes audit logs", async () => {
    const { product, order } = await fixture([2]);
    const first = await cancelCodOrder(order.id, adminId, "COD rejected");
    const repeated = await cancelCodOrder(order.id, adminId, "COD rejected again");
    const variant = await db.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } });
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(first.inventoryRestored).toBe(true);
    expect(repeated.idempotent).toBe(true);
    expect(variant.stock).toBe(12);
    expect(saved.status).toBe("CANCELLED");
    expect(saved.codStatus).toBe("REJECTED");
    expect(saved.inventoryRestoredAt).not.toBeNull();
    expect(await db.auditLog.count({ where: { entityId: order.id, action: "ORDER_INVENTORY_RESTORED" } })).toBe(1);
  }, 30_000);

  it("concurrent cancellation restores every variant once", async () => {
    const { product, order } = await fixture([2, 3]);
    const results = await Promise.all([cancelCodOrder(order.id, adminId, "Concurrent A"), cancelCodOrder(order.id, adminId, "Concurrent B")]);
    const variants = await db.productVariant.findMany({ where: { productId: product.id }, orderBy: { size: "asc" } });
    expect(results.filter((result) => result.inventoryRestored)).toHaveLength(1);
    expect(variants.map((variant) => variant.stock)).toEqual([12, 14]);
    expect(await db.auditLog.count({ where: { entityId: order.id, action: "ORDER_INVENTORY_RESTORED" } })).toBe(1);
  }, 30_000);

  it("does not cancel or restore an order already submitted to Qikink", async () => {
    const { product, order } = await fixture([1]);
    await db.fulfilmentRecord.create({ data: { orderId: order.id, provider: "QIKINK", idempotencyKey: `cancel-test:${run}`, externalOrderId: `QK-${run}`, status: "SUBMITTED" } });
    await expect(cancelCodOrder(order.id, adminId, "Should block")).rejects.toBeInstanceOf(OrderCancellationError);
    const variant = await db.productVariant.findUniqueOrThrow({ where: { id: product.variants[0].id } });
    const saved = await db.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(variant.stock).toBe(10);
    expect(saved.status).toBe("PENDING");
    expect(saved.inventoryRestoredAt).toBeNull();
  }, 30_000);
});
