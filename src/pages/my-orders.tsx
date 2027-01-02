import CustomizationSummary from "@/components/product/CustomizationSummary";
import { useAuth } from "@/context/AuthContext";
import { formatINR, PAYMENT_METHOD_LABELS } from "@/lib/pricing";
import type { Order, OrderStatus } from "@/types/admin";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FaBoxOpen,
  FaCheckCircle,
  FaFileInvoice,
  FaMapMarkerAlt,
  FaTimesCircle,
  FaTruck,
  FaWhatsapp,
} from "react-icons/fa";

const STEPS: OrderStatus[] = ["pending", "processing", "design_proof", "crafting", "shipped", "delivered"];
const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Order Placed",
  processing: "Order in Processing",
  design_proof: "Ready for Design Preview",
  crafting: "Crafting Gift",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function MyOrders() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    fetch("/api/orders/customer", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          throw new Error(data?.message || "Could not load your orders.");
        }
        return (await res.json()) as Order[];
      })
      .then((rows) => {
        if (active) setOrders(rows);
      })
      .catch((err) => {
        if (active) setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const handleCancel = async (orderId: string) => {
    if (!window.confirm("Cancel this pending order?")) return;
    setCancellingId(orderId);
    setError("");
    try {
      const res = await fetch(`/api/orders/customer/${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not cancel order.");
      setOrders((prev) => prev.map((o) => (o.id === orderId ? (data as Order) : o)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCancellingId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">Loading your orders…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">
          <h1>My Orders</h1>
          <p>Please log in to track your customized gift orders.</p>
          <Link href="/login?redirect=/my-orders" className="sf-btn sf-btn--primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>My Orders | Gift Article</title>
      </Head>

      <div className="sf-container">
        <div className="sf-page-header">
          <h1 className="beautiful-title">My Orders</h1>
          <p>Track your personalized gifts from crafting to doorstep delivery.</p>
        </div>

        {error && (
          <div className="sf-alert sf-alert--error" role="alert">
            {error}
          </div>
        )}

        {orders.length === 0 ? (
          <div className="sf-state-card">
            <FaBoxOpen size={38} className="sf-state-icon" />
            <h2>No orders yet</h2>
            <p>Once you place an order, you can track its status and view customizations here.</p>
            <Link href="/products" className="sf-btn sf-btn--primary">
              Explore gifts
            </Link>
          </div>
        ) : (
          <div className="ord-list">
            {orders.map((order) => {
              const shortId = order.id.slice(-8).toUpperCase();
              const isCancelled = order.status === "cancelled";
              const stepStatus: OrderStatus =
                order.status === "processing" ? "crafting" : order.status;
              const stepIdx = STEPS.indexOf(stepStatus);
              const dateText = new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });
              const waText = encodeURIComponent(
                `Hi Gift Article! I need help with Order #${shortId}.`,
              );

              return (
                <article className="sf-card ord-card" key={order.id}>
                  <div className="ord-head">
                    <div>
                      <strong className="ord-id">Order #{shortId}</strong>
                      <span className="ord-date">Placed on {dateText}</span>
                    </div>
                    <div className="ord-head-right">
                      <span className={`ord-status ord-status--${order.status}`}>
                        {isCancelled ? <FaTimesCircle /> : order.status === "delivered" ? <FaCheckCircle /> : <FaTruck />}
                        {STATUS_LABELS[order.status]}
                      </span>
                      <strong className="ord-total">{formatINR(order.total)}</strong>
                    </div>
                  </div>

                  {!isCancelled && (
                    <div className="ord-stepper" aria-label={`Order status: ${STATUS_LABELS[order.status]}`}>
                      {STEPS.map((st, idx) => (
                        <div
                          key={st}
                          className={`ord-step${idx <= stepIdx ? " done" : ""}${idx === stepIdx ? " current" : ""}`}
                        >
                          <span className="ord-step-dot" />
                          <span className="ord-step-label">{STATUS_LABELS[st]}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="ord-items">
                    {order.items.map((item, idx) => (
                      <div className="ord-item" key={item.id ?? `${item.productId}-${idx}`}>
                        {item.product?.imageUrl ? (
                          <img
                            src={item.product.imageUrl}
                            alt={item.name}
                            className="ord-item-thumb"
                          />
                        ) : (
                          <div className="ord-item-thumb ord-item-thumb--empty">Gift</div>
                        )}
                        <div className="ord-item-info">
                          <Link href={`/product/${item.productId}`} className="ord-item-name">
                            {item.name}
                          </Link>
                          <span className="ord-item-qty">
                            Qty: {item.qty} × {formatINR(item.price)}
                          </span>
                          {item.customizationData && (
                            <CustomizationSummary
                              options={item.product?.customizationOptions}
                              data={item.customizationData}
                              compact
                            />
                          )}
                        </div>
                        <strong className="ord-item-line">
                          {formatINR(item.price * item.qty)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="ord-footer">
                    <div className="ord-address">
                      {order.shippingAddress && (
                        <p>
                          <FaMapMarkerAlt />{" "}
                          <span>
                            {order.customerName}
                            {order.phone ? ` (+91 ${order.phone})` : ""} — {order.shippingAddress}
                            {order.landmark ? `, ${order.landmark}` : ""}
                            {order.city ? `, ${order.city}` : ""}
                            {order.state ? `, ${order.state}` : ""}
                            {order.pinCode ? ` - ${order.pinCode}` : ""}
                          </span>
                        </p>
                      )}
                      {order.paymentMethod && (
                        <span className="ord-pay-badge">
                          {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod.toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="ord-actions">
                      <Link
                        href={`/orders/${order.id}/invoice`}
                        className="sf-btn sf-btn--outline sf-btn--sm"
                      >
                        <FaFileInvoice /> Invoice
                      </Link>
                      <a
                        href={`https://wa.me/919054344963?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sf-btn sf-btn--whatsapp sf-btn--sm"
                      >
                        <FaWhatsapp /> Help
                      </a>
                      {order.status === "pending" && (
                        <button
                          type="button"
                          className="sf-btn sf-btn--danger-ghost sf-btn--sm"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancel(order.id)}
                        >
                          {cancellingId === order.id ? "Cancelling…" : "Cancel Order"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}