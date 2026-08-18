import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/admin";
import { rateLimit } from "@/lib/security";

export async function POST(request: Request) {
  try {
    const admin = await requireAdminPermission("navigation.manage");

    if (!rateLimit(`admin-nav-reorder:${admin.id}`, 30, 300000)) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const body = await request.json();
    const { items } = body as { items: Array<{ id: string; sortOrder: number }> };

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Items array is required for reordering." }, { status: 400 });
    }

    await db.$transaction(async (tx) => {
      for (const item of items) {
        if (typeof item.id === "string" && typeof item.sortOrder === "number") {
          await tx.navigationItem.update({
            where: { id: item.id },
            data: { sortOrder: item.sortOrder },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "NAVIGATION_ITEM_REORDERED",
          entity: "NavigationItem",
          entityId: "batch",
          metadata: { itemCount: items.length },
        },
      });
    });

    revalidatePath("/", "layout");

    return NextResponse.json({ success: true });
  } catch (error) {
    const status = error instanceof Error && error.message.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to reorder navigation items." }, { status });
  }
}
