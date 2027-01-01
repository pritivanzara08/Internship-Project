import categories from "@/data/catalog";
import { normalizeCustomizationOptions } from "@/lib/customization";
import { AdminProduct } from "@/types/admin";
import type { CustomizationOptionType } from "@/types/customization";
import React, { useRef, useState } from "react";

const categoryOptions = Array.from(new Map(categories.map((c) => [c.id, c])).values());

interface OptionDraft {
  key: string;
  id: string;
  idEdited: boolean;
  label: string;
  type: CustomizationOptionType;
  required: boolean;
  optionsText: string;
}

function slugifyOptionId(label: string): string {
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function parseChoices(text: string): string[] {
  return text
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

interface Props {
  initialData: AdminProduct | null;
  onSave: (data: AdminProduct) => void;
  onCancel: () => void;
}

export const ProductForm: React.FC<Props> = ({ initialData, onSave, onCancel }) => {
  const nextKey = useRef(0);
  const makeKey = () => `opt-${nextKey.current++}`;

  const [form, setForm] = useState<AdminProduct>(
    initialData ?? {
      id: "",
      name: "",
      description: "",
      price: 0,
      category: "",
      imageUrl: "",
      inStock: true,
      customizationOptions: [],
    },
  );

  const [customFields, setCustomFields] = useState<OptionDraft[]>(() =>
    normalizeCustomizationOptions(initialData?.customizationOptions).map((opt) => ({
      key: makeKey(),
      id: opt.id,
      idEdited: true,
      label: opt.label,
      type: opt.type,
      required: opt.required,
      optionsText: (opt.options ?? []).join(", "),
    })),
  );

  const [customError, setCustomError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);

  const set = (key: keyof AdminProduct, value: string | number | boolean) =>
    setForm((prev) => ({ ...prev, [key]: value }));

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

  const addCustomField = () => {
    setCustomError("");
    setCustomFields((prev) => [
      ...prev,
      {
        key: makeKey(),
        id: "",
        idEdited: false,
        label: "",
        type: "text",
        required: false,
        optionsText: "",
      },
    ]);
  };

  const updateCustomField = (index: number, patch: Partial<OptionDraft>) => {
    setCustomError("");
    setCustomFields((prev) =>
      prev.map((field, i) => {
        if (i !== index) return field;
        const next = { ...field, ...patch };
        if (patch.label !== undefined && !field.idEdited) {
          next.id = slugifyOptionId(patch.label);
        }
        return next;
      }),
    );
  };

  const removeCustomField = (index: number) => {
    setCustomError("");
    setCustomFields((prev) => prev.filter((_, i) => i !== index));
  };

  const moveCustomField = (index: number, direction: -1 | 1) => {
    setCustomFields((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError("");

    const seenIds = new Set<string>();
    const rawOptions: Array<{
      id: string;
      label: string;
      type: CustomizationOptionType;
      required: boolean;
      options?: string[];
    }> = [];

    for (let i = 0; i < customFields.length; i++) {
      const field = customFields[i];
      const label = field.label.trim();
      const id = (field.id.trim() || slugifyOptionId(label)).trim();
      const fieldNum = i + 1;

      if (!label) {
        setCustomError(`Customization field #${fieldNum} needs a label.`);
        return;
      }
      if (!id) {
        setCustomError(`Customization field "${label}" needs a valid ID.`);
        return;
      }
      if (seenIds.has(id)) {
        setCustomError(`Duplicate customization field ID "${id}". Each field ID must be unique.`);
        return;
      }
      seenIds.add(id);

      const choices = field.type === "select" ? parseChoices(field.optionsText) : undefined;
      if (field.type === "select" && (!choices || choices.length === 0)) {
        setCustomError(`Dropdown field "${label}" needs at least one option (comma-separated).`);
        return;
      }

      rawOptions.push({
        id,
        label,
        type: field.type,
        required: field.required,
        ...(choices ? { options: choices } : {}),
      });
    }

    const customizationOptions = normalizeCustomizationOptions(rawOptions);
    onSave({ ...form, customizationOptions });
  };

  return (
    <form className="admin-form admin-form--wide" onSubmit={handleSubmit}>
      <label className="admin-field">
        <span>Product Name</span>
        <input value={form.name} placeholder="Name" required onChange={(e) => set("name", e.target.value)} />
      </label>
      <label className="admin-field">
        <span>Description</span>
        <input value={form.description ?? ""} placeholder="Description" onChange={(e) => set("description", e.target.value)} />
      </label>
      <div className="admin-form-row">
        <label className="admin-field">
          <span>Price (₹)</span>
          <input type="number" min="1" step="0.01" value={form.price || ""} placeholder="Price (₹)" required onChange={(e) => set("price", Number(e.target.value))} />
        </label>
        <label className="admin-field">
          <span>Category</span>
          <select value={form.category ?? ""} required onChange={(e) => set("category", e.target.value)}>
            <option value="">Select category</option>
            {categoryOptions.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="admin-field">
        <span>Photo</span>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {uploading && <p>Uploading...</p>}
      {uploadError && <p className="admin-alert" role="alert">{uploadError}</p>}
      {form.imageUrl && <img src={form.imageUrl} alt="Preview" className="product-image" />}
      <label className="admin-checkbox">
        <input type="checkbox" checked={form.inStock} onChange={(e) => set("inStock", e.target.checked)} />
        <span>In stock</span>
      </label>

      <section className="cust-builder">
        <div className="cust-builder__head">
          <div>
            <h3>Customization Options (Optional)</h3>
            <p className="order-muted">
              Add fields customers fill out on the product page (e.g. engraved name, gift photo, color).
            </p>
          </div>
          <button type="button" className="btn-outline-sm" onClick={addCustomField}>
            + Add Field
          </button>
        </div>

        {customError && (
          <p className="admin-alert" role="alert">
            {customError}
          </p>
        )}

        {customFields.length === 0 ? (
          <p className="cust-builder__empty">
            No customization fields yet. Leave empty for standard products.
          </p>
        ) : (
          <div className="cust-builder__list">
            {customFields.map((field, index) => {
              const parsedChoices = field.type === "select" ? parseChoices(field.optionsText) : [];
              return (
                <div key={field.key} className="cust-builder__card">
                  <div className="cust-builder__card-head">
                    <strong>Field #{index + 1}</strong>
                    <div className="cust-builder__card-actions">
                      <button
                        type="button"
                        className="btn-icon-sm"
                        disabled={index === 0}
                        title="Move up"
                        aria-label={`Move field ${index + 1} up`}
                        onClick={() => moveCustomField(index, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="btn-icon-sm"
                        disabled={index === customFields.length - 1}
                        title="Move down"
                        aria-label={`Move field ${index + 1} down`}
                        onClick={() => moveCustomField(index, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="btn-delete-sm"
                        onClick={() => removeCustomField(index)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="cust-builder__grid">
                    <label className="admin-field">
                      <span>Label</span>
                      <input
                        value={field.label}
                        placeholder="e.g. Name to Engrave"
                        onChange={(e) => updateCustomField(index, { label: e.target.value })}
                      />
                    </label>
                    <label className="admin-field">
                      <span>Field ID</span>
                      <input
                        value={field.id}
                        placeholder="auto-generated from label"
                        onChange={(e) =>
                          updateCustomField(index, { id: e.target.value, idEdited: true })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>Type</span>
                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateCustomField(index, {
                            type: e.target.value as CustomizationOptionType,
                          })
                        }
                      >
                        <option value="text">Text (short)</option>
                        <option value="textarea">Textarea (long message)</option>
                        <option value="select">Select (dropdown)</option>
                        <option value="image">Image (photo upload)</option>
                      </select>
                    </label>
                  </div>

                  {field.type === "select" && (
                    <label className="admin-field">
                      <span>Options (comma-separated)</span>
                      <input
                        value={field.optionsText}
                        placeholder="e.g. Red, Gold, Navy Blue"
                        onChange={(e) =>
                          updateCustomField(index, { optionsText: e.target.value })
                        }
                      />
                      <small className="stat-hint">
                        {parsedChoices.length} {parsedChoices.length === 1 ? "choice" : "choices"}
                        {parsedChoices.length > 0 ? `: ${parsedChoices.join(" · ")}` : ""}
                      </small>
                    </label>
                  )}

                  <label className="admin-checkbox">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        updateCustomField(index, { required: e.target.checked })
                      }
                    />
                    <span>Required</span>
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="form-actions">
        <button type="submit" className="btn-save" disabled={uploading}>Save</button>
        <button type="button" className="btn-cancel" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};
