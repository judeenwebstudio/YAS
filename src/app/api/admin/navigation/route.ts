import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/admin";
import { isValidUrl } from "@/lib/navigation";
import { rateLimit, sanitizeText } from "@/lib/security";

export async function GET() {
  try {
    await requireAdminPermission("navigation.view");

    const items = await db.navigationItem.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: {
        children: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          include: {
            children: {
              orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
            },
          },
        },
      },
    });

    return NextResponse.json(items);
  } catch (error) {
    const status = error instanceof Error && error.message.startsWith("Forbidden") ? 403 : 401;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unauthorized" }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdminPermission("navigation.manage");

    if (!rateLimit(`admin-nav:${admin.id}`, 30, 300000)) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const body = await request.json();
    const label = sanitizeText(String(body.label || "").trim(), 100);
    const href = body.href ? String(body.href).trim() : null;
    const parentId = body.parentId ? String(body.parentId).trim() : null;
    const type = body.type || "LINK";
    const placement = body.placement || "HEADER";
    const groupLabel = body.groupLabel ? sanitizeText(String(body.groupLabel).trim(), 100) : null;
    const sortOrder = Number.isInteger(body.sortOrder) ? Number(body.sortOrder) : 0;
    const isActive = typeof body.isActive === "boolean" ? body.isActive : true;
    const openInNewTab = typeof body.openInNewTab === "boolean" ? body.openInNewTab : false;

    if (!label || label.length < 1) {
      return NextResponse.json({ error: "Menu label is required." }, { status: 400 });
    }

    if (href && !isValidUrl(href)) {
      return NextResponse.json({ error: "Invalid or unsafe URL scheme." }, { status: 400 });
    }

    // Check parent and max hierarchy depth (max 3 levels)
    if (parentId) {
      const parent = await db.navigationItem.findUnique({
        where: { id: parentId },
        include: { parent: true },
      });

      if (!parent) {
        return NextResponse.json({ error: "Parent navigation item not found." }, { status: 400 });
      }

      if (parent.parent?.parentId) {
        return NextResponse.json({ error: "Maximum navigation hierarchy depth is 3 levels." }, { status: 400 });
      }
    }

    const created = await db.$transaction(async (tx) => {
      const item = await tx.navigationItem.create({
        data: {
          label,
          href,
          parentId,
          type,
          placement,
          groupLabel,
          sortOrder,
          isActive,
          openInNewTab,
        },
      });

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "NAVIGATION_ITEM_CREATED",
          entity: "NavigationItem",
          entityId: item.id,
          metadata: { label, href, type, parentId, placement },
        },
      });

      return item;
    });

    revalidatePath("/", "layout");

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const status = error instanceof Error && error.message.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to create navigation item." }, { status });
  }
}
