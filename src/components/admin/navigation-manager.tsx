"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Edit2,
  Trash2,
  Archive,
  ArrowUp,
  ArrowDown,
  Eye,
  CheckCircle,
  XCircle,
  CornerDownRight,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import type { NavigationPlacement, NavigationItemType } from "@prisma/client";

export type NavItemRecord = {
  id: string;
  label: string;
  href: string | null;
  parentId: string | null;
  type: NavigationItemType;
  placement: NavigationPlacement;
  groupLabel: string | null;
  sortOrder: number;
  isActive: boolean;
  openInNewTab: boolean;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  children?: NavItemRecord[];
};

interface NavigationManagerProps {
  items: NavItemRecord[];
}

type FlatRowItem = {
  item: NavItemRecord;
  depth: number;
  siblings: NavItemRecord[];
  indexInSiblings: number;
  parentLabel: string | null;
};

export function NavigationManager({ items }: NavigationManagerProps) {
  const router = useRouter();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<NavItemRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form State
  const [label, setLabel] = useState("");
  const [href, setHref] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [type, setType] = useState<NavigationItemType>("LINK");
  const [placement, setPlacement] = useState<NavigationPlacement>("HEADER");
  const [groupLabel, setGroupLabel] = useState("");
  const [sortOrder, setSortOrder] = useState<number>(10);
  const [isActive, setIsActive] = useState(true);
  const [openInNewTab, setOpenInNewTab] = useState(false);

  // Flatten items for dropdown parents selection
  const flatItems: Array<{ id: string; label: string; depth: number }> = [];
  const buildFlatList = (nodes: NavItemRecord[], depth = 0) => {
    for (const node of nodes) {
      if (node.id !== editingItem?.id) {
        flatItems.push({ id: node.id, label: node.label, depth });
        if (node.children && node.children.length > 0 && depth < 2) {
          buildFlatList(node.children, depth + 1);
        }
      }
    }
  };
  buildFlatList(items);

  // Flatten tree for table row rendering
  const flattenTreeRows = (
    nodes: NavItemRecord[],
    depth = 0,
    parent: NavItemRecord | null = null
  ): FlatRowItem[] => {
    const result: FlatRowItem[] = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      result.push({
        item: node,
        depth,
        siblings: nodes,
        indexInSiblings: i,
        parentLabel: parent ? parent.label : node.groupLabel || null,
      });
      if (node.children && node.children.length > 0) {
        result.push(...flattenTreeRows(node.children, depth + 1, node));
      }
    }
    return result;
  };

  const flatRows = flattenTreeRows(items);

  const openCreateModal = (parent?: NavItemRecord) => {
    setEditingItem(null);
    setLabel("");
    setHref("");
    setParentId(parent ? parent.id : "");
    setType(parent ? "LINK" : "LINK");
    setPlacement("HEADER");
    setGroupLabel("");
    setSortOrder(10);
    setIsActive(true);
    setOpenInNewTab(false);
    setError(null);
    setSuccess(null);
    setModalOpen(true);
  };

  const openEditModal = (item: NavItemRecord) => {
    setEditingItem(item);
    setLabel(item.label);
    setHref(item.href || "");
    setParentId(item.parentId || "");
    setType(item.type);
    setPlacement(item.placement);
    setGroupLabel(item.groupLabel || "");
    setSortOrder(item.sortOrder);
    setIsActive(item.isActive);
    setOpenInNewTab(item.openInNewTab);
    setError(null);
    setSuccess(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        label,
        href: href.trim() || null,
        parentId: parentId || null,
        type,
        placement,
        groupLabel: groupLabel.trim() || null,
        sortOrder: Number(sortOrder),
        isActive,
        openInNewTab,
      };

      const url = editingItem ? `/api/admin/navigation/${editingItem.id}` : "/api/admin/navigation";
      const method = editingItem ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save navigation item.");

      setSuccess(editingItem ? "Navigation item updated." : "Navigation item created.");
      setModalOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (item: NavItemRecord) => {
    try {
      const res = await fetch(`/api/admin/navigation/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update status.");
      }
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error updating status.");
    }
  };

  const toggleArchive = async (item: NavItemRecord) => {
    const actionName = item.isArchived ? "restore" : "archive";
    if (!confirm(`Are you sure you want to ${actionName} "${item.label}"?`)) return;

    try {
      const res = await fetch(`/api/admin/navigation/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived: !item.isArchived }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || `Failed to ${actionName} item.`);
      }
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error modifying archive state.");
    }
  };

  const handleDelete = async (item: NavItemRecord) => {
    if (!confirm(`Hard delete "${item.label}"? This action cannot be undone.`)) return;

    try {
      const res = await fetch(`/api/admin/navigation/${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete item.");

      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error deleting item.");
    }
  };

  const moveOrder = async (list: NavItemRecord[], index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return;

    const currentItem = list[index];
    const targetItem = list[targetIndex];

    const newCurrentOrder = targetItem.sortOrder;
    const newTargetOrder = currentItem.sortOrder;

    try {
      const res = await fetch("/api/admin/navigation/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            { id: currentItem.id, sortOrder: newCurrentOrder },
            { id: targetItem.id, sortOrder: newTargetOrder },
          ],
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to reorder items.");
      }

      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Error reordering items.");
    }
  };

  return (
    <div className="yas-admin-navigation-manager">
      {/* 1. TOP CONTROLS & ADD BUTTON */}
      <div className="admin-manager-bar">
        <button
          type="button"
          className="admin-btn admin-btn-primary"
          onClick={() => openCreateModal()}
        >
          <Plus className="btn-icon" /> ADD MENU ITEM
        </button>
      </div>

      {success && <div className="admin-alert success">{success}</div>}
      {error && <div className="admin-alert error">{error}</div>}

      {/* 2. READABLE ADMIN PREVIEW CARD */}
      <section className="admin-nav-preview-card">
        <div className="preview-card-header">
          <h3>
            <Eye className="section-icon" /> PREVIEW ACTIVE HEADER NAVIGATION
          </h3>
          <p className="preview-sub">
            Structured preview of active navigation items rendered on the public storefront.
          </p>
        </div>

        <div className="preview-nav-bar">
          {items
            .filter((i) => i.isActive && !i.isArchived)
            .map((item) => (
              <div key={item.id} className="preview-root-block">
                <div className="preview-root-header">
                  <span className="preview-label">
                    {item.label}
                    {item.type !== "LINK" && <ChevronDown className="preview-chevron" />}
                  </span>
                  <span className="preview-type-tag">{item.type}</span>
                </div>

                {item.children && item.children.length > 0 && (
                  <div className="preview-dropdown-panel">
                    {item.children
                      .filter((c) => c.isActive && !c.isArchived)
                      .map((child) => (
                        <div key={child.id} className="preview-section-group">
                          <strong className="preview-group-heading">{child.label}</strong>
                          {child.children && child.children.length > 0 && (
                            <ul className="preview-links-list">
                              {child.children
                                .filter((gc) => gc.isActive && !gc.isArchived)
                                .map((gc) => (
                                  <li key={gc.id} className="preview-link-item">
                                    {gc.label}
                                  </li>
                                ))}
                            </ul>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            ))}
        </div>
      </section>

      {/* 3. NAVIGATION HIERARCHY TABLE */}
      {flatRows.length > 0 ? (
        <div className="admin-nav-table-container">
          {/* SHARED GRID HEADER */}
          <div className="admin-nav-grid-header">
            <div>MENU ITEM</div>
            <div>TYPE</div>
            <div>URL / LINK</div>
            <div>GROUP / PARENT</div>
            <div>PLACEMENT</div>
            <div>STATUS</div>
            <div>ACTIONS</div>
          </div>

          {/* SHARED GRID BODY ROWS */}
          <div className="admin-nav-grid-body">
            {flatRows.map(({ item, depth, siblings, indexInSiblings, parentLabel }) => {
              const indentPx = depth * 20;

              return (
                <div
                  key={item.id}
                  className={`admin-nav-grid-row ${item.isArchived ? "archived" : ""} ${
                    !item.isActive ? "inactive" : ""
                  } depth-${depth}`}
                >
                  {/* 1. MENU ITEM */}
                  <div className="col-menu-item">
                    <div
                      style={{ paddingLeft: `${indentPx}px` }}
                      className="menu-item-inner"
                    >
                      {depth > 0 && <CornerDownRight className="tree-icon" aria-hidden="true" />}
                      <strong className={`nav-item-label depth-${depth}`}>{item.label}</strong>
                    </div>
                  </div>

                  {/* 2. TYPE */}
                  <div className="col-type">
                    <span className={`nav-type-badge ${item.type.toLowerCase()}`}>
                      {item.type}
                    </span>
                  </div>

                  {/* 3. URL / LINK */}
                  <div className="col-url">
                    {item.href ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="nav-href-pill"
                        title={item.href}
                      >
                        <span className="href-text">{item.href}</span>
                        {item.openInNewTab && <ExternalLink className="ext-icon" aria-hidden="true" />}
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </div>

                  {/* 4. GROUP / PARENT */}
                  <div className="col-group">
                    <span className="group-label-text">{parentLabel || "—"}</span>
                  </div>

                  {/* 5. PLACEMENT */}
                  <div className="col-placement">
                    <span className="placement-badge">{item.placement}</span>
                  </div>

                  {/* 6. STATUS */}
                  <div className="col-status">
                    {item.isArchived ? (
                      <span className="badge archived">ARCHIVED</span>
                    ) : item.isActive ? (
                      <span className="badge active">ACTIVE</span>
                    ) : (
                      <span className="badge inactive">INACTIVE</span>
                    )}
                  </div>

                  {/* 7. ACTIONS */}
                  <div className="col-actions">
                    <div className="admin-actions-cell">
                      {/* Reorder Up/Down */}
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => moveOrder(siblings, indexInSiblings, "up")}
                        disabled={indexInSiblings === 0}
                        title="Move Up"
                        aria-label="Move Up"
                      >
                        <ArrowUp className="icon" />
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => moveOrder(siblings, indexInSiblings, "down")}
                        disabled={indexInSiblings === siblings.length - 1}
                        title="Move Down"
                        aria-label="Move Down"
                      >
                        <ArrowDown className="icon" />
                      </button>

                      {/* Add Submenu */}
                      {depth < 2 && (
                        <button
                          type="button"
                          className="icon-action-btn"
                          onClick={() => openCreateModal(item)}
                          title="Add Submenu"
                          aria-label="Add Submenu"
                        >
                          <Plus className="icon" />
                        </button>
                      )}

                      {/* Edit */}
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => openEditModal(item)}
                        title="Edit Menu"
                        aria-label="Edit Menu"
                      >
                        <Edit2 className="icon" />
                      </button>

                      {/* Toggle Status */}
                      <button
                        type="button"
                        className={`icon-action-btn ${item.isActive ? "active" : ""}`}
                        onClick={() => toggleStatus(item)}
                        title={item.isActive ? "Deactivate" : "Activate"}
                        aria-label={item.isActive ? "Deactivate" : "Activate"}
                      >
                        {item.isActive ? (
                          <CheckCircle className="icon green" />
                        ) : (
                          <XCircle className="icon grey" />
                        )}
                      </button>

                      {/* Archive / Restore */}
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => toggleArchive(item)}
                        title={item.isArchived ? "Restore" : "Archive"}
                        aria-label={item.isArchived ? "Restore" : "Archive"}
                      >
                        <Archive className="icon" />
                      </button>

                      {/* Delete */}
                      <button
                        type="button"
                        className="icon-action-btn danger"
                        onClick={() => handleDelete(item)}
                        title="Hard Delete"
                        aria-label="Hard Delete"
                      >
                        <Trash2 className="icon" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="empty-table">
          <h4>No navigation items found</h4>
          <p>Create navigation items or trigger initial seed to populate storefront menus.</p>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            onClick={() => openCreateModal()}
          >
            CREATE NAVIGATION
          </button>
        </div>
      )}

      {/* 4. ADD / EDIT MODAL */}
      {modalOpen && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal-card">
            <h2>{editingItem ? "Edit Navigation Item" : "Add Navigation Item"}</h2>
            <form onSubmit={handleSubmit} className="admin-modal-form">
              <div className="form-group">
                <label htmlFor="nav-label">MENU LABEL *</label>
                <input
                  id="nav-label"
                  type="text"
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Clothing, Men, Tamil"
                />
              </div>

              <div className="form-group">
                <label htmlFor="nav-href">LINK / URL</label>
                <input
                  id="nav-href"
                  type="text"
                  value={href}
                  onChange={(e) => setHref(e.target.value)}
                  placeholder="e.g. /men or /search?q=caps+hats"
                />
                <small className="form-help">
                  Relative path (e.g. /shop) or valid http/https URL. Leave empty for dropdown headings.
                </small>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="nav-type">MENU TYPE</label>
                  <select
                    id="nav-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as NavigationItemType)}
                  >
                    <option value="LINK">Link</option>
                    <option value="DROPDOWN">Dropdown</option>
                    <option value="MEGA_MENU">Mega Menu</option>
                    <option value="GROUP_HEADING">Group Heading</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="nav-parent">PARENT MENU</label>
                  <select
                    id="nav-parent"
                    value={parentId}
                    onChange={(e) => setParentId(e.target.value)}
                  >
                    <option value="">None (Top Level Menu)</option>
                    {flatItems.map((parent) => (
                      <option key={parent.id} value={parent.id}>
                        {"— ".repeat(parent.depth)} {parent.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="nav-placement">PLACEMENT</label>
                  <select
                    id="nav-placement"
                    value={placement}
                    onChange={(e) => setPlacement(e.target.value as NavigationPlacement)}
                  >
                    <option value="HEADER">Header</option>
                    <option value="FOOTER">Footer</option>
                    <option value="BOTH">Both</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="nav-sort">DISPLAY ORDER</label>
                  <input
                    id="nav-sort"
                    type="number"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(Number(e.target.value))}
                  />
                </div>
              </div>

              {type === "GROUP_HEADING" && (
                <div className="form-group">
                  <label htmlFor="nav-group">GROUP LABEL (MEGA MENU)</label>
                  <input
                    id="nav-group"
                    type="text"
                    value={groupLabel}
                    onChange={(e) => setGroupLabel(e.target.value)}
                    placeholder="e.g. Men, Women, Unisex"
                  />
                </div>
              )}

              <div className="form-checkbox-row">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  <span>Active (Visible on Storefront)</span>
                </label>

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={openInNewTab}
                    onChange={(e) => setOpenInNewTab(e.target.checked)}
                  />
                  <span>Open in New Tab</span>
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={loading}
                >
                  {loading ? "Saving..." : editingItem ? "Update Item" : "Create Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
