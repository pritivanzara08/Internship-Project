import categories from "@/data/catalog";
import { AdminProduct } from "@/types/admin";
import React from "react";

interface Props {
  products: AdminProduct[];
  onEdit: (p: AdminProduct) => void;
  onDelete: (id: string) => void;
  onToggleStock: (p: AdminProduct) => void;
}

export const ProductTable: React.FC<Props> = ({ products, onEdit, onDelete, onToggleStock }) => (
  <table className="admin-table">
    <thead>
      <tr>
        <th>Image</th>
        <th>Name</th>
        <th>Category</th>
        <th>Price</th>
        <th>Stock</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {products.map((p) => (
        <tr key={p.id}>
          <td>{p.imageUrl ? <img src={p.imageUrl} alt={p.name} className="product-image" /> : "—"}</td>
          <td>{p.name}</td>
          <td>{categories.find((c) => c.id === p.category)?.label ?? p.category ?? "—"}</td>
          <td>₹{p.price}</td>
          <td>
            <button className={p.inStock ? "stock-badge in" : "stock-badge"} onClick={() => onToggleStock(p)} title="Click to change">
              {p.inStock ? "In stock" : "Out of stock"}
            </button>
          </td>
          <td>
            <button className="btn-edit" onClick={() => onEdit(p)}>Edit</button>
            <button className="btn-delete" onClick={() => onDelete(p.id)}>Delete</button>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);
