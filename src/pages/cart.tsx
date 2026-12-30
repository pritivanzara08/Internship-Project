import CustomizationSummary from "@/components/product/CustomizationSummary";
import { useAuth } from "@/context/AuthContext";
import { useProducts } from "@/hooks/useProducts";
import {
  CartLine,
  getCart,
  removeCartLine,
  updateCartLineQuantity,
} from "@/lib/cart";
import {
  calculateShipping,
  FREE_SHIPPING_THRESHOLD,
  formatINR,
} from "@/lib/pricing";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { FaShoppingBag, FaTrash, FaTruck } from "react-icons/fa";

export default function Cart() {
  const [cart, setCart] = useState<CartLine[]>([]);
  const router = useRouter();
  const { user, loading } = useAuth();
  const { products, loading: productsLoading } = useProducts();

  useEffect(() => {
    setCart(getCart());
  }, []);

  const handleQty = (lineKey: string, quantity: number) => {
    setCart(updateCartLineQuantity(lineKey, quantity));
  };

  const handleRemove = (lineKey: string) => {
    setCart(removeCartLine(lineKey));
  };

  // Name, price, stock, and customization option labels always come from the database
  const items = cart.flatMap((line) => {
    const product = products.find((p) => p.id === line.id);
    if (!product) return [];
    return [
      {
        ...product,
        lineKey: line.lineKey,
        quantity: line.quantity || 1,
        customizationData: line.customizationData,
      },
    ];
  });

  const hasOutOfStock = items.some((item) => item.inStock === false);
  const subtotal = items
    .filter((item) => item.inStock !== false)
    .reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0);
  const shippingFee = calculateShipping(subtotal);
  const grandTotal = subtotal + shippingFee;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingPct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  const handleCheckout = () => {
    if (loading || hasOutOfStock || items.length === 0) return;
    router.push(user ? "/checkout" : "/login?redirect=/checkout");
  };

  return (
    <>
      <Head>
        <title>Shopping Cart | Gift Article</title>
      </Head>

      <div className="cart-container sf-cart-page">
        <h1 className="cart-beautiful-title">Shopping Cart</h1>

        {productsLoading ? (
          <div className="sf-state-card">Loading your cart…</div>
        ) : items.length === 0 ? (
          <div className="sf-state-card">
            <FaShoppingBag size={36} className="sf-state-icon" />
            <h2>Your cart is empty</h2>
            <p>Explore handcrafted gifts and personalize them for your loved ones.</p>
            <Link href="/products" className="sf-btn sf-btn--primary">
              Browse gifts
            </Link>
          </div>
        ) : (
          <>
            <div className="sf-shipping-bar">
              <div className="sf-shipping-bar-text">
                <FaTruck />{" "}
                {remainingForFreeShipping > 0 ? (
                  <span>
                    Add <strong>{formatINR(remainingForFreeShipping)}</strong> more for{" "}
                    <strong>FREE pan-India delivery</strong>
                  </span>
                ) : (
                  <span>
                    Yay! You unlocked <strong>FREE pan-India delivery</strong>
                  </span>
                )}
              </div>
              <div className="sf-shipping-track">
                <div className="sf-shipping-fill" style={{ width: `${shippingPct}%` }} />
              </div>
            </div>

            <ul className="sf-cart-list">
              {items.map((item) => (
                <li className="cart-item sf-cart-item" key={item.lineKey}>
                  <div className="sf-cart-item-main">
                    <Link href={`/product/${item.id}`} className="sf-cart-thumb-link">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.name} className="cart-item-image" />
                      ) : (
                        <div className="sf-cart-thumb-fallback">Gift</div>
                      )}
                    </Link>

                    <div className="sf-cart-item-body">
                      <Link href={`/product/${item.id}`} className="sf-cart-item-title">
                        {item.name}
                      </Link>
                      <p className="cart-item-price">
                        {formatINR(item.price ?? 0)} each
                      </p>

                      {item.customizationData && (
                        <CustomizationSummary
                          options={item.customizationOptions}
                          data={item.customizationData}
                          compact
                        />
                      )}

                      {item.inStock === false && (
                        <span className="stock-badge">Out of stock</span>
                      )}
                    </div>
                  </div>

                  <div className="sf-cart-item-actions">
                    {item.inStock !== false && (
                      <div className="qty">
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${item.name}`}
                          disabled={item.quantity <= 1}
                          onClick={() => handleQty(item.lineKey, item.quantity - 1)}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity for ${item.name}`}
                          onClick={() => handleQty(item.lineKey, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                    )}

                    <strong className="sf-cart-line-total">
                      {formatINR((item.price ?? 0) * item.quantity)}
                    </strong>

                    <button
                      type="button"
                      className="cart-remove-btn"
                      onClick={() => handleRemove(item.lineKey)}
                    >
                      <FaTrash /> Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="sf-cart-totals">
              <div className="sf-total-row">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="sf-total-row">
                <span>Shipping</span>
                <span>{shippingFee === 0 ? "FREE" : formatINR(shippingFee)}</span>
              </div>
              <div className="sf-total-row sf-total-row--grand">
                <span>Total</span>
                <span>{formatINR(grandTotal)}</span>
              </div>
            </div>

            {hasOutOfStock && (
              <p className="sf-alert sf-alert--error" role="alert">
                Remove out-of-stock items to continue to checkout.
              </p>
            )}

            <div className="sf-cart-footer-actions">
              <Link href="/products" className="sf-btn sf-btn--outline">
                Continue Shopping
              </Link>
              <button
                type="button"
                className="sf-btn sf-btn--primary sf-btn--lg"
                onClick={handleCheckout}
                disabled={hasOutOfStock || loading}
              >
                {user ? "Proceed to Checkout" : "Login to Checkout"}
              </button>
            </div>
          </>
        )}
      </div>

      {items.length > 0 && !productsLoading && (
        <div className="pdp-sticky-bar">
          <div className="pdp-sticky-price">
            <small>Total</small>
            <strong>{formatINR(grandTotal)}</strong>
          </div>
          <button
            type="button"
            className="sf-btn sf-btn--primary"
            onClick={handleCheckout}
            disabled={hasOutOfStock || loading}
          >
            Checkout
          </button>
        </div>
      )}
    </>
  );
}
