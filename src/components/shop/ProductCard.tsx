import { formatINR } from "@/lib/pricing";
import { Product } from "@/types/admin";
import Link from "next/link";

interface ProductCardProps {
  product: Product;
  onAddToCart: (p: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  const isCustomizable = (product.customizationOptions?.length ?? 0) > 0;
  const isOutOfStock = product.inStock === false;

  return (
    <article className="product-card sf-product-card">
      <Link href={`/product/${product.id}`} className="product-card-link">
        <div className="sf-product-img-wrap">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} />
          ) : (
            <div className="sf-product-img-fallback">Gift Article</div>
          )}
          {isCustomizable && <span className="sf-custom-badge">Customizable</span>}
        </div>
        <h3 className="product-card-title">{product.name}</h3>
      </Link>

      {product.description && (
        <p className="sf-product-card-desc">{product.description}</p>
      )}

      <div className="product-card-price">{formatINR(product.price ?? 0)}</div>

      <div className="sf-product-card-actions">
        {isOutOfStock ? (
          <button type="button" disabled>
            Out of stock
          </button>
        ) : isCustomizable ? (
          <Link href={`/product/${product.id}`} className="sf-btn sf-btn--primary sf-btn--full">
            Customize
          </Link>
        ) : (
          <button type="button" onClick={() => onAddToCart(product)}>
            Add to Cart
          </button>
        )}
      </div>
    </article>
  );
};

export default ProductCard;
