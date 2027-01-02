import CustomizationSummary from "@/components/product/CustomizationSummary";
import { useAuth } from "@/context/AuthContext";
import { formatINR, PAYMENT_METHOD_LABELS } from "@/lib/pricing";
import type { Order } from "@/types/admin";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { FaArrowLeft, FaPrint } from "react-icons/fa";

const STATUS_LABELS: Record<Order["status"], string> = {
    pending: "Order Placed",
    design_proof: "Design Proof",
    crafting: "Crafting Gift",
    processing: "Crafting Gift",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
};

export default function OrderInvoicePage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const id = typeof router.query.id === "string" ? router.query.id : "";

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!router.isReady || authLoading) return;
        if (!user) {
            setLoading(false);
            return;
        }
        if (!id) return;

        let active = true;
        setLoading(true);
        setError("");

        fetch(`/api/orders/customer/${encodeURIComponent(id)}`, {
            credentials: "include",
        })
            .then(async (res) => {
                if (res.status === 404) {
                    throw new Error("Order not found or you do not have access to this invoice.");
                }
                if (!res.ok) {
                    const data = await res.json().catch(() => null);
                    throw new Error(data?.message || "Could not load invoice.");
                }
                return (await res.json()) as Order;
            })
            .then((data) => {
                if (active) setOrder(data);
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
    }, [router.isReady, id, user, authLoading]);

    if (authLoading || loading) {
        return (
            <div className="sf-container">
                <div className="sf-state-card">Loading invoice…</div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="sf-container">
                <div className="sf-state-card">
                    <h1>Order Invoice</h1>
                    <p>Please log in to view or print your order receipt.</p>
                    <Link
                        href={id ? `/login?redirect=${encodeURIComponent(`/orders/${id}/invoice`)}` : "/login"}
                        className="sf-btn sf-btn--primary"
                    >
                        Log in
                    </Link>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="sf-container">
                <div className="sf-state-card">
                    <h1>Invoice unavailable</h1>
                    <p>{error || "Could not find this order."}</p>
                    <Link href="/my-orders" className="sf-btn sf-btn--primary">
                        Back to My Orders
                    </Link>
                </div>
            </div>
        );
    }

    const shortId = order.id.slice(-8).toUpperCase();
    const orderDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
    const computedSubtotal =
        order.subtotal ?? order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const shippingFee = order.shippingFee ?? Math.max(0, order.total - computedSubtotal);
    const paymentLabel =
        PAYMENT_METHOD_LABELS[order.paymentMethod ?? "cod"] ??
        (order.paymentMethod ? order.paymentMethod.toUpperCase() : "Cash on Delivery");

    return (
        <>
            <Head>
                <title>Invoice #{shortId} | Gift Article</title>
            </Head>

            <div className="sf-container inv-page">
                <div className="inv-toolbar no-print">
                    <Link href="/my-orders" className="sf-btn sf-btn--outline sf-btn--sm">
                        <FaArrowLeft /> Back to My Orders
                    </Link>
                    <button
                        type="button"
                        className="sf-btn sf-btn--primary sf-btn--sm"
                        onClick={() => window.print()}
                    >
                        <FaPrint /> Print / Save PDF
                    </button>
                </div>

                <article className="inv-sheet">
                    <header className="inv-header">
                        <div className="inv-brand">
                            <img src="/images/logo.png" alt="Gift Article" className="inv-logo" />
                            <div>
                                <h1 className="inv-brand-name">Gift Article</h1>
                                <p>Handmade Customized Gifts • Pan-India Delivery</p>
                                <p>+91 90543 44963 • giftarticle00@gmail.com</p>
                            </div>
                        </div>

                        <div className="inv-meta">
                            <span className="inv-doc-label">ORDER RECEIPT</span>
                            <strong>Invoice #INV-{shortId}</strong>
                            <span>Order ID: #{shortId}</span>
                            <span>Date: {orderDate}</span>
                            <span className={`ord-status ord-status--${order.status}`}>
                                {STATUS_LABELS[order.status]}
                            </span>
                        </div>
                    </header>

                    <section className="inv-info-grid">
                        <div className="inv-info-box">
                            <h2>Deliver To</h2>
                            <strong>{order.customerName}</strong>
                            {order.phone && <p>+91 {order.phone}</p>}
                            {order.shippingAddress && <p>{order.shippingAddress}</p>}
                            {order.landmark && <p>Landmark: {order.landmark}</p>}
                            {(order.city || order.state || order.pinCode) && (
                                <p>
                                    {[order.city, order.state].filter(Boolean).join(", ")}
                                    {order.pinCode ? ` - ${order.pinCode}` : ""}
                                </p>
                            )}
                            <p>India</p>
                        </div>

                        <div className="inv-info-box">
                            <h2>Payment &amp; Order Details</h2>
                            <p>
                                <span>Payment Method:</span> <strong>{paymentLabel}</strong>
                            </p>
                            <p>
                                <span>Order Status:</span> <strong>{STATUS_LABELS[order.status]}</strong>
                            </p>
                            <p>
                                <span>Items:</span> <strong>{order.items.reduce((sum, i) => sum + i.qty, 0)}</strong>
                            </p>
                            {order.giftMessage && (
                                <div className="inv-gift-note">
                                    <span>Gift Note:</span> {order.giftMessage}
                                </div>
                            )}
                        </div>
                    </section>

                    <div className="inv-table-wrap">
                        <table className="inv-table">
                            <thead>
                                <tr>
                                    <th>Item &amp; Personalization</th>
                                    <th className="num">Qty</th>
                                    <th className="num">Unit Price</th>
                                    <th className="num">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {order.items.map((item, idx) => (
                                    <tr key={item.id ?? `${item.productId}-${idx}`}>
                                        <td>
                                            <strong className="inv-item-name">{item.name}</strong>
                                            {item.customizationData && (
                                                <CustomizationSummary
                                                    options={item.product?.customizationOptions}
                                                    data={item.customizationData}
                                                    compact
                                                />
                                            )}
                                        </td>
                                        <td className="num">{item.qty}</td>
                                        <td className="num">{formatINR(item.price)}</td>
                                        <td className="num">
                                            <strong>{formatINR(item.price * item.qty)}</strong>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="inv-totals">
                        <div className="inv-total-row">
                            <span>Subtotal</span>
                            <span>{formatINR(computedSubtotal)}</span>
                        </div>
                        <div className="inv-total-row">
                            <span>Delivery Charges</span>
                            <span>{shippingFee === 0 ? "FREE" : formatINR(shippingFee)}</span>
                        </div>
                        <div className="inv-total-row inv-total-row--grand">
                            <span>Grand Total</span>
                            <span>{formatINR(order.total)}</span>
                        </div>
                    </div>

                    <footer className="inv-footer">
                        <p>
                            Thank you for choosing <strong>Gift Article</strong>! This is a computer-generated
                            order receipt and does not require a physical signature.
                        </p>
                        <p>For support, message us on WhatsApp at +91 90543 44963 referencing #{shortId}.</p>
                    </footer>
                </article>
            </div>
        </>
    );
}
