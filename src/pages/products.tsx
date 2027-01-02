import CategoryCard from "@/components/shop/CategoryCard";
import categories, { ProductCategory } from "@/data/catalog";
import { useProducts } from "@/hooks/useProducts";
import Head from "next/head";
import Link from "next/link";
import { useMemo } from "react";

function formatCategoryLabel(id: string): string {
  return id
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function ProductsPage() {
  const { products, loading } = useProducts();

  const { categoryList, counts } = useMemo(() => {
    const countMap: Record<string, number> = {};
    for (const p of products) {
      const key = p.categoryId?.trim();
      if (!key) continue;
      countMap[key] = (countMap[key] ?? 0) + 1;
    }

    const byId = new Map<string, ProductCategory>();
    for (const c of categories) {
      byId.set(c.id, c);
    }

    // Include any extra category present on products so nothing is hidden
    for (const p of products) {
      const key = p.categoryId?.trim();
      if (!key || byId.has(key)) continue;
      byId.set(key, {
        id: key,
        label: formatCategoryLabel(key),
        coverImage: p.imageUrl || "/images/giftbackground.jpg",
      });
    }

    return {
      categoryList: Array.from(byId.values()),
      counts: countMap,
    };
  }, [products]);

  return (
    <>
      <Head>
        <title>Shop by Category | Gift Article</title>
        <meta
          name="description"
          content="Browse all handcrafted gift categories and pick the perfect customized gift for any occasion."
        />
      </Head>

      <div className="sf-container">
        <nav className="sf-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <span aria-current="page">Products</span>
        </nav>

        <div className="sf-page-header">
          <h1 className="beautiful-title">Shop by Category</h1>
          <p>Choose a category to explore all handcrafted gifts in that collection.</p>
        </div>

        <div className="category-grid sf-cat-grid">
          {categoryList.map((cat, index) => (
            <CategoryCard
              key={cat.id}
              category={cat}
              index={index}
              productCount={loading ? undefined : (counts[cat.id] ?? 0)}
            />
          ))}
        </div>
      </div>
    </>
  );
}
