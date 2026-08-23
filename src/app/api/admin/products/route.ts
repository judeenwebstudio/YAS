import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { productSchema } from "@/lib/validators";

interface ImagePayload {
  url: string;
  publicId?: string | null;
  width?: number | null;
  height?: number | null;
  alt?: string | null;
  sortOrder?: number;
  isPrimary?: boolean;
}

interface VariantPayload {
  size: string;
  colour: string;
  sku: string;
  qikinkSku?: string | null;
  qikinkProductSku?: string | null;
  stock?: number;
  inStock?: boolean;
}

export async function GET() {
  try {
    await requireAdmin();
    const products = await db.product.findMany({
      include: {
        images: {
          orderBy: { sortOrder: "asc" },
        },
        variants: true,
        category: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireAdmin();
    const type = request.headers.get("content-type") ?? "";
    const raw = type.includes("json") ? await request.json() : Object.fromEntries(await request.formData());

    const imagesInput: ImagePayload[] = Array.isArray(raw.images) ? raw.images : [];
    const variantsInput: VariantPayload[] = Array.isArray(raw.variants) ? raw.variants : [];

    const qikinkIdStr = String(raw.qikinkProductId ?? "").trim();
    const getprintxIdStr = String(raw.getprintxProductId ?? "").trim();
    const generatedSku = typeof raw.sku === "string" && raw.sku.trim()
      ? raw.sku.trim()
      : `BXJ-${qikinkIdStr || getprintxIdStr || "PROD"}-${Date.now().toString().slice(-4)}`;

    const parsed = productSchema.safeParse({
      ...raw,
      title: typeof raw.title === "string" ? raw.title.trim() : "",
      slug: typeof raw.slug === "string" ? raw.slug.trim() : "",
      description: typeof raw.description === "string" ? raw.description.trim() : "",
      categoryId: typeof raw.categoryId === "string" ? raw.categoryId.trim() : "",
      price: Number(raw.price),
      salePrice: raw.salePrice !== undefined && raw.salePrice !== null && raw.salePrice !== "" ? Number(raw.salePrice) : undefined,
      sku: generatedSku,
      hsnCode: typeof raw.hsnCode === "string" && raw.hsnCode.trim() ? raw.hsnCode.trim() : "6109",
      gstRate: Number(raw.gstRate ?? 5),
      fulfillmentProvider: raw.fulfillmentProvider || "QIKINK",
      getprintxProductId: getprintxIdStr || null,
      getprintxDesignSku: typeof raw.getprintxDesignSku === "string" && raw.getprintxDesignSku.trim() ? raw.getprintxDesignSku.trim() : null,
    });

    if (!parsed.success) {
      const issueMsgs = parsed.error.issues.map((i) => `${i.path.join(".") || "field"}: ${i.message}`);
      return NextResponse.json(
        {
          error: issueMsgs.join("; "),
          issues: parsed.error.issues,
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }
    const category = await db.category.findFirst({ where: { id: parsed.data.categoryId, isActive: true }, select: { id: true } });
    if (!category) return NextResponse.json({ error: "Select a valid active category." }, { status: 400 });

    // Duplicate qikinkSku Validation
    const qikinkSkus = variantsInput
      .map((v) => (v.qikinkSku ? String(v.qikinkSku).trim() : ""))
      .filter(Boolean);

    if (new Set(qikinkSkus).size !== qikinkSkus.length) {
      return NextResponse.json({ error: "Duplicate Qikink SKU found in variants payload." }, { status: 400 });
    }

    if (qikinkSkus.length > 0) {
      const existingVariant = await db.productVariant.findFirst({
        where: { qikinkSku: { in: qikinkSkus } },
      });

      if (existingVariant) {
        return NextResponse.json(
          { error: `Qikink SKU '${existingVariant.qikinkSku}' is already mapped to another product variant.` },
          { status: 400 }
        );
      }
    }

    // Duplicate getprintxSku Validation
    const getprintxSkus = variantsInput
      .map((v) => {
        const rawV = v as unknown as Record<string, unknown>;
        return rawV.getprintxSku ? String(rawV.getprintxSku).trim() : "";
      })
      .filter(Boolean);

    if (new Set(getprintxSkus).size !== getprintxSkus.length) {
      return NextResponse.json({ error: "Duplicate GetPrintX SKU found in variants payload." }, { status: 400 });
    }

    if (getprintxSkus.length > 0) {
      const existingGpxVariant = await db.productVariant.findFirst({
        where: { getprintxSku: { in: getprintxSkus } },
      });

      if (existingGpxVariant) {
        return NextResponse.json(
          { error: `GetPrintX SKU '${existingGpxVariant.getprintxSku}' is already mapped to another product variant.` },
          { status: 400 }
        );
      }
    }

    const hasPrimary = imagesInput.some((img: ImagePayload) => img.isPrimary);
    const preparedImages = imagesInput.map((img: ImagePayload, idx: number) => ({
      url: String(img.url),
      publicId: img.publicId ? String(img.publicId) : null,
      width: img.width ? Number(img.width) : null,
      height: img.height ? Number(img.height) : null,
      alt: img.alt ? String(img.alt) : parsed.data.title,
      sortOrder: typeof img.sortOrder === "number" ? img.sortOrder : idx,
      isPrimary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
    }));

    const preparedVariants =
      variantsInput.length > 0
        ? variantsInput.map((v) => {
            const rawV = v as unknown as Record<string, unknown>;
            return {
              size: String(v.size),
              colour: String(v.colour || "Default"),
              sku: String(v.sku || `BXJ-${parsed.data.sku}-${v.size}`),
              fulfillmentProvider: (rawV.fulfillmentProvider as unknown) || null,
              qikinkSku: v.qikinkSku ? String(v.qikinkSku).trim() : null,
              qikinkProductSku: v.qikinkProductSku ? String(v.qikinkProductSku).trim() : null,
              getprintxSku: rawV.getprintxSku ? String(rawV.getprintxSku).trim() : null,
              getprintxProductSku: rawV.getprintxProductSku ? String(rawV.getprintxProductSku).trim() : null,
              stock: typeof v.stock === "number" ? v.stock : 100,
              inStock: v.inStock !== false,
            };
          })
        : ["S", "M", "L", "XL", "XXL"].map((size) => ({
            size,
            colour: "Black",
            sku: `${parsed.data.sku}-${size}`,
            stock: 50,
            inStock: true,
          }));

    const createdProduct = await db.$transaction(async (tx) => {
      const newProduct = await tx.product.create({
        data: {
          ...parsed.data,
          qikinkProductId: qikinkIdStr || null,
          qikinkDesignSku: typeof raw.designSku === "string" && raw.designSku.trim() ? raw.designSku.trim() : null,
          getprintxProductId: getprintxIdStr || null,
          getprintxDesignSku: typeof raw.getprintxDesignSku === "string" && raw.getprintxDesignSku.trim() ? raw.getprintxDesignSku.trim() : null,
          fabric: typeof raw.fabric === "string" ? raw.fabric : "240 GSM heavy cotton",
          printMethod: typeof raw.printMethod === "string" ? raw.printMethod : "DTG",
          careInstructions: typeof raw.careInstructions === "string" ? raw.careInstructions : "Cold wash inside out",
          sizeGuide: raw.sizeGuide ?? { XS: 36, S: 38, M: 40, L: 42, XL: 44, XXL: 46 },
          status: raw.status ?? "DRAFT",
          featured: Boolean(raw.featured),
          newArrival: Boolean(raw.newArrival),
          bestSeller: Boolean(raw.bestSeller),
          images: {
            create: preparedImages,
          },
          variants: {
            create: preparedVariants,
          },
        },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
          category: true,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: session.adminId,
          action: "CREATE",
          entity: "Product",
          entityId: newProduct.id,
          metadata: {
            title: newProduct.title,
            slug: newProduct.slug,
          },
        },
      });

      return newProduct;
    });

    revalidatePath("/", "layout");
    return NextResponse.json(createdProduct, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create product" },
      { status: 400 }
    );
  }
}
