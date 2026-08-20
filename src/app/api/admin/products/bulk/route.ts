import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin";
import { hasAdminPermission } from "@/lib/admin-rbac";
import {
  safeBulkArchiveProducts,
  safeBulkDeleteProducts,
} from "@/lib/product-delete-service";

export async function POST(request: Request) {
  try {
    const session = await getAdminSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!hasAdminPermission(session.role, "products.manage")) {
      return NextResponse.json(
        { error: "Forbidden: Product management permission required" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { productIds, action } = body;

    if (!Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json(
        { error: "productIds must be a non-empty array." },
        { status: 400 }
      );
    }

    if (productIds.length > 100) {
      return NextResponse.json(
        { error: "Maximum bulk operation limit is 100 products per request." },
        { status: 400 }
      );
    }

    const validIds = productIds.filter(
      (id): id is string => typeof id === "string" && Boolean(id.trim())
    );

    if (validIds.length !== productIds.length) {
      return NextResponse.json(
        { error: "All productIds must be valid non-empty strings." },
        { status: 400 }
      );
    }

    if (action === "archive") {
      const result = await safeBulkArchiveProducts(validIds, session.adminId);
      revalidatePath("/", "layout");
      return NextResponse.json(result);
    }

    if (action === "delete") {
      const result = await safeBulkDeleteProducts(validIds, session.adminId);
      revalidatePath("/", "layout");
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { error: "Invalid action. Supported actions: 'archive', 'delete'." },
      { status: 400 }
    );
  } catch (error) {
    console.error("[Admin Bulk Product Error]", error);
    return NextResponse.json(
      { error: "An unexpected error occurred processing bulk product action." },
      { status: 500 }
    );
  }
}
