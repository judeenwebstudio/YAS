import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { productSchema } from "@/lib/validators";
import { safeDeleteOrArchiveProduct } from "@/lib/product-delete-service";

interface ImagePayload {
  url: string;
  publicId?: string | null;
  width?: number | null;
  height?: number | null;
  alt?: string | null;
  sortOrder?: number;
  isPrimary?: boolean;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const product = await db.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        variants: true,
        category: true,
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    const { id } = await params;

    const existingProduct = await db.product.findUnique({ where: { id } });
    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const type = request.headers.get("content-type") ?? "";
    const raw = type.includes("json") ? await request.json() : Object.fromEntries(await request.formData());

    const imagesInput: ImagePayload[] = Array.isArray(raw.images) ? raw.images : [];

    const parsed = productSchema.safeParse({
      ...raw,
      price: Number(raw.price),
      salePrice: raw.salePrice ? Number(raw.salePrice) : undefined,
      gstRate: Number(raw.gstRate ?? 5),
      categoryId: raw.categoryId ?? existingProduct.categoryId,
      fulfillmentProvider: raw.fulfillmentProvider || existingProduct.fulfillmentProvider || "QIKINK",
      getprintxProductId: typeof raw.getprintxProductId === "string" ? raw.getprintxProductId.trim() || null : existingProduct.getprintxProductId,
      getprintxDesignSku: typeof raw.getprintxDesignSku === "string" ? raw.getprintxDesignSku.trim() || null : existingProduct.getprintxDesignSku,
    });

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid product data", details: parsed.error.flatten() }, { status: 400 });
    }
    const category = await db.category.findFirst({ where: { id: parsed.data.categoryId, isActive: true }, select: { id: true } });
    if (!category) return NextResponse.json({ error: "Select a valid active category." }, { status: 400 });

    const hasPrimary = imagesInput.some((img: ImagePayload) => img.isPrimary);
    const preparedImages = imagesInput.map((img: ImagePayload, idx: number) => ({
      productId: id,
      url: String(img.url),
      publicId: img.publicId ? String(img.publicId) : null,
      width: img.width ? Number(img.width) : null,
      height: img.height ? Number(img.height) : null,
      alt: img.alt ? String(img.alt) : parsed.data.title,
      sortOrder: typeof img.sortOrder === "number" ? img.sortOrder : idx,
      isPrimary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
    }));

    const updatedProduct = await db.$transaction(async (tx) => {
      await tx.productImage.deleteMany({
        where: { productId: id },
      });

      if (preparedImages.length > 0) {
        await tx.productImage.createMany({
          data: preparedImages,
        });
      }

      const updated = await tx.product.update({
        where: { id },
        data: {
          ...parsed.data,
          getprintxProductId: typeof raw.getprintxProductId === "string" ? raw.getprintxProductId.trim() || null : existingProduct.getprintxProductId,
          getprintxDesignSku: typeof raw.getprintxDesignSku === "string" ? raw.getprintxDesignSku.trim() || null : existingProduct.getprintxDesignSku,
          fabric: typeof raw.fabric === "string" ? raw.fabric : existingProduct.fabric,
          printMethod: typeof raw.printMethod === "string" ? raw.printMethod : existingProduct.printMethod,
          careInstructions: typeof raw.careInstructions === "string" ? raw.careInstructions : existingProduct.careInstructions,
          status: raw.status ?? existingProduct.status,
          featured: Boolean(raw.featured),
          newArrival: Boolean(raw.newArrival),
          bestSeller: Boolean(raw.bestSeller),
        },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          category: true,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: session.adminId,
          action: "UPDATE",
          entity: "Product",
          entityId: updated.id,
        },
      });
      if (updated.categoryId !== existingProduct.categoryId) await tx.auditLog.create({ data: { adminId: session.adminId, action: "PRODUCT_CATEGORY_CHANGED", entity: "Product", entityId: updated.id, metadata: { previousCategoryId: existingProduct.categoryId, categoryId: updated.categoryId } } });

      return updated;
    });

    revalidatePath("/", "layout");
    return NextResponse.json(updatedProduct);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update product" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAdmin();
    const { id } = await params;

    const result = await safeDeleteOrArchiveProduct(id, session.adminId);
    revalidatePath("/", "layout");
    return NextResponse.json(result.data, { status: result.status });
  } catch (error) {
    console.error("[Admin Delete Product Error]", error);
    return NextResponse.json(
      { error: "Failed to delete product due to database dependency rules. Please contact support." },
      { status: 500 }
    );
  }
}

