import { ProductCategory } from "@/data/catalog";
import Link from "next/link";

interface CategoryCardProps {
  category: ProductCategory;
  index: number;
  productCount?: number;
}

const CategoryCard: React.FC<CategoryCardProps> = ({
  category,
  index,
  productCount,
}) => {
  return (
    <div
      className="category-card fade-in-up"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <Link href={`/categories/${category.id}`} className="sf-cat-card-link">
        <div className="category-card-inner">
          <img
            src={category.coverImage}
            alt={category.label}
            className="category-card-image"
          />
          <div className="category-card-content">
            <h2 className="category-card-title">{category.label}</h2>
            {typeof productCount === "number" && (
              <p className="sf-cat-card-count">
                {productCount === 0
                  ? "Coming soon"
                  : `${productCount} ${productCount === 1 ? "gift" : "gifts"}`}
              </p>
            )}
            <span className="view-all-btn">View All</span>
          </div>
        </div>
      </Link>
    </div>
  );
};

export default CategoryCard;
