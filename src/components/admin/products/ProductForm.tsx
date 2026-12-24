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
      <input value={form.imageUrl ?? ""} placeholder="Image path, e.g. /images/products/mug.jpeg" onChange={(e) => set("imageUrl", e.target.value)} />
      <label>
        <input type="checkbox" checked={form.inStock} onChange={(e) => set("inStock", e.target.checked)} /> In stock
      </label>
      <div className="form-actions">
        <button type="submit" className="btn-save">Save</button>
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};
