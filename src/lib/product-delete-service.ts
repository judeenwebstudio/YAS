import { v2 as cloudinary } from "cloudinary";
import { db } from "@/lib/db";

function getCloudinaryConfig() {
  let cloudName = (process.env.CLOUDINARY_CLOUD_NAME || "").trim().replace(/^["']|["']$/g, "");
  let apiKey = (process.env.CLOUDINARY_API_KEY || "").trim().replace(/^["']|["']$/g, "");
  let apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim().replace(/^["']|["']$/g, "");

  if ((!cloudName || !apiKey || !apiSecret) && process.env.CLOUDINARY_URL) {
    try {
      const rawUrl = process.env.CLOUDINARY_URL.trim();
      const url = new URL(rawUrl);
      if (url.protocol === "cloudinary:") {
        apiKey = apiKey || decodeURIComponent(url.username);
        apiSecret = apiSecret || decodeURIComponent(url.password);
        cloudName = cloudName || url.hostname;
      }
    } catch {}
  }

  return { cloudName, apiKey, apiSecret };
}

export async function deleteCloudinaryImages(publicIds: string[]): Promise<void> {
  const validIds = publicIds.filter((pid): pid is string => Boolean(pid && pid.trim()));
  if (validIds.length === 0) return;

  try {
    const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
    if (cloudName && apiKey && apiSecret) {
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
      await Promise.allSettled(
        validIds.map((publicId) => cloudinary.uploader.destroy(publicId))
      );
    }
  } catch (err) {
    console.error("[Cloudinary Cleanup Error]", err);
  }
}

export async function safeDeleteOrArchiveProduct(id: string, adminId: string) {
  const product = await db.product.findUnique({
    where: { id },
    include: {
      images: true,
      variants: {
        include: {
          _count: {
            select: { orderItems: true, inventoryAdjustments: true },
          },
        },
      },
      _count: {
        select: { orderItems: true },
      },
    },
  });

  if (!product) {
    return { status: 404, data: { error: "Product not found" } };
  }

  const orderItemsCount =
    product._count.orderItems +
    product.variants.reduce((acc, v) => acc + v._count.orderItems, 0);

  const inventoryAdjustmentsCount = product.variants.reduce(
    (acc, v) => acc + v._count.inventoryAdjustments,
    0
  );

  const totalProtectedCount = orderItemsCount + inventoryAdjustmentsCount;

  // Flow B: Product has order history or inventory adjustments -> Archive instead of hard delete
  if (totalProtectedCount > 0) {
    const archivedProduct = await db.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { id },
        data: {
          status: "ARCHIVED",
        },
      });

      await tx.auditLog.create({
        data: {
          adminId,
          action: "ARCHIVE",
          entity: "Product",
          entityId: id,
          metadata: {
            reason: "Product has existing order or inventory history and was archived",
            orderItemsCount,
            inventoryAdjustmentsCount,
          },
        },
      });

      return updated;
    });

    return {
      status: 200,
      data: {
        success: true,
        archived: true,
        message:
          "This product has existing order history and cannot be permanently deleted. It has been archived instead.",
        product: archivedProduct,
      },
    };
  }

  // Flow A: Product has NO order or inventory history -> Permanently delete safely
  const variantIds = product.variants.map((v) => v.id);

  await db.$transaction(async (tx) => {
    // 1. Delete dependent cart items
    if (variantIds.length > 0) {
      await tx.cartItem.deleteMany({
        where: {
          OR: [{ productId: id }, { variantId: { in: variantIds } }],
        },
      });
    }

    // 2. Delete wishlist items
    await tx.wishlistItem.deleteMany({
      where: { productId: id },
    });

    // 3. Delete reviews
    await tx.review.deleteMany({
      where: { productId: id },
    });

    // 4. Delete product images
    await tx.productImage.deleteMany({
      where: { productId: id },
    });

    // 5. Delete product variants
    await tx.productVariant.deleteMany({
      where: { productId: id },
    });

    // 6. Delete product record
    await tx.product.delete({
      where: { id },
    });

    // 7. Record audit log
    await tx.auditLog.create({
      data: {
        adminId,
        action: "DELETE",
        entity: "Product",
        entityId: id,
        metadata: {
          title: product.title,
          slug: product.slug,
        },
      },
    });
  });

  // Cloudinary image cleanup with Promise.allSettled after successful DB commit
  if (product.images && product.images.length > 0) {
    const publicIds = product.images
      .map((img) => img.publicId)
      .filter((pid): pid is string => Boolean(pid));
    if (publicIds.length > 0) {
      await deleteCloudinaryImages(publicIds);
    }
  }

  return {
    status: 200,
    data: {
      success: true,
      deleted: true,
      message: "Product deleted successfully.",
      deletedId: id,
    },
  };
}

export async function safeBulkArchiveProducts(productIds: string[], adminId: string) {
  let archivedCount = 0;
  let skippedCount = 0;
  const archivedIds: string[] = [];

  for (const id of productIds) {
    const product = await db.product.findUnique({ where: { id }, select: { id: true, status: true } });
    if (!product) {
      skippedCount++;
      continue;
    }

    await db.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: { status: "ARCHIVED" },
      });
    });

    archivedCount++;
    archivedIds.push(id);
  }

  // Create single compact audit log for the bulk archive operation
  await db.auditLog.create({
    data: {
      adminId,
      action: "PRODUCT_BULK_ARCHIVE",
      entity: "Product",
      metadata: {
        selectedCount: productIds.length,
        archivedCount,
        skippedCount,
        productIds: archivedIds.slice(0, 50),
      },
    },
  });

  return {
    success: true,
    action: "archive",
    summary: {
      selected: productIds.length,
      archived: archivedCount,
      skipped: skippedCount,
    },
    message: `${archivedCount} product(s) archived successfully.${skippedCount > 0 ? ` (${skippedCount} skipped)` : ""}`,
  };
}

export async function safeBulkDeleteProducts(productIds: string[], adminId: string) {
  let deletedCount = 0;
  let archivedCount = 0;
  let skippedCount = 0;
  const deletedIds: string[] = [];
  const archivedIds: string[] = [];

  for (const id of productIds) {
    const res = await safeDeleteOrArchiveProduct(id, adminId);
    if (res.status === 404) {
      skippedCount++;
    } else if (res.data.archived) {
      archivedCount++;
      archivedIds.push(id);
    } else if (res.data.deleted) {
      deletedCount++;
      deletedIds.push(id);
    } else {
      skippedCount++;
    }
  }

  // Create single compact audit log for the bulk delete operation
  await db.auditLog.create({
    data: {
      adminId,
      action: "PRODUCT_BULK_DELETE",
      entity: "Product",
      metadata: {
        selectedCount: productIds.length,
        deletedCount,
        archivedCount,
        skippedCount,
        deletedIds: deletedIds.slice(0, 50),
        archivedIds: archivedIds.slice(0, 50),
      },
    },
  });

  return {
    success: true,
    action: "delete",
    summary: {
      selected: productIds.length,
      deleted: deletedCount,
      archived: archivedCount,
      skipped: skippedCount,
    },
    message: `Selected: ${productIds.length} | Deleted: ${deletedCount} | Archived instead: ${archivedCount}${skippedCount > 0 ? ` | Skipped: ${skippedCount}` : ""}`,
  };
}
