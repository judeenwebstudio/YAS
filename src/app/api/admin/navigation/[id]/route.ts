import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdminPermission } from "@/lib/admin";
import { isValidUrl } from "@/lib/navigation";
import { rateLimit, sanitizeText } from "@/lib/security";

async function isDescendant(targetId: string, potentialParentId: string): Promise<boolean> {
  let currentId: string | null = potentialParentId;

  while (currentId) {
    if (currentId === targetId) return true;
    const parentItem: { parentId: string | null } | null = await db.navigationItem.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    });
    currentId = parentItem ? parentItem.parentId : null;
  }

  return false;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminPermission("navigation.manage");
    const { id } = await params;

    if (!rateLimit(`admin-nav-item:${admin.id}`, 40, 300000)) {
      return NextResponse.json({ error: "Too many requests." }, { status: 429 });
    }

    const existing = await db.navigationItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Navigation item not found." }, { status: 404 });
    }

    const body = await request.json();
    const label = body.label !== undefined ? sanitizeText(String(body.label).trim(), 100) : existing.label;
    const href = body.href !== undefined ? (body.href ? String(body.href).trim() : null) : existing.href;
    const parentId = body.parentId !== undefined ? (body.parentId ? String(body.parentId).trim() : null) : existing.parentId;
    const type = body.type !== undefined ? body.type : existing.type;
    const placement = body.placement !== undefined ? body.placement : existing.placement;
    const groupLabel = body.groupLabel !== undefined ? (body.groupLabel ? sanitizeText(String(body.groupLabel).trim(), 100) : null) : existing.groupLabel;
    const sortOrder = typeof body.sortOrder === "number" ? body.sortOrder : existing.sortOrder;
    const isActive = typeof body.isActive === "boolean" ? body.isActive : existing.isActive;
    const openInNewTab = typeof body.openInNewTab === "boolean" ? body.openInNewTab : existing.openInNewTab;
    const isArchived = typeof body.isArchived === "boolean" ? body.isArchived : existing.isArchived;

    if (label.length < 1) {
      return NextResponse.json({ error: "Menu label is required." }, { status: 400 });
    }

    if (href && !isValidUrl(href)) {
      return NextResponse.json({ error: "Invalid or unsafe URL scheme." }, { status: 400 });
    }

    // Hierarchy safety: self-parent check
    if (parentId === id) {
      return NextResponse.json({ error: "A navigation item cannot be its own parent." }, { status: 400 });
    }

    // Hierarchy safety: parent loop check
    if (parentId && parentId !== existing.parentId) {
      const loop = await isDescendant(id, parentId);
      if (loop) {
        return NextResponse.json({ error: "Parent loop detected. Cannot assign a child/descendant as parent." }, { status: 400 });
      }

      // Depth check
      const parent = await db.navigationItem.findUnique({
        where: { id: parentId },
        include: { parent: true },
      });

      if (parent?.parent?.parentId) {
        return NextResponse.json({ error: "Maximum navigation hierarchy depth is 3 levels." }, { status: 400 });
      }
    }

    const updated = await db.$transaction(async (tx) => {
      const item = await tx.navigationItem.update({
        where: { id },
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
          isArchived,
        },
      });

      let action = "NAVIGATION_ITEM_UPDATED";
      if (isArchived !== existing.isArchived) {
        action = isArchived ? "NAVIGATION_ITEM_ARCHIVED" : "NAVIGATION_ITEM_RESTORED";
      } else if (isActive !== existing.isActive) {
        action = "NAVIGATION_ITEM_STATUS_CHANGED";
      }

      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action,
          entity: "NavigationItem",
          entityId: id,
          metadata: { label, href, isActive, isArchived, parentId },
        },
      });

      return item;
    });

    revalidatePath("/", "layout");

    return NextResponse.json(updated);
  } catch (error) {
    const status = error instanceof Error && error.message.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to update navigation item." }, { status });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdminPermission("navigation.manage");
    const { id } = await params;

    const existing = await db.navigationItem.findUnique({
      where: { id },
      include: { _count: { select: { children: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Navigation item not found." }, { status: 404 });
    }

    // Safety check: do not hard-delete items with children
    if (existing._count.children > 0) {
      return NextResponse.json(
        { error: "Cannot hard-delete a menu item with submenus. Archive it or delete/reassign submenus first." },
        { status: 400 }
      );
    }

    await db.$transaction(async (tx) => {
      await tx.navigationItem.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          adminId: admin.id,
          action: "NAVIGATION_ITEM_DELETED",
          entity: "NavigationItem",
          entityId: id,
          metadata: { label: existing.label },
        },
      });
    });

    revalidatePath("/", "layout");

    return NextResponse.json({ success: true });
  } catch (error) {
    const status = error instanceof Error && error.message.startsWith("Forbidden") ? 403 : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Unable to delete navigation item." }, { status });
  }
}
