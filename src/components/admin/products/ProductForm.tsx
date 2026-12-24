import categories from "@/data/catalog";
import { AdminProduct } from "@/types/admin";
import React, { useState } from "react";

const options = Array.from(new Map(categories.map((c) => [c.id, c])).values());

interface Props {
  initialData: AdminProduct | null;
  onSave: (data: AdminProduct) => void;
  onCancel: () => void;
}

export const ProductForm: React.FC<Props> = ({ initialData, onSave, onCancel }) => {
  const [form, setForm] = useState<AdminProduct>(
    initialData ?? { id: "", name: "", description: "", price: 0, category: "", imageUrl: "", inStock: true },
  );

  const set = (key: keyof AdminProduct, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const upload = (file: File) => {
    setUploadError("");
    if (file.size > 2 * 1024 * 1024) return setUploadError("Image must be 2 MB or smaller");
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: reader.result }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message);
        set("imageUrl", json.url);
      } catch (e) {
        setUploadError((e as Error).message);
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <form
      className="admin-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(form);
      }}
    >
      <input value={form.name} placeholder="Name" required onChange={(e) => set("name", e.target.value)} />
      <input value={form.description ?? ""} placeholder="Description" onChange={(e) => set("description", e.target.value)} />
      <input type="number" min="1" step="0.01" value={form.price || ""} placeholder="Price (₹)" required onChange={(e) => set("price", Number(e.target.value))} />
      <select value={form.category ?? ""} required onChange={(e) => set("category", e.target.value)}>
        <option value="">Select category</option>
        {options.map((c) => (
          <option key={c.id} value={c.id}>{c.label}</option>
        ))}
        <option value="art">Resin Art</option>
      </select>
      <label>
        Photo
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {uploading && <p>Uploading...</p>}
      {uploadError && <p role="alert">{uploadError}</p>}
      {form.imageUrl && <img src={form.imageUrl} alt="Preview" className="product-image" />}
      <label>
        <input type="checkbox" checked={form.inStock} onChange={(e) => set("inStock", e.target.checked)} /> In stock
      </label>
      <div className="form-actions">
        <button type="submit" className="btn-save" disabled={uploading}>Save</button>
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};
