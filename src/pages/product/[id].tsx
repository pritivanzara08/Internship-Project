import { useAuth } from "@/context/AuthContext";
import { useStoreSettings } from "@/context/StoreSettingsContext";
import { useCategories } from "@/hooks/useCategories";
import { addToCart } from "@/lib/cart";
import {
  normalizeCustomizationData,
  normalizeCustomizationOptions,
  validateCustomization,
} from "@/lib/customization";
import { formatINR } from "@/lib/pricing";
import type { AdminProduct, Product } from "@/types/admin";
import type { CustomizationData, CustomizationOption } from "@/types/customization";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaGift,
  FaShieldAlt,
  FaShoppingCart,
  FaTrash,
  FaTruck,
  FaUpload,
  FaWhatsapp,
} from "react-icons/fa";

export default function ProductDetailsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { settings } = useStoreSettings();
  const { categories } = useCategories();
  const id = typeof router.query.id === "string" ? router.query.id : "";

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [qty, setQty] = useState(1);
  const [customValues, setCustomValues] = useState<CustomizationData>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [addedNotice, setAddedNotice] = useState(false);

  useEffect(() => {
    if (!router.isReady || !id) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetch(`/api/public-api/products/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error("Failed to load product");
        return (await res.json()) as AdminProduct;
      })
      .then((row) => {
        if (!active || !row) return;
        const opts = normalizeCustomizationOptions(row.customizationOptions);
        setProduct({
          id: row.id,
          name: row.name,
          title: row.name,
          description: row.description ?? "",
          price: row.price,
          imageUrl: row.imageUrl ?? "",
          categoryId: row.category ?? "",
          inStock: row.inStock,
          customizationOptions: opts,
        });
        setCustomValues({});
        setFieldErrors({});
        setUploadErrors({});
        setQty(1);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router.isReady, id]);

  const category = useMemo(
    () => categories.find((c) => c.id === product?.categoryId),
    [categories, product?.categoryId],
  );

  const options: CustomizationOption[] = product?.customizationOptions ?? [];
  const price = product?.price ?? 0;
  const lineTotal = price * qty;
  const isOutOfStock = product?.inStock === false;

  const setFieldValue = (optionId: string, value: string) => {
    setCustomValues((prev) => ({ ...prev, [optionId]: value }));
    setFieldErrors((prev) => {
      if (!prev[optionId]) return prev;
      const next = { ...prev };
      delete next[optionId];
      return next;
    });
  };

  const handleImageUpload = (optionId: string, file: File) => {
    setUploadErrors((prev) => {
      const next = { ...prev };
      delete next[optionId];
      return next;
    });

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setUploadErrors((prev) => ({
        ...prev,
        [optionId]: "Please choose a JPG, PNG, or WEBP photo.",
      }));
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setUploadErrors((prev) => ({
        ...prev,
        [optionId]: "Image must be 2 MB or smaller.",
      }));
      return;
    }

    setUploadingField(optionId);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/upload/customization-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: reader.result }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || "Upload failed");
        setFieldValue(optionId, json.url);
      } catch (err) {
        setUploadErrors((prev) => ({
          ...prev,
          [optionId]: (err as Error).message || "Could not upload image.",
        }));
      } finally {
        setUploadingField(null);
      }
    };
    reader.onerror = () => {
      setUploadingField(null);
      setUploadErrors((prev) => ({
        ...prev,
        [optionId]: "Could not read selected file.",
      }));
    };
    reader.readAsDataURL(file);
  };

  const validateAndAdd = (goToCheckout: boolean) => {
    if (!product || isOutOfStock || uploadingField) return;

    const clean = normalizeCustomizationData(customValues);
    const errors = validateCustomization(options, clean);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstId = Object.keys(errors)[0];
      const el = document.getElementById(`cust-${firstId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus();
      return;
    }

    addToCart(
      { id: product.id, name: product.name },
      { quantity: qty, customizationData: clean, silent: goToCheckout },
    );

    if (goToCheckout) {
      router.push(user ? "/checkout" : "/login?redirect=/checkout");
    } else {
      setAddedNotice(true);
      window.setTimeout(() => setAddedNotice(false), 3500);
    }
  };

  if (loading) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">Loading gift details…</div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">
          <h1>Gift not found</h1>
          <p>This item may have been removed or the link might be outdated.</p>
          <Link href="/products" className="sf-btn sf-btn--primary">
            Browse all gifts
          </Link>
        </div>
      </div>
    );
  }

  const whatsappText = encodeURIComponent(
    `Hi Gift Article! I have a question about customizing "${product.name}" (${formatINR(price)}).`,
  );

  return (
    <>
      <Head>
        <title>{product.name} | Gift Article</title>
        <meta
          name="description"
          content={product.description || `Customize and order ${product.name} with pan-India delivery.`}
        />
      </Head>

      <div className="sf-container pdp-page">
        <nav className="sf-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          {category ? (
            <>
              <Link href={`/categories/${category.id}`}>{category.label}</Link>
              <span>/</span>
            </>
          ) : (
            <>
              <Link href="/products">Products</Link>
              <span>/</span>
            </>
          )}
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="pdp-grid">
          <div className="pdp-media">
            {product.imageUrl ? (
              <img src={product.imageUrl} alt={product.name} className="pdp-image" />
            ) : (
              <div className="pdp-image-fallback">
                <FaGift size={42} />
                <span>Gift Article</span>
              </div>
            )}
          </div>

          <div className="pdp-info">
            <div className="pdp-meta-row">
              {category && (
                <Link href={`/categories/${category.id}`} className="pdp-category-pill">
                  {category.label}
                </Link>
              )}
              <span className={`stock-badge ${isOutOfStock ? "" : "in"}`}>
                {isOutOfStock ? "Out of stock" : "In stock"}
              </span>
            </div>

            <h1 className="pdp-title">{product.name}</h1>

            <div className="pdp-price-row">
              <span className="pdp-price">{formatINR(price)}</span>
              <span className="pdp-tax-note">Inclusive of all taxes</span>
            </div>

            {product.description && <p className="pdp-description">{product.description}</p>}

            {options.length > 0 && (
              <section className="pdp-custom-card" aria-label="Personalize your gift">
                <div className="pdp-custom-header">
                  <h2>Personalize this gift</h2>
                  <p>Fields marked * are required before adding to cart.</p>
                </div>

                <div className="pdp-custom-fields">
                  {options.map((opt) => {
                    const value = customValues[opt.id] ?? "";
                    const error = fieldErrors[opt.id];
                    const uploadError = uploadErrors[opt.id];
                    const isUploading = uploadingField === opt.id;

                    return (
                      <div className="sf-field" key={opt.id}>
                        <label htmlFor={`cust-${opt.id}`} className="sf-label">
                          {opt.label}
                          {opt.required && <span className="sf-req" aria-hidden="true"> *</span>}
                        </label>

                        {opt.type === "text" && (
                          <>
                            <input
                              id={`cust-${opt.id}`}
                              type="text"
                              className="sf-input"
                              maxLength={200}
                              value={value}
                              placeholder={`Enter ${opt.label.toLowerCase()}`}
                              onChange={(e) => setFieldValue(opt.id, e.target.value)}
                              aria-invalid={Boolean(error)}
                            />
                            <span className="sf-field-hint">{value.length}/200 characters</span>
                          </>
                        )}

                        {opt.type === "textarea" && (
                          <>
                            <textarea
                              id={`cust-${opt.id}`}
                              className="sf-textarea"
                              rows={3}
                              maxLength={1000}
                              value={value}
                              placeholder={`Write your ${opt.label.toLowerCase()}`}
                              onChange={(e) => setFieldValue(opt.id, e.target.value)}
                              aria-invalid={Boolean(error)}
                            />
                            <span className="sf-field-hint">{value.length}/1000 characters</span>
                          </>
                        )}

                        {opt.type === "select" && opt.options && (
                          opt.options.length <= 4 ? (
                            <div
                              id={`cust-${opt.id}`}
                              className="pdp-option-pills"
                              role="radiogroup"
                              aria-label={opt.label}
                            >
                              {opt.options.map((choice) => (
                                <button
                                  key={choice}
                                  type="button"
                                  role="radio"
                                  aria-checked={value === choice}
                                  className={`pdp-option-pill${value === choice ? " active" : ""}`}
                                  onClick={() => setFieldValue(opt.id, choice)}
                                >
                                  {choice}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <select
                              id={`cust-${opt.id}`}
                              className="sf-select"
                              value={value}
                              onChange={(e) => setFieldValue(opt.id, e.target.value)}
                              aria-invalid={Boolean(error)}
                            >
                              <option value="">Choose {opt.label}</option>
                              {opt.options.map((choice) => (
                                <option key={choice} value={choice}>
                                  {choice}
                                </option>
                              ))}
                            </select>
                          )
                        )}

                        {opt.type === "image" && (
                          <div className="pdp-upload-box">
                            {value ? (
                              <div className="pdp-upload-preview">
                                <img src={value} alt={`Uploaded for ${opt.label}`} />
                                <div className="pdp-upload-preview-actions">
                                  <span className="pdp-upload-ok">
                                    <FaCheckCircle /> Photo ready
                                  </span>
                                  <label className="sf-btn sf-btn--outline sf-btn--sm">
                                    Replace
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      hidden
                                      disabled={isUploading}
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleImageUpload(opt.id, f);
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="sf-btn sf-btn--danger-ghost sf-btn--sm"
                                    onClick={() => setFieldValue(opt.id, "")}
                                  >
                                    <FaTrash /> Remove
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <label
                                htmlFor={`cust-${opt.id}`}
                                className="pdp-upload-dropzone"
                              >
                                <FaUpload />
                                <span>
                                  {isUploading
                                    ? "Uploading photo…"
                                    : "Tap to upload photo (JPG, PNG, WEBP)"}
                                </span>
                                <small>Max size 2 MB</small>
                                <input
                                  id={`cust-${opt.id}`}
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  hidden
                                  disabled={isUploading}
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleImageUpload(opt.id, f);
                                    e.target.value = "";
                                  }}
                                />
                              </label>
                            )}
                            {uploadError && (
                              <p className="sf-error-text" role="alert">
                                {uploadError}
                              </p>
                            )}
                          </div>
                        )}

                        {error && (
                          <p className="sf-error-text" role="alert">
                            {error}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <div className="pdp-qty-row">
              <span className="sf-label">Quantity</span>
              <div className="qty">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  disabled={qty <= 1 || isOutOfStock}
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  −
                </button>
                <span aria-live="polite">{qty}</span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  disabled={qty >= 25 || isOutOfStock}
                  onClick={() => setQty((q) => Math.min(25, q + 1))}
                >
                  +
                </button>
              </div>
              <span className="pdp-subtotal">Total: {formatINR(lineTotal)}</span>
            </div>

            <div className="pdp-cta-group">
              <button
                type="button"
                className="sf-btn sf-btn--primary sf-btn--lg"
                onClick={() => validateAndAdd(false)}
                disabled={isOutOfStock || Boolean(uploadingField)}
              >
                <FaShoppingCart />{" "}
                {isOutOfStock
                  ? "Out of stock"
                  : uploadingField
                    ? "Uploading photo…"
                    : "Add to Cart"}
              </button>
              <button
                type="button"
                className="sf-btn sf-btn--dark sf-btn--lg"
                onClick={() => validateAndAdd(true)}
                disabled={isOutOfStock || Boolean(uploadingField)}
              >
                Buy Now
              </button>
            </div>

            {addedNotice && (
              <div className="sf-alert sf-alert--success" role="status">
                <span>Added to cart with your personalization.</span>
                <Link href="/cart" className="sf-alert-link">
                  View cart →
                </Link>
              </div>
            )}

            <div className="pdp-trust-grid">
              <div>
                <FaTruck />
                <span>
                  {settings.freeShippingThreshold > 0
                    ? `Free delivery on orders above ${formatINR(settings.freeShippingThreshold)}`
                    : `Standard delivery ${formatINR(settings.standardShippingFee)}`}
                </span>
              </div>
              <div>
                <FaGift />
                <span>Handcrafted in {settings.craftingLeadTime}</span>
              </div>
              <div>
                <FaShieldAlt />
                <span>{settings.codEnabled ? "UPI & COD available" : "Prepaid UPI only (no COD)"}</span>
              </div>
            </div>

            <div className="pdp-footer-links">
              <button type="button" className="sf-btn sf-btn--outline" onClick={() => router.back()}>
                <FaArrowLeft /> Back
              </button>
              <a
                href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "") || "919054344963"}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="sf-btn sf-btn--whatsapp"
              >
                <FaWhatsapp /> Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky CTA bar */}
      <div className="pdp-sticky-bar">
        <div className="pdp-sticky-price">
          <small>Total ({qty})</small>
          <strong>{formatINR(lineTotal)}</strong>
        </div>
        <button
          type="button"
          className="sf-btn sf-btn--primary"
          onClick={() => validateAndAdd(false)}
          disabled={isOutOfStock || Boolean(uploadingField)}
        >
          {isOutOfStock ? "Out of stock" : uploadingField ? "Uploading…" : "Add to Cart"}
        </button>
      </div>
    </>
  );
}
