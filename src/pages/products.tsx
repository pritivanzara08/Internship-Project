import ProductCard from "@/components/shop/ProductCard";
import categories from "@/data/catalog";
import { useProducts } from "@/hooks/useProducts";
import { addToCart } from "@/lib/cart";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

const PER_PAGE = 8;
// Each category once, even if the test data repeats it
const categoryList = Array.from(new Map(categories.map((c) => [c.id, c])).values());
const budgets = [
  { id: "", label: "Any price", match: () => true },
  { id: "low", label: "Under ₹500", match: (price: number) => price < 500 },
  { id: "mid", label: "₹500 - ₹1000", match: (price: number) => price >= 500 && price <= 1000 },
  { id: "high", label: "Above ₹1000", match: (price: number) => price > 1000 },
];

export default function ProductsPage() {
  const router = useRouter();
  const { products, loading } = useProducts();
  const [budget, setBudget] = useState("");
  const [sort, setSort] = useState("new");
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [budget, sort]);

  const inBudget = budgets.find((b) => b.id === budget)!.match;
  const filtered = products.filter((p) => inBudget(p.price ?? 0));
  if (sort === "low") filtered.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
  if (sort === "high") filtered.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const shown = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="products-page">
      <h1 className="beautiful-title">All Products</h1>

      <div className="chips">
        {[{ id: "", label: "All" }, ...categoryList].map((c) => (
          <button key={c.id} className="chip" aria-pressed={c.id === ""} onClick={() => c.id && router.push(`/categories/${c.id}`)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="chips">
        {budgets.map((b) => (
          <button key={b.id} className="chip" aria-pressed={budget === b.id} onClick={() => setBudget(b.id)}>
            {b.label}
          </button>
        ))}
        <select className="chip" aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>

      {loading ? (
        <p className="cart-empty">Loading...</p>
      ) : shown.length === 0 ? (
        <p className="cart-empty">No gifts match these filters.</p>
      ) : (
        <div className="product-grid">
          {shown.map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
