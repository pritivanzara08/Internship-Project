import ProductCard from "@/components/shop/ProductCard";
import categories from "@/data/catalog";
import { useProducts } from "@/hooks/useProducts";
import { addToCart } from "@/lib/cart";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";

const ITEMS_PER_PAGE = 8;

const budgets = [
  { id: "", label: "Any price", match: () => true },
  { id: "low", label: "Under ₹500", match: (price: number) => price < 500 },
  { id: "mid", label: "₹500 - ₹1000", match: (price: number) => price >= 500 && price <= 1000 },
  { id: "high", label: "Above ₹1000", match: (price: number) => price > 1000 },
];

function formatCategoryLabel(id: string): string {
  return id
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function CategoryPage() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : "";
  const { products, loading } = useProducts();

  const [budget, setBudget] = useState("");
  const [sort, setSort] = useState("new");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [id, budget, sort]);

  const categoryMeta = useMemo(
    () => categories.find((cat) => cat.id === id) ?? null,
    [id],
  );

  const label = categoryMeta?.label ?? (id ? formatCategoryLabel(id) : "Category");

  const filteredProducts = useMemo(() => {
    if (!id) return [];
    const inBudget = budgets.find((b) => b.id === budget)?.match ?? (() => true);
    const list = products.filter((p) => p.categoryId === id && inBudget(p.price ?? 0));
    if (sort === "low") list.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (sort === "high") list.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return list;
  }, [id, products, budget, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / ITEMS_PER_PAGE));
  const currentProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );

  return (
    <>
      <Head>
        <title>{label} | Gift Article</title>
        <meta
          name="description"
          content={`Explore handcrafted ${label} gifts from Gift Article with pan-India delivery.`}
        />
      </Head>

      <div className="sf-container">
        <nav className="sf-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/products">Categories</Link>
          <span>/</span>
          <span aria-current="page">{label}</span>
        </nav>

        <div className="sf-cat-banner">
          {categoryMeta?.coverImage && (
            <img
              src={categoryMeta.coverImage}
              alt={label}
              className="sf-cat-banner-img"
            />
          )}
          <div>
            <h1 className="beautiful-title sf-cat-banner-title">{label}</h1>
            <p className="sf-cat-banner-sub">
              {loading
                ? "Loading gifts…"
                : `${filteredProducts.length} ${filteredProducts.length === 1 ? "gift" : "gifts"} found`}
            </p>
          </div>
        </div>

        <div className="chips">
          <Link href="/products" className="chip">
            ← All Categories
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.id}`}
              className="chip"
              aria-current={cat.id === id ? "page" : undefined}
            >
              {cat.label}
            </Link>
          ))}
        </div>

        <div className="chips">
          {budgets.map((b) => (
            <button
              key={b.id}
              type="button"
              className="chip"
              aria-pressed={budget === b.id}
              onClick={() => setBudget(b.id)}
            >
              {b.label}
            </button>
          ))}
          <select
            className="chip"
            aria-label="Sort products"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>

        {loading || !router.isReady ? (
          <div className="sf-state-card">Loading {label}…</div>
        ) : currentProducts.length === 0 ? (
          <div className="sf-state-card">
            <h2>No gifts found</h2>
            <p>
              {budget
                ? "No products in this category match the selected price range."
                : "Products will appear here as soon as they are added to this category."}
            </p>
            <div className="sf-confirm-actions">
              {budget && (
                <button
                  type="button"
                  className="sf-btn sf-btn--outline"
                  onClick={() => setBudget("")}
                >
                  Clear price filter
                </button>
              )}
              <Link href="/products" className="sf-btn sf-btn--primary">
                Browse all categories
              </Link>
            </div>
          </div>
        ) : (
          <div className="product-grid">
            {currentProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </>
  );
}
