import CategoryCard from "@/components/shop/CategoryCard";
import { useCategories } from "@/hooks/useCategories";
import Head from "next/head";
import Link from "next/link";

export default function CategoriesPage() {
    const { categories, loading } = useCategories();

    return (
        <>
            <Head>
                <title>All Categories | Gift Article</title>
            </Head>

            <div className="products-page">
                <h1 className="beautiful-title">All Categories</h1>

                <p className="chips">
                    <Link href="/products" className="chip">
                        Browse all products →
                    </Link>
                </p>

                {loading && categories.length === 0 ? (
                    <p className="cart-empty">Loading categories...</p>
                ) : categories.length === 0 ? (
                    <p className="cart-empty">No categories available right now.</p>
                ) : (
                    <div className="category-grid">
                        {categories.map((cat, index) => (
                            <CategoryCard key={cat.id} category={cat} index={index} />
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}
