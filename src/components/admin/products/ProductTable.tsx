import { useCategories } from "@/hooks/useCategories";
import { normalizeCustomizationOptions } from "@/lib/customization";
import { formatINR } from "@/lib/pricing";
import { AdminProduct } from "@/types/admin";
import React from "react";

interface Props {
  products: AdminProduct[];
  onEdit: (p: AdminProduct) => void;
  onDelete: (id: string) => void;
  onToggleStock: (p: AdminProduct) => void;
}

export const ProductTable: React.FC<Props> = ({ products, onEdit, onDelete, onToggleStock }) => {
  const { categories } = useCategories();
  return (
  <table className="admin-table">
    <thead>
      <tr>
        <th>Image</th>
        <th>Name</th>
        <th>Category</th>
        <th>Price</th>
        <th>Customization</th>
        <th>Stock</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {products.map((p) => {
        const optionCount = normalizeCustomizationOptions(p.customizationOptions).length;
        return (
          <tr key={p.id}>
            <td>{p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="product-image" /> : "—"}</td>
            <td>{p.name}</td>
            <td>{categories.find((c) => c.id === p.category)?.label ?? p.category ?? "—"}</td>
            <td>{formatINR(p.price)}</td>
            <td>
              {optionCount > 0 ? (
                <span className="admin-badge admin-badge--custom">
                  {optionCount} {optionCount === 1 ? "field" : "fields"}
                </span>
              ) : (
                "—"
              )}
            </td>
            <td>
              <button className={p.inStock ? "stock-badge in" : "stock-badge"} onClick={() => onToggleStock(p)} title="Click to change">
                {p.inStock ? "In stock" : "Out of stock"}
              </button>
            </td>
            <td>
              <div className="order-actions">
                <button className="btn-edit" onClick={() => onEdit(p)}>Edit</button>
                <button className="btn-delete" onClick={() => onDelete(p.id)}>Delete</button>
              </div>
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
  );
};
