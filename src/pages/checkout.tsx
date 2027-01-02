import CustomizationSummary from "@/components/product/CustomizationSummary";
import { useAuth } from "@/context/AuthContext";
import { useStoreSettings } from "@/context/StoreSettingsContext";
import { useProducts } from "@/hooks/useProducts";
import { CartLine, clearCart, getCart } from "@/lib/cart";
import {
  calculateShipping,
  formatINR,
  PAYMENT_METHOD_LABELS,
} from "@/lib/pricing";
import type { Order } from "@/types/admin";
import { fetchLocationFromPincode } from "@/utils/locationApi";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import {
  FaCheckCircle,
  FaLock,
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaQrcode,
  FaWhatsapp,
} from "react-icons/fa";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { settings } = useStoreSettings();
  const { products, loading: productsLoading } = useProducts();

  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [landmark, setLandmark] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"upi" | "cod">("upi");

  const [pinStatus, setPinStatus] = useState("");
  const [pinLoading, setPinLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Redirect unauthenticated customers using AuthContext (never localStorage 'user')
  useEffect(() => {
    if (!authLoading && !user && !placedOrder) {
      router.replace("/login?redirect=/checkout");
    }
  }, [authLoading, user, placedOrder, router]);

  useEffect(() => {
    setCart(getCart());
    setCartLoaded(true);
  }, []);

  // Pre-fill saved customer address & phone from profile
  useEffect(() => {
    if (!user) return;
    let active = true;

    fetch("/api/account/profile", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile;
        setCustomerName((prev) => prev || p.name || [p.firstName, p.lastName].filter(Boolean).join(" ") || "");
        setPhone((prev) => prev || (p.contactNo ?? "").replace(/\D/g, "").slice(-10));
        setShippingAddress((prev) => prev || p.address || "");
        setLandmark((prev) => prev || p.landmark || "");
        setPinCode((prev) => prev || p.pinCode || "");
        setCity((prev) => prev || p.city || "");
        setStateName((prev) => prev || p.state || "");
      })
      .catch(() => {
        // Non-blocking: customer can still fill the form manually
      });

    return () => {
      active = false;
    };
  }, [user]);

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
  const effectiveMethod = settings.codEnabled ? paymentMethod : "upi";
  const belowMinOrder = settings.minOrderValue > 0 && subtotal > 0 && subtotal < settings.minOrderValue;
  const ordersPaused = !settings.acceptingOrders;
  const shippingFee = calculateShipping(
    subtotal,
    settings.standardShippingFee,
    settings.freeShippingThreshold,
  );
  const total = subtotal + shippingFee;

  const lookupPincode = async (pin: string) => {
    if (!/^\d{6}$/.test(pin)) {
      setPinStatus("Enter a 6-digit PIN code first.");
      return;
    }
    setPinLoading(true);
    setPinStatus("");
    try {
      const loc = await fetchLocationFromPincode(pin);
      setCity(loc.district);
      setStateName(loc.state);
      setPinStatus(`Found: ${loc.district}, ${loc.state}`);
    } catch {
      setPinStatus("Could not auto-fill this PIN code. You can type City & State manually.");
    } finally {
      setPinLoading(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanPhone = phone.replace(/\D/g, "");
    const cleanPin = pinCode.replace(/\D/g, "");

    if (ordersPaused) {
      return setError("We are temporarily paused and not accepting new orders right now.");
    }
    if (items.length === 0) return setError("Your cart is empty.");
    if (hasOutOfStock) return setError("Please remove out-of-stock items in your cart first.");
    if (belowMinOrder) {
      return setError(
        `Minimum order value is ${formatINR(settings.minOrderValue)}. Please add more items to continue.`,
      );
    }
    if (!customerName.trim()) return setError("Please enter the recipient's full name.");
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return setError("Enter a valid 10-digit Indian mobile number.");
    }
    if (!/^\d{6}$/.test(cleanPin)) {
      return setError("Enter a valid 6-digit Indian PIN code.");
    }
    if (shippingAddress.trim().length < 8) {
      return setError("Please enter your full house/flat, street, and area address.");
    }
    if (!city.trim() || !stateName.trim()) {
      return setError("Please enter both City and State.");
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          items: items.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
            customizationData: item.customizationData ?? {},
          })),
          customerName: customerName.trim(),
          phone: cleanPhone,
          shippingAddress: shippingAddress.trim(),
          landmark: landmark.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pinCode: cleanPin,
          paymentMethod: effectiveMethod,
          giftMessage: giftMessage.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || "Could not place order. Please try again.");
      }

      clearCart();
      setCart([]);
      setPlacedOrder(data as Order);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    const waDigits = settings.whatsappNumber.replace(/\D/g, "") || "919054344963";
    const waText = encodeURIComponent(
      `Hi ${settings.siteName}! I just placed order #${placedOrder.id.slice(-8).toUpperCase()} for ${formatINR(placedOrder.total)} (${PAYMENT_METHOD_LABELS[placedOrder.paymentMethod ?? "upi"] ?? placedOrder.paymentMethod}).`,
    );

    return (
      <>
        <Head>
          <title>Order Confirmed | {settings.siteName}</title>
        </Head>
        <div className="sf-container">
          <div className="sf-confirm-card">
            <FaCheckCircle className="sf-confirm-icon" />
            <h1>Order Confirmed!</h1>
            <p className="sf-confirm-sub">
              Thank you, <strong>{placedOrder.customerName}</strong>. Your handcrafted gift order
              has been received and is now being reviewed.
            </p>

            <div className="sf-confirm-meta">
              <div>
                <span>Order ID</span>
                <strong>#{placedOrder.id.slice(-8).toUpperCase()}</strong>
              </div>
              <div>
                <span>Payment</span>
                <strong>
                  {PAYMENT_METHOD_LABELS[placedOrder.paymentMethod ?? "upi"] ?? PAYMENT_METHOD_LABELS.upi}
                </strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{formatINR(placedOrder.total)}</strong>
              </div>
            </div>

            {placedOrder.paymentMethod === "upi" && (
              <div className="sf-alert sf-alert--info sf-upi-confirm">
                <div>
                  <p style={{ margin: "0 0 6px" }}>
                    {settings.upiPaymentNote ||
                      `Our team will share our verified UPI QR / ID on WhatsApp or call at +91 ${placedOrder.phone} to confirm your order before crafting.`}
                  </p>
                  {settings.upiId && (
                    <p style={{ margin: 0 }}>
                      <strong>UPI ID:</strong> {settings.upiId}
                      {settings.upiMerchantName ? ` (${settings.upiMerchantName})` : ""}
                    </p>
                  )}
                </div>
                {settings.upiQrUrl && (
                  <img
                    src={settings.upiQrUrl}
                    alt="Verified UPI QR code"
                    className="sf-upi-qr"
                  />
                )}
              </div>
            )}

            <div className="sf-confirm-items">
              <h2>Items Ordered</h2>
              {placedOrder.items.map((item, idx) => (
                <div className="sf-confirm-item" key={item.id ?? `${item.productId}-${idx}`}>
                  <div>
                    <strong>
                      {item.name} × {item.qty}
                    </strong>
                    {item.customizationData && (
                      <CustomizationSummary
                        options={item.product?.customizationOptions}
                        data={item.customizationData}
                        compact
                      />
                    )}
                  </div>
                  <span>{formatINR(item.price * item.qty)}</span>
                </div>
              ))}
            </div>

            <div className="sf-confirm-actions">
              <Link href="/my-orders" className="sf-btn sf-btn--primary">
                Track in My Orders
              </Link>
              <a
                href={`https://wa.me/${waDigits}?text=${waText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-btn sf-btn--whatsapp"
              >
                <FaWhatsapp /> Confirm on WhatsApp
              </a>
              <Link href="/products" className="sf-btn sf-btn--outline">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (authLoading || !user || !cartLoaded || productsLoading) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">Loading checkout…</div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">
          <h1>Nothing to check out</h1>
          <p>Your cart is empty. Pick a gift to customize first.</p>
          <Link href="/products" className="sf-btn sf-btn--primary">
            Browse gifts
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Checkout | Gift Article</title>
      </Head>

      <div className="sf-container">
        <h1 className="beautiful-title">Checkout</h1>

        {error && (
          <div className="sf-alert sf-alert--error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handlePlaceOrder} className="co-grid">
          <div className="co-main">
            <section className="sf-card">
              <h2 className="sf-card-title">
                <FaMapMarkerAlt /> Delivery Address (India)
              </h2>

              <div className="sf-form-grid">
                <div className="sf-field">
                  <label htmlFor="co-name" className="sf-label">
                    Recipient Full Name <span className="sf-req">*</span>
                  </label>
                  <input
                    id="co-name"
                    className="sf-input"
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    required
                  />
                </div>

                <div className="sf-field">
                  <label htmlFor="co-phone" className="sf-label">
                    Mobile Number (+91) <span className="sf-req">*</span>
                  </label>
                  <input
                    id="co-phone"
                    className="sf-input"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                  />
                </div>

                <div className="sf-field sf-field--full">
                  <label htmlFor="co-address" className="sf-label">
                    House / Flat, Building &amp; Street <span className="sf-req">*</span>
                  </label>
                  <textarea
                    id="co-address"
                    className="sf-textarea"
                    rows={2}
                    autoComplete="street-address"
                    placeholder="Flat no., society/building, road, area"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    required
                  />
                </div>

                <div className="sf-field">
                  <label htmlFor="co-landmark" className="sf-label">
                    Landmark (optional)
                  </label>
                  <input
                    id="co-landmark"
                    className="sf-input"
                    type="text"
                    placeholder="Near temple, metro, school…"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                  />
                </div>

                <div className="sf-field">
                  <label htmlFor="co-pin" className="sf-label">
                    PIN Code <span className="sf-req">*</span>
                  </label>
                  <div className="sf-inline-input">
                    <input
                      id="co-pin"
                      className="sf-input"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="6-digit PIN"
                      value={pinCode}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                        setPinCode(val);
                        if (val.length === 6) lookupPincode(val);
                      }}
                      required
                    />
                    <button
                      type="button"
                      className="sf-btn sf-btn--outline sf-btn--sm"
                      disabled={pinLoading || pinCode.length !== 6}
                      onClick={() => lookupPincode(pinCode)}
                    >
                      {pinLoading ? "Checking…" : "Check"}
                    </button>
                  </div>
                  {pinStatus && <span className="sf-field-hint">{pinStatus}</span>}
                </div>

                <div className="sf-field">
                  <label htmlFor="co-city" className="sf-label">
                    City / District <span className="sf-req">*</span>
                  </label>
                  <input
                    id="co-city"
                    className="sf-input"
                    type="text"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>

                <div className="sf-field">
                  <label htmlFor="co-state" className="sf-label">
                    State <span className="sf-req">*</span>
                  </label>
                  <input
                    id="co-state"
                    className="sf-input"
                    type="text"
                    autoComplete="address-level1"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    required
                  />
                </div>

                <div className="sf-field sf-field--full">
                  <label htmlFor="co-note" className="sf-label">
                    Gift Card Note / Special Request (optional)
                  </label>
                  <textarea
                    id="co-note"
                    className="sf-textarea"
                    rows={2}
                    maxLength={500}
                    placeholder="e.g. Please wrap in pastel paper, birthday is on Friday"
                    value={giftMessage}
                    onChange={(e) => setGiftMessage(e.target.value)}
                  />
                </div>
              </div>
            </section>

            <section className="sf-card">
              <h2 className="sf-card-title">
                <FaLock /> Payment Method
              </h2>
              <div className="co-payments">
                <label className={`co-pay-option${effectiveMethod === "upi" ? " active" : ""}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={effectiveMethod === "upi"}
                    onChange={() => setPaymentMethod("upi")}
                  />
                  <FaQrcode className="co-pay-icon" />
                  <div>
                    <strong>UPI (Pay on Confirmation)</strong>
                    <small>
                      {settings.upiPaymentNote ||
                        "We'll share our verified UPI QR on WhatsApp once we confirm your custom design."}
                    </small>
                    {settings.upiId && (
                      <small style={{ display: "block", marginTop: 4 }}>
                        UPI ID: <strong>{settings.upiId}</strong>
                        {settings.upiMerchantName ? ` (${settings.upiMerchantName})` : ""}
                      </small>
                    )}
                  </div>
                </label>

                {settings.codEnabled ? (
                  <label className={`co-pay-option${effectiveMethod === "cod" ? " active" : ""}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={effectiveMethod === "cod"}
                      onChange={() => setPaymentMethod("cod")}
                    />
                    <FaMoneyBillWave className="co-pay-icon" />
                    <div>
                      <strong>Cash on Delivery (COD)</strong>
                      <small>Pay in cash or UPI when your gift arrives.</small>
                    </div>
                  </label>
                ) : (
                  <p className="sf-alert sf-alert--info" style={{ margin: 0 }}>
                    Cash on Delivery (COD) is not available because each gift is handcrafted and
                    customized to order.
                  </p>
                )}
              </div>
            </section>
          </div>

          <aside className="co-sidebar">
            <section className="sf-card co-summary">
              <h2 className="sf-card-title">Order Summary ({items.length})</h2>
              <div className="co-items">
                {items.map((item) => (
                  <div className="co-item" key={item.lineKey}>
                    <div className="co-item-top">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt={item.name} className="co-item-thumb" />
                      )}
                      <div className="co-item-info">
                        <strong>{item.name}</strong>
                        <small>Qty: {item.quantity}</small>
                      </div>
                      <span className="co-item-price">
                        {formatINR((item.price ?? 0) * item.quantity)}
                      </span>
                    </div>
                    {item.customizationData && (
                      <CustomizationSummary
                        options={item.customizationOptions}
                        data={item.customizationData}
                        compact
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="sf-cart-totals">
                <div className="sf-total-row">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="sf-total-row">
                  <span>Delivery</span>
                  <span>{shippingFee === 0 ? "FREE" : formatINR(shippingFee)}</span>
                </div>
                <div className="sf-total-row sf-total-row--grand">
                  <span>Total Payable</span>
                  <span>{formatINR(total)}</span>
                </div>
              </div>

              {ordersPaused && (
                <p className="sf-alert sf-alert--error" style={{ marginBottom: 10 }}>
                  New orders are temporarily paused. Please check back soon.
                </p>
              )}

              {belowMinOrder && (
                <p className="sf-alert sf-alert--info" style={{ marginBottom: 10 }}>
                  Minimum order value is {formatINR(settings.minOrderValue)}.
                </p>
              )}

              <button
                type="submit"
                className="sf-btn sf-btn--primary sf-btn--lg sf-btn--full"
                disabled={submitting || hasOutOfStock || ordersPaused || belowMinOrder}
              >
                {submitting ? "Placing Order…" : `Place Order • ${formatINR(total)}`}
              </button>

              <p className="co-safe-note">
                Prices &amp; customizations are re-verified securely on our server before saving.
              </p>
            </section>
          </aside>
        </form>
      </div>
    </>
  );
}
