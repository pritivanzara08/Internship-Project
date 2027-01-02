import { AdminLayout } from "@/components/layout/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import { adminOnly } from "@/lib/adminPage";
import type { CategoryDTO } from "@/lib/categories";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useState } from "react";

interface CategoryFormState {
    isNew: boolean;
    id: string;
    idEdited: boolean;
    label: string;
    coverImage: string;
    sortOrder: number;
    isActive: boolean;
}

function slugifyId(value: string): string {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "")
        .slice(0, 64);
}

export default function AdminCategoriesPage() {
    const { user, loading: authLoading } = useAuth();
    const router = useRouter();

    const [categories, setCategories] = useState<CategoryDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState<CategoryFormState | null>(null);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const load = useCallback(async () => {
        const res = await fetch("/api/admin/categories");
        const json = await res.json().catch(() => ({}));
        if (res.status === 401 || res.status === 403) {
            router.replace("/login");
            return;
        }
        if (!res.ok) {
            setError(json.message ?? "Could not load categories.");
            return;
        }
        setCategories(Array.isArray(json) ? json : []);
    }, [router]);

    useEffect(() => {
        if (authLoading) return;
        if (!user) {
            router.replace("/login");
            return;
        }
        if (user.role !== "admin") {
            router.replace("/");
            return;
        }

        load()
            .catch(() => setError("Could not load categories. Please check your server connection."))
            .finally(() => setLoading(false));
    }, [authLoading, load, router, user]);

    const startAdd = () => {
        setError("");
        setSuccess("");
        setUploadError("");
        setEditing({
            isNew: true,
            id: "",
            idEdited: false,
            label: "",
            coverImage: "",
            sortOrder: categories.length,
            isActive: true,
        });
    };

    const startEdit = (cat: CategoryDTO) => {
        setError("");
        setSuccess("");
        setUploadError("");
        setEditing({
            isNew: false,
            id: cat.id,
            idEdited: true,
            label: cat.label,
            coverImage: cat.coverImage,
            sortOrder: cat.sortOrder,
            isActive: cat.isActive,
        });
    };

    const uploadCover = (file: File) => {
        setUploadError("");
        if (file.size > 2 * 1024 * 1024) {
            setUploadError("Image must be 2 MB or smaller.");
            return;
        }
        setUploading(true);
        const reader = new FileReader();
        reader.onload = async () => {
            try {
                const res = await fetch("/api/admin/upload", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ data: reader.result }),
                });
                const json = await res.json().catch(() => ({}));
                if (!res.ok) {
                    setUploadError(json.message ?? "Upload failed.");
                    return;
                }
                setEditing((prev) => (prev ? { ...prev, coverImage: json.url } : prev));
            } catch {
                setUploadError("Could not upload cover image.");
            } finally {
                setUploading(false);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const url = editing.isNew
                ? "/api/admin/categories"
                : `/api/admin/categories/${encodeURIComponent(editing.id)}`;
            const method = editing.isNew ? "POST" : "PUT";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...(editing.isNew ? { id: editing.id } : {}),
                    label: editing.label,
                    coverImage: editing.coverImage,
                    sortOrder: editing.sortOrder,
                    isActive: editing.isActive,
                }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(json.message ?? "Could not save category.");
                return;
            }

            await load();
            setEditing(null);
            setSuccess(editing.isNew ? "Category added." : "Category updated.");
        } catch {
            setError("Could not save category.");
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (cat: CategoryDTO) => {
        setError("");
        setSuccess("");
        try {
            const res = await fetch(`/api/admin/categories/${encodeURIComponent(cat.id)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isActive: !cat.isActive }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(json.message ?? "Could not update category visibility.");
                return;
            }
            await load();
        } catch {
            setError("Could not update category visibility.");
        }
    };

    const handleDelete = async (cat: CategoryDTO) => {
        if (!confirm(`Delete category "${cat.label}"?`)) return;
        setError("");
        setSuccess("");
        try {
            const res = await fetch(`/api/admin/categories/${encodeURIComponent(cat.id)}`, {
                method: "DELETE",
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) {
                setError(json.message ?? "Could not delete category.");
                return;
            }
            await load();
            setSuccess("Category deleted.");
        } catch {
            setError("Could not delete category.");
        }
    };

    if (authLoading || loading) {
        return (
            <AdminLayout title="Categories">
                <p>Loading categories...</p>
            </AdminLayout>
        );
    }

    if (!user || user.role !== "admin") return null;

    return (
        <AdminLayout title="Categories" userRole={user.role}>
            <div className="admin-page-head">
                <div>
                    <h2 className="admin-page-title">Categories</h2>
                    <p className="admin-page-subtitle">
                        Active categories appear on the storefront home page, product filters, and search.
                    </p>
                </div>
                {!editing && (
                    <button type="button" className="btn-add" onClick={startAdd}>
                        + Add Category
                    </button>
                )}
            </div>

            {error && (
                <p className="admin-alert" role="alert">
                    {error}
                </p>
            )}
            {success && (
                <p className="admin-success" role="status">
                    {success}
                </p>
            )}

            {editing ? (
                <form className="settings-card" onSubmit={handleSave} style={{ marginTop: 18 }}>
                    <div className="settings-card__head">
                        <h3>{editing.isNew ? "New Category" : `Edit Category: ${editing.label}`}</h3>
                        <p>Upload a cover photo or paste an image URL like /images/categories/photoframe.jpeg.</p>
                    </div>

                    <div className="admin-form-row">
                        <label className="admin-field">
                            <span>Category Name *</span>
                            <input
                                required
                                value={editing.label}
                                placeholder="e.g. Engraved Lamps"
                                onChange={(e) => {
                                    const label = e.target.value;
                                    setEditing((prev) =>
                                        prev
                                            ? {
                                                ...prev,
                                                label,
                                                id: prev.isNew && !prev.idEdited ? slugifyId(label) : prev.id,
                                            }
                                            : prev,
                                    );
                                }}
                            />
                        </label>

                        <label className="admin-field">
                            <span>Slug ID {editing.isNew ? "*" : "(locked)"}</span>
                            <input
                                required
                                disabled={!editing.isNew}
                                value={editing.id}
                                placeholder="e.g. engravedlamps"
                                onChange={(e) =>
                                    setEditing((prev) =>
                                        prev ? { ...prev, id: e.target.value.toLowerCase(), idEdited: true } : prev,
                                    )
                                }
                            />
                        </label>

                        <label className="admin-field">
                            <span>Display Order</span>
                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={editing.sortOrder}
                                onChange={(e) =>
                                    setEditing((prev) =>
                                        prev ? { ...prev, sortOrder: Number(e.target.value) || 0 } : prev,
                                    )
                                }
                            />
                        </label>
                    </div>

                    <div className="admin-form-row" style={{ marginTop: 12 }}>
                        <label className="admin-field">
                            <span>Cover Image URL *</span>
                            <input
                                required
                                value={editing.coverImage}
                                placeholder="/images/categories/photoframe.jpeg or https://..."
                                onChange={(e) =>
                                    setEditing((prev) => (prev ? { ...prev, coverImage: e.target.value } : prev))
                                }
                            />
                        </label>

                        <label className="admin-field">
                            <span>Or Upload Cover Photo</span>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])}
                            />
                            {uploading && <small className="stat-hint">Uploading image...</small>}
                            {uploadError && (
                                <small className="admin-alert" role="alert">
                                    {uploadError}
                                </small>
                            )}
                        </label>
                    </div>

                    {editing.coverImage && (
                        <div className="qr-preview-row" style={{ marginTop: 12 }}>
                            <img src={editing.coverImage} alt="Category cover preview" className="product-image" />
                            <span className="order-muted" style={{ fontSize: "0.85rem" }}>
                                Cover preview
                            </span>
                        </div>
                    )}

                    <label className="settings-toggle" style={{ marginTop: 14 }}>
                        <input
                            type="checkbox"
                            checked={editing.isActive}
                            onChange={(e) =>
                                setEditing((prev) => (prev ? { ...prev, isActive: e.target.checked } : prev))
                            }
                        />
                        <span className="settings-toggle__track" aria-hidden="true" />
                        <span className="settings-toggle__copy">
                            <strong>Visible on storefront</strong>
                            <small>Hide a category temporarily without deleting it.</small>
                        </span>
                    </label>

                    <div className="form-actions" style={{ marginTop: 16, display: "flex", gap: 10, justifyContent: "flex-end" }}>
                        <button
                            type="button"
                            className="btn-outline-sm"
                            onClick={() => setEditing(null)}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn-add" disabled={saving || uploading}>
                            {saving ? "Saving..." : editing.isNew ? "Create Category" : "Save Changes"}
                        </button>
                    </div>
                </form>
            ) : (
                <div className="admin-table-wrap">
                    <table className="admin-table admin-inquiries-table">
                        <thead>
                            <tr>
                                <th>Cover</th>
                                <th>Name</th>
                                <th>Slug ID</th>
                                <th>Products</th>
                                <th>Order</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.length === 0 ? (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: "center", color: "#6b7280", padding: 24 }}>
                                        No categories yet. Click &ldquo;+ Add Category&rdquo; to create one.
                                    </td>
                                </tr>
                            ) : (
                                categories.map((cat) => (
                                    <tr key={cat.id}>
                                        <td>
                                            <img src={cat.coverImage} alt={cat.label} className="product-image" />
                                        </td>
                                        <td style={{ fontWeight: 600 }}>{cat.label}</td>
                                        <td>
                                            <code>{cat.id}</code>
                                        </td>
                                        <td>{cat.productCount ?? 0}</td>
                                        <td>{cat.sortOrder}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className={cat.isActive ? "stock-badge in" : "stock-badge"}
                                                onClick={() => handleToggleActive(cat)}
                                                title="Click to toggle storefront visibility"
                                            >
                                                {cat.isActive ? "Active" : "Hidden"}
                                            </button>
                                        </td>
                                        <td>
                                            <div className="order-actions">
                                                <button type="button" className="btn-edit" onClick={() => startEdit(cat)}>
                                                    Edit
                                                </button>
                                                <button type="button" className="btn-delete" onClick={() => handleDelete(cat)}>
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </AdminLayout>
    );
}

export const getServerSideProps = adminOnly;
