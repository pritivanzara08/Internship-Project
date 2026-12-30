import { addToCart } from "@/lib/cart";
import { formatINR } from "@/lib/pricing";
import { useProducts } from "@/hooks/useProducts";
import { Product } from "@/types/admin";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FaShoppingCart } from "react-icons/fa";

type ProductListProps = {
  category?: string;
  searchQuery?: string;
  title?: string;
  limit?: number;
};

export default function ProductList({
  category,
  searchQuery,
  title = "Featured Products",
  limit,
}: ProductListProps) {
  const [randomProducts, setRandomProducts] = useState<Product[]>([]);
  const { products } = useProducts();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let filtered = [...products];

    if (category) {
      filtered = filtered.filter((p) => p.categoryId === category);
    }

    if (searchQuery) {
      filtered = filtered.filter((p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    if (!category && !searchQuery) {
      filtered = [...products].sort(() => 0.5 - Math.random());
      if (limit) {
        filtered = filtered.slice(0, limit);
      }
    }
    setRandomProducts(filtered);
  }, [products, category, searchQuery, limit]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const { clientWidth, scrollLeft } = scrollRef.current;
      const scrollAmount = direction === "left" ? -clientWidth : clientWidth;
      scrollRef.current.scrollTo({
        left: scrollLeft + scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <div className="product-list">
      <h1 className="beautiful-title">{title}</h1>

      <button
        type="button"
        className="scroll-btn scroll-left"
        aria-label="Scroll products left"
        onClick={() => scroll("left")}
      >
        &lt;
      </button>
      <button
        type="button"
        className="scroll-btn scroll-right"
        aria-label="Scroll products right"
        onClick={() => scroll("right")}
      >
        &gt;
      </button>

      <div className="product-scroll-container" ref={scrollRef}>
        {randomProducts.length === 0 ? (
          <p>No products found.</p>
        ) : (
          randomProducts.map((p) => {
            const isCustomizable = (p.customizationOptions?.length ?? 0) > 0;
            const isOutOfStock = p.inStock === false;
            return (
              <div className="product-card sf-product-card" key={p.id}>
                <Link href={`/product/${p.id}`} className="product-card-link">
                  <div className="sf-product-img-wrap">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt={p.name} />
                    ) : (
                      <div className="sf-product-img-fallback">Gift Article</div>
                    )}
                    {isCustomizable && <span className="sf-custom-badge">Customizable</span>}
                  </div>
                  <div className="product-card-title">{p.name}</div>
                </Link>
                <div className="product-card-price">{formatINR(p.price ?? 0)}</div>
                <div className="product-actions">
                  {isOutOfStock ? (
                    <button type="button" className="add-to-cart-btn" disabled>
                      Out of stock
                    </button>
                  ) : isCustomizable ? (
                    <Link href={`/product/${p.id}`} className="sf-btn sf-btn--primary sf-btn--sm sf-btn--full">
                      Customize
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="add-to-cart-btn"
                      onClick={() => addToCart(p)}
                    >
                      <FaShoppingCart /> Add
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
