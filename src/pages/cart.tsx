import { useAuth } from "@/context/AuthContext";
import { useProducts } from "@/hooks/useProducts";
import { CartLine, getCart, saveCart } from "@/lib/cart";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

export default function Cart() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const router = useRouter();
  const { user, loading } = useAuth();
  const { products, loading: productsLoading } = useProducts();

  useEffect(() => setCart(getCart()), []);

  const update = (next: CartLine[]) => {
    setCart(next);
    saveCart(next);
  };

  const setQuantity = (id: string, quantity: number) =>
    update(cart.map((line) => (line.id === id ? { ...line, quantity } : line)));

  // Name, price and stock always come from the database
  const items = cart.flatMap((line) => {
    const product = products.find((p) => p.id === line.id);
    return product ? [{ ...product, quantity: line.quantity || 1 }] : [];
  });
  const hasOutOfStock = items.some((item) => item.inStock === false);
  const total = items
    .filter((item) => item.inStock !== false)
    .reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0);

  const handleCheckout = () => {
    if (loading) return;
    router.push(user ? "/checkout" : "/login?redirect=/checkout");
  };

  return (
    <div className="cart-container">
      <h2 className="cart-beautiful-title">Shopping Cart</h2>
      {productsLoading ? (
        <p className="cart-empty">Loading...</p>
      ) : items.length === 0 ? (
        <p className="cart-empty">
          Your cart is empty. <Link href="/products">Browse gifts</Link>
        </p>
      ) : (
        <>
          <ul>
            {items.map((item) => (
              <li className="cart-item" key={item.id}>
                <div className="cart-item-info">
                  {item.imageUrl && <img src={item.imageUrl} alt={item.name} className="cart-item-image" />}
                  <div>
                    <h4 className="cart-item-name">{item.name}</h4>
                    <p className="cart-item-price">₹{(item.price ?? 0).toFixed(2)}</p>
                    {item.inStock === false && <span className="stock-badge">Out of stock</span>}
                  </div>
                </div>
                {item.inStock !== false && (
                  <div className="qty">
                    <button aria-label="Decrease quantity" disabled={item.quantity <= 1} onClick={() => setQuantity(item.id, item.quantity - 1)}>−</button>
                    <span>{item.quantity}</span>
                    <button aria-label="Increase quantity" onClick={() => setQuantity(item.id, item.quantity + 1)}>+</button>
                  </div>
                )}
                <button className="cart-remove-btn" onClick={() => update(cart.filter((line) => line.id !== item.id))}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="cart-summary">Total: ₹{total.toFixed(2)}</div>
          {hasOutOfStock && <p role="alert">Remove out-of-stock items to continue.</p>}
          <button className="cart-checkout-btn" onClick={handleCheckout} disabled={hasOutOfStock}>
            Proceed to Checkout
          </button>
        </>
      )}
    </div>
  );
}
