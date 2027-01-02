import { AdminLayout } from "@/components/layout/AdminLayout";
import { useAuth } from "@/context/AuthContext";
import { useStoreSettings } from "@/context/StoreSettingsContext";
import { adminOnly } from "@/lib/adminPage";
import type { StoreSettingsData } from "@/lib/storeSettings";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";

export default function AdminSettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { refresh: refreshPublicSettings } = useStoreSettings();
  const router = useRouter();

  const [form, setForm] = useState<StoreSettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [qrError, setQrError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.role !== "admin") {
      router.replace("/");
      return;
    }

    const fetchSettings = async () => {
      setError("");
      try {
        const res = await fetch("/api/admin/settings");
        if (res.status === 401 || res.status === 403) {
          router.replace("/login");
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(json.message ?? "Could not load settings.");
          return;
        }
        setForm(json.data);
        setDirty(false);
      } catch {
        setError("Could not load settings. Please check your server connection.");
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, [authLoading, router, user]);

  const setField = <K extends keyof StoreSettingsData>(key: K, value: StoreSettingsData[K]) => {
    setSuccess("");
    setError("");
    setDirty(true);
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const uploadQr = (file: File) => {
    setQrError("");
    setSuccess("");
    if (file.size > 2 * 1024 * 1024) {
      setQrError("QR image must be 2 MB or smaller.");
      return;
    }
    setUploadingQr(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: reader.result }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          setQrError(json.message ?? "Upload failed.");
          return;
        }
        setField("upiQrUrl", json.url);
      } catch {
        setQrError("Could not upload QR image.");
      } finally {
        setUploadingQr(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.message ?? "Could not save settings.");
        return;
      }
      setForm(json.data);
      setDirty(false);
      setSuccess("Settings saved and published to the storefront.");
      await refreshPublicSettings();
    } catch {
      setError("Could not save settings. Please check your server connection.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <AdminLayout title="Settings">
        <p>Loading settings...</p>
      </AdminLayout>
    );
  }

  if (!user || user.role !== "admin") return null;

  return (
    <AdminLayout title="Settings" userRole={user.role}>
      <div className="admin-page-head">
        <div>
          <h2 className="admin-page-title">Store Settings</h2>
          <p className="admin-page-subtitle">
            Changes saved here apply live to the customer header, footer, product pages, and checkout.
          </p>
        </div>

        {form && (
          <div className="settings-status-pills">
            <span className={`settings-pill ${form.maintenanceMode ? "is-warn" : form.acceptingOrders ? "is-ok" : "is-warn"}`}>
              {form.maintenanceMode
                ? "Maintenance On"
                : form.acceptingOrders
                  ? "Accepting Orders"
                  : "Orders Paused"}
            </span>
            <span className={`settings-pill ${form.codEnabled ? "is-info" : "is-neutral"}`}>
              {form.codEnabled ? "UPI + COD" : "UPI Prepaid Only"}
            </span>
          </div>
        )}
      </div>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="admin-success" role="status">
          {success}
        </p>
      )}

      {!form ? (
        <p className="admin-empty">Settings are unavailable right now.</p>
      ) : (
        <form className="settings-layout" onSubmit={handleSave}>
          <div className="settings-grid">
            {/* Store & Contact */}
            <section className="settings-card">
              <div className="settings-card__head">
                <h3>Store &amp; Contact</h3>
                <p>Shown in your storefront header, footer, and WhatsApp reply links.</p>
              </div>

              <div className="admin-form-row">
                <label className="admin-field">
                  <span>Store Name *</span>
                  <input
                    required
                    value={form.siteName}
                    onChange={(e) => setField("siteName", e.target.value)}
                  />
                </label>
                <label className="admin-field">
                  <span>WhatsApp Number</span>
                  <input
                    value={form.whatsappNumber}
                    placeholder="919054344963"
                    onChange={(e) => setField("whatsappNumber", e.target.value)}
                  />
                  <small className="stat-hint">Include country code, digits only (e.g. 919054344963)</small>
                </label>
              </div>

              <label className="admin-field">
                <span>Tagline</span>
                <input
                  value={form.tagline}
                  placeholder="Handcrafted & personalized gifts made to order"
                  onChange={(e) => setField("tagline", e.target.value)}
                />
              </label>

              <div className="admin-form-row">
                <label className="admin-field">
                  <span>Support Email</span>
                  <input
                    type="email"
                    value={form.supportEmail}
                    placeholder="giftarticle00@gmail.com"
                    onChange={(e) => setField("supportEmail", e.target.value)}
                  />
                </label>
                <label className="admin-field">
                  <span>Support Phone</span>
                  <input
                    value={form.supportPhone}
                    placeholder="+91 90543 44963"
                    onChange={(e) => setField("supportPhone", e.target.value)}
                  />
                </label>
              </div>

              <label className="admin-field">
                <span>Instagram URL</span>
                <input
                  type="url"
                  value={form.instagramUrl}
                  placeholder="https://instagram.com/..."
                  onChange={(e) => setField("instagramUrl", e.target.value)}
                />
              </label>

              <label className="admin-field">
                <span>Studio / Pickup Address</span>
                <textarea
                  rows={2}
                  value={form.studioAddress}
                  placeholder="Full address shown in footer"
                  onChange={(e) => setField("studioAddress", e.target.value)}
                />
              </label>
            </section>

            {/* Payments */}
            <section className="settings-card">
              <div className="settings-card__head">
                <h3>Payments (UPI Prepaid)</h3>
                <p>Displayed during checkout and on the order confirmation screen.</p>
              </div>

              <div className="admin-form-row">
                <label className="admin-field">
                  <span>UPI ID</span>
                  <input
                    value={form.upiId}
                    placeholder="yourstore@upi"
                    onChange={(e) => setField("upiId", e.target.value)}
                  />
                </label>
                <label className="admin-field">
                  <span>Merchant Name</span>
                  <input
                    value={form.upiMerchantName}
                    placeholder="Gift Article Store"
                    onChange={(e) => setField("upiMerchantName", e.target.value)}
                  />
                </label>
              </div>

              <div className="admin-field">
                <span>UPI QR Code Image</span>
                <div className="settings-qr-box">
                  {form.upiQrUrl ? (
                    <img src={form.upiQrUrl} alt="UPI QR preview" className="settings-qr-img" />
                  ) : (
                    <div className="settings-qr-placeholder">No QR</div>
                  )}
                  <div className="settings-qr-actions">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => e.target.files?.[0] && uploadQr(e.target.files[0])}
                    />
                    {form.upiQrUrl && (
                      <button
                        type="button"
                        className="btn-delete-sm"
                        onClick={() => setField("upiQrUrl", "")}
                      >
                        Remove QR
                      </button>
                    )}
                    {uploadingQr && <small className="stat-hint">Uploading QR...</small>}
                    {qrError && (
                      <small className="admin-alert" role="alert">
                        {qrError}
                      </small>
                    )}
                  </div>
                </div>
              </div>

              <label className="admin-field">
                <span>UPI Payment Instructions</span>
                <textarea
                  rows={2}
                  value={form.upiPaymentNote}
                  placeholder="Instructions shown on checkout & confirmation"
                  onChange={(e) => setField("upiPaymentNote", e.target.value)}
                />
              </label>

              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={form.codEnabled}
                  onChange={(e) => setField("codEnabled", e.target.checked)}
                />
                <span className="settings-toggle__track" aria-hidden="true" />
                <span className="settings-toggle__copy">
                  <strong>Allow Cash on Delivery (COD)</strong>
                  <small>Keep off for customized gifts to require prepaid UPI.</small>
                </span>
              </label>
            </section>

            {/* Shipping & Pricing */}
            <section className="settings-card">
              <div className="settings-card__head">
                <h3>Shipping &amp; Pricing</h3>
                <p>Applied automatically on product pages, checkout, and server order totals.</p>
              </div>

              <div className="admin-form-row">
                <label className="admin-field">
                  <span>Standard Shipping Fee (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.standardShippingFee}
                    onChange={(e) => setField("standardShippingFee", Number(e.target.value))}
                  />
                </label>
                <label className="admin-field">
                  <span>Free Shipping Above (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.freeShippingThreshold}
                    onChange={(e) => setField("freeShippingThreshold", Number(e.target.value))}
                  />
                </label>
              </div>

              <div className="admin-form-row">
                <label className="admin-field">
                  <span>Minimum Order Value (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.minOrderValue}
                    onChange={(e) => setField("minOrderValue", Number(e.target.value))}
                  />
                  <small className="stat-hint">Set 0 for no minimum.</small>
                </label>
                <label className="admin-field">
                  <span>Gift Wrap Fee (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.giftWrapFee}
                    onChange={(e) => setField("giftWrapFee", Number(e.target.value))}
                  />
                  <small className="stat-hint">Set 0 for free gift wrapping.</small>
                </label>
              </div>

              <label className="admin-field">
                <span>Default Crafting Lead Time</span>
                <input
                  value={form.craftingLeadTime}
                  placeholder="3-5 business days"
                  onChange={(e) => setField("craftingLeadTime", e.target.value)}
                />
              </label>
            </section>

            {/* Site Status, Banner & Alerts */}
            <section className="settings-card">
              <div className="settings-card__head">
                <h3>Storefront Status &amp; Alerts</h3>
                <p>Control announcement banners, new orders, maintenance mode, and alerts.</p>
              </div>

              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={form.announcementEnabled}
                  onChange={(e) => setField("announcementEnabled", e.target.checked)}
                />
                <span className="settings-toggle__track" aria-hidden="true" />
                <span className="settings-toggle__copy">
                  <strong>Show announcement banner</strong>
                  <small>Displays a top bar on every customer-facing page.</small>
                </span>
              </label>

              {form.announcementEnabled && (
                <label className="admin-field">
                  <span>Announcement Text</span>
                  <input
                    maxLength={300}
                    value={form.announcementText}
                    placeholder="Festive rush: order 5 days early for guaranteed delivery!"
                    onChange={(e) => setField("announcementText", e.target.value)}
                  />
                </label>
              )}

              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={form.acceptingOrders}
                  onChange={(e) => setField("acceptingOrders", e.target.checked)}
                />
                <span className="settings-toggle__track" aria-hidden="true" />
                <span className="settings-toggle__copy">
                  <strong>Accepting new orders</strong>
                  <small>Turn off to temporarily pause checkout without hiding products.</small>
                </span>
              </label>

              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={form.maintenanceMode}
                  onChange={(e) => setField("maintenanceMode", e.target.checked)}
                />
                <span className="settings-toggle__track" aria-hidden="true" />
                <span className="settings-toggle__copy">
                  <strong>Maintenance mode</strong>
                  <small>Shows a temporary pause screen to visitors (admin pages stay open).</small>
                </span>
              </label>

              {form.maintenanceMode && (
                <label className="admin-field">
                  <span>Maintenance Message</span>
                  <textarea
                    rows={2}
                    value={form.maintenanceMessage}
                    placeholder="We'll be back shortly!"
                    onChange={(e) => setField("maintenanceMessage", e.target.value)}
                  />
                </label>
              )}

              <label className="admin-field">
                <span>Inquiry Notification Email (private)</span>
                <input
                  type="email"
                  value={form.notificationEmail}
                  placeholder="Defaults to EMAIL_USER from .env if empty"
                  onChange={(e) => setField("notificationEmail", e.target.value)}
                />
              </label>
            </section>
          </div>

          <div className="settings-save-bar">
            <div className="settings-save-bar__meta">
              {dirty ? (
                <span className="settings-dirty-dot">You have unsaved changes</span>
              ) : form.updatedAt ? (
                <span>Last updated: {new Date(form.updatedAt).toLocaleString("en-IN")}</span>
              ) : (
                <span>Using default values until saved</span>
              )}
              <small>
                Keep secrets (DB password, JWT secret, SMTP password, API keys) in <code>.env</code>.
              </small>
            </div>
            <button
              type="submit"
              className="btn-add settings-save-btn"
              disabled={saving || uploadingQr}
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </AdminLayout>
  );
};

export const getServerSideProps = adminOnly;
