// src/components/shop/ProductCard.tsx
import { Product } from "@/types/admin";

interface ProductCardProps {
  product: Product;
  onAddToCart: (p: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  return (
    <div className="product-card">
      <img src={product.imageUrl} alt={product.name} />
      <h3>{product.name}</h3>
      <p>{product.description}</p>
      <button onClick={() => onAddToCart(product)} disabled={product.inStock === false}>
        {product.inStock === false ? "Out of stock" : "Add to Cart"}
      </button>
    </div>
  );
};

export default ProductCard;
