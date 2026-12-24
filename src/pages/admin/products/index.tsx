import { ProductForm } from "@/components/admin/products/ProductForm";
import { ProductTable } from "@/components/admin/products/ProductTable";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { adminOnly } from "@/lib/adminPage";
import { AdminProduct } from "@/types/admin";
import React, { useCallback, useEffect, useState } from "react";

const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  // undefined: form closed, null: adding, product: editing
  const [editing, setEditing] = useState<AdminProduct | null | undefined>(undefined);
  const [error, setError] = useState("");

  const request = useCallback(async (url: string, method = "GET", body?: unknown) => {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message ?? data.error ?? "Request failed");
    return data;
  }, []);

  const load = useCallback(async () => {
    setProducts(await request("/api/admin/products"));
  }, [request]);

  useEffect(() => {
    load().catch((e: Error) => setError(e.message));
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
      await load();
      setEditing(undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const handleSave = ({ id, ...data }: AdminProduct) =>
    run(() =>
      id ? request(`/api/admin/products/${id}`, "PUT", data) : request("/api/admin/products", "POST", data),
    );

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this product?")) {
      run(() => request(`/api/admin/products/${id}`, "DELETE"));
    }
  };

  return (
    <AdminLayout title="Products">
      <div className="admin-header">
        <h2 className="beautiful-title">Products</h2>
        <button className="btn-add" onClick={() => setEditing(null)}>Add Product</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {editing !== undefined ? (
        <ProductForm
          key={editing?.id ?? "new"}
          initialData={editing}
          onSave={handleSave}
          onCancel={() => setEditing(undefined)}
        />
      ) : (
        <ProductTable products={products} onEdit={setEditing} onDelete={handleDelete}
          onToggleStock={(p) => run(() => request(`/api/admin/products/${p.id}`, "PUT", { inStock: !p.inStock }))}
        />
      )}
    </AdminLayout>
  );
};

export default ProductsPage;

export const getServerSideProps = adminOnly;
