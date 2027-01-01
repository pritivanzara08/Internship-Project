import CustomizationSummary from "@/components/product/CustomizationSummary";
import { hasCustomization, normalizeCustomizationOptions } from "@/lib/customization";
import { formatINR, PAYMENT_METHOD_LABELS } from "@/lib/pricing";
import { Order, OrderStatus } from "@/types/admin";
import React, { useState } from "react";

interface Props {
  order: Order;
  onStatusChange: (id: string, status: OrderStatus) => void;
  onDelete: (id: string) => void;
}

function formatPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  const ten = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return `+91 ${ten}`;
}

export const OrderRow: React.FC<Props> = ({ order, onStatusChange, onDelete }) => {
  const [expanded, setExpanded] = useState(false);

  const method = (order.paymentMethod ?? "upi").toLowerCase();
  const paymentLabel = PAYMENT_METHOD_LABELS[method] ?? order.paymentMethod ?? "UPI";
  const paymentBadge = method === "upi" ? "UPI" : method === "cod" ? "COD" : method.toUpperCase();
  const formattedPhone = formatPhone(order.phone);
  const hasAnyCustomization = order.items.some((item) => hasCustomization(item.customizationData));
  const itemQtyCount = order.items.reduce((sum, item) => sum + item.qty, 0);

  const computedSubtotal =
    order.subtotal ?? order.items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const shippingFee = order.shippingFee ?? 0;

  const addressParts = [
    order.shippingAddress,
    order.landmark ? `Near ${order.landmark}` : null,
    [order.city, order.state].filter(Boolean).join(", ") || null,
    order.pinCode ? `PIN: ${order.pinCode}` : null,
  ].filter(Boolean);

  return (
    <>
      <tr className={expanded ? "order-row order-row--expanded" : "order-row"}>
        <td>
          <span className="order-id" title={order.id}>
            #{order.id.slice(-6).toUpperCase()}
          </span>
        </td>
        <td>
          <div className="order-customer-name">{order.customerName}</div>
          {formattedPhone ? (
            <div className="order-customer-phone">{formattedPhone}</div>
          ) : (
            <div className="order-customer-phone order-muted">No phone</div>
          )}
        </td>
        <td>
          <span
            className={`admin-badge admin-badge--${method === "upi" ? "upi" : "cod"}`}
            title={paymentLabel}
          >
            {paymentBadge}
          </span>
        </td>
        <td>
          <div>
            {itemQtyCount} {itemQtyCount === 1 ? "item" : "items"}
          </div>
          {hasAnyCustomization && (
            <span className="admin-badge admin-badge--custom">Customized</span>
          )}
        </td>
        <td className="order-total-cell">{formatINR(order.total)}</td>
        <td>{new Date(order.createdAt).toLocaleDateString("en-IN")}</td>
        <td>
          <select
            aria-label={`Status for order ${order.id}`}
            className={`order-status-select order-status--${order.status}`}
            value={order.status}
            onChange={(e) => onStatusChange(order.id, e.target.value as OrderStatus)}
          >
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </td>
        <td>
          <div className="order-actions">
            <button
              type="button"
              className="btn-outline-sm"
              aria-expanded={expanded}
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? "Hide" : "Details"}
            </button>
            <button
              type="button"
              className="btn-delete-sm"
              onClick={() => onDelete(order.id)}
            >
              Delete
            </button>
          </div>
        </td>
      </tr>

      {expanded && (
        <tr className="order-detail-row">
          <td colSpan={8}>
            <div className="order-detail-panel">
              <div className="order-detail-grid">
                <section className="order-detail-card">
                  <h3>Delivery Details</h3>
                  <p>
                    <strong>Recipient:</strong> {order.customerName}
                  </p>
                  {formattedPhone && (
                    <p>
                      <strong>Phone:</strong>{" "}
                      <a href={`tel:${formattedPhone.replace(/\s+/g, "")}`}>
                        {formattedPhone}
                      </a>
                    </p>
                  )}
                  <p>
                    <strong>Address:</strong>{" "}
                    {addressParts.length > 0 ? addressParts.join(" • ") : "—"}
                  </p>
                  {order.giftMessage && (
                    <div className="order-gift-note">
                      <strong>Gift Message:</strong> {order.giftMessage}
                    </div>
                  )}
                </section>

                <section className="order-detail-card">
                  <h3>Payment Summary</h3>
                  <p>
                    <strong>Order ID:</strong> <code>{order.id}</code>
                  </p>
                  <p>
                    <strong>Method:</strong> {paymentLabel}
                  </p>
                  <div className="order-price-lines">
                    <div>
                      <span>Subtotal</span>
                      <span>{formatINR(computedSubtotal)}</span>
                    </div>
                    <div>
                      <span>Shipping</span>
                      <span>{shippingFee > 0 ? formatINR(shippingFee) : "Free"}</span>
                    </div>
                    <div className="order-price-total">
                      <span>Total</span>
                      <span>{formatINR(order.total)}</span>
                    </div>
                  </div>
                </section>
              </div>

              <section className="order-detail-card order-detail-items">
                <h3>Items ({order.items.length})</h3>
                <div className="order-items-list">
                  {order.items.map((item, idx) => {
                    const productOptions = normalizeCustomizationOptions(
                      item.product?.customizationOptions,
                    );
                    return (
                      <div key={item.id ?? `${item.productId}-${idx}`} className="order-item-card">
                        <div className="order-item-top">
                          {item.product?.imageUrl ? (
                            <img
                              src={item.product.imageUrl}
                              alt={item.name}
                              className="order-item-thumb"
                            />
                          ) : (
                            <div className="order-item-thumb order-item-thumb--empty">—</div>
                          )}
                          <div className="order-item-info">
                            <div className="order-item-name">{item.name}</div>
                            <div className="order-item-meta">
                              Qty: {item.qty} × {formatINR(item.price)}
                            </div>
                          </div>
                          <div className="order-item-subtotal">
                            {formatINR(item.price * item.qty)}
                          </div>
                        </div>
                        <CustomizationSummary
                          options={productOptions}
                          data={item.customizationData}
                          compact
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};
