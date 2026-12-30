import { normalizeCustomizationOptions } from "@/lib/customization";
import { AdminProduct, Product } from "@/types/admin";
import { useEffect, useState } from "react";

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public-api/products")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Request failed"))))
      .then((rows: AdminProduct[]) =>
        setProducts(
          rows.map((p) => ({
            id: p.id,
            name: p.name,
            title: p.name,
            description: p.description ?? "",
            price: p.price,
            imageUrl: p.imageUrl ?? "",
            categoryId: p.category ?? "",
            inStock: p.inStock,
            customizationOptions: normalizeCustomizationOptions(p.customizationOptions),
          })),
        ),
      )
      .catch((error) => console.error("Could not load products:", error))
      .finally(() => setLoading(false));
  }, []);

  return { products, loading };
}
