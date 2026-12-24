// src/pages/product/[id].tsx
import { useRouter } from "next/router";
import { useState, useEffect } from "react";
import { useProducts } from "@/hooks/useProducts";
import { addToCart } from "@/lib/cart";
import categories from "@/data/catalog";
import { Product } from "@/types/admin";

export default function ProductDetailsPage() {
  const router = useRouter();
  const { id } = router.query;
  const { products, loading } = useProducts();

  const [product, setProduct] = useState<Product | null>(null);
  const [categoryLabel, setCategoryLabel] = useState("");

  useEffect(() => {
    if (!id) return;

    const foundProduct = products.find((p) => p.id === id);
    if (foundProduct) {
      setProduct(foundProduct);

      const category = categories.find((c) => c.id === foundProduct.categoryId);
      if (category) {
        setCategoryLabel(category.label);
      }
    }
  }, [id, products]);

  if (!product) {
    return <p className="loading">{loading ? "Loading product..." : "Product not found."}</p>;
  }

  return (
    <div className="product-details-page">
      <div className="product-details-container">
        <div className="product-image">
          <img src={product.imageUrl} alt={product.name} />
        </div>

        <div className="product-info">
          <h1>{product.name}</h1>
          <h2>{product.title}</h2>
          <p className="category-tag">Category: {categoryLabel}</p>
          <p className="product-description">{product.description}</p>

          <div className="product-actions">
            <button className="btn-primary" onClick={() => addToCart(product)} disabled={product.inStock === false}>
              {product.inStock === false ? "Out of stock" : "🛒 Add to Cart"}
            </button>
            <button className="btn-secondary" onClick={() => router.push("/")}>
              ← Back to Shop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
