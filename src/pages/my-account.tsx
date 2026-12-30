import { useAuth } from "@/context/AuthContext";
import { fetchLocationFromPincode } from "@/utils/locationApi";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import {
  FaBoxOpen,
  FaCheckCircle,
  FaEnvelope,
  FaShoppingCart,
  FaSignOutAlt,
  FaUserCircle,
} from "react-icons/fa";

interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  contactNo: string;
  isVerified: boolean;
  address: string;
  landmark: string;
  pinCode: string;
  city: string;
  state: string;
  country: string;
}

const EMPTY_FORM: ProfileForm = {
  firstName: "",
  lastName: "",
  email: "",
  contactNo: "",
  isVerified: false,
  address: "",
  landmark: "",
  pinCode: "",
  city: "",
  state: "",
  country: "India",
};

export default function MyAccount() {
  const router = useRouter();
  const { user, loading: authLoading, logout, refreshUser } = useAuth();

  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pinLoading, setPinLoading] = useState(false);
  const [pinHint, setPinHint] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;
    fetch("/api/account/profile", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load your account details.");
        return res.json();
      })
      .then(({ profile }) => {
        if (!active || !profile) return;
        const nameParts = (profile.name || "").trim().split(" ");
        setForm({
          firstName: profile.firstName || nameParts[0] || "",
          lastName: profile.lastName || nameParts.slice(1).join(" ") || "",
          email: profile.email || "",
          contactNo: profile.contactNo || "",
          isVerified: Boolean(profile.isVerified),
          address: profile.address || "",
          landmark: profile.landmark || "",
          pinCode: profile.pinCode || "",
          city: profile.city || "",
          state: profile.state || "",
          country: profile.country || "India",
        });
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

  const setField = (key: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSuccess("");
  };

  const handlePinLookup = async (pin: string) => {
    if (!/^\d{6}$/.test(pin)) return;
    setPinLoading(true);
    setPinHint("");
    try {
      const loc = await fetchLocationFromPincode(pin);
      setForm((prev) => ({
        ...prev,
        city: loc.district,
        state: loc.state,
        country: loc.country || "India",
      }));
      setPinHint(`Auto-filled: ${loc.district}, ${loc.state}`);
    } catch {
      setPinHint("Could not find PIN code. Enter City & State manually.");
    } finally {
      setPinLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.pinCode && !/^\d{6}$/.test(form.pinCode)) {
      return setError("Enter a valid 6-digit Indian PIN code.");
    }

    setSaving(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          address: form.address,
          landmark: form.landmark,
          pinCode: form.pinCode,
          city: form.city,
          state: form.state,
          country: form.country || "India",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not save profile.");
      setSuccess("Profile and default delivery address saved!");
      await refreshUser();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  if (authLoading || loading) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">Loading your account…</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="sf-container">
        <div className="sf-state-card">
          <h1>My Account</h1>
          <p>Log in to manage your profile and saved delivery address.</p>
          <Link href="/login?redirect=/my-account" className="sf-btn sf-btn--primary">
            Log in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>My Account | Gift Article</title>
      </Head>

      <div className="sf-container">
        <div className="sf-page-header">
          <h1 className="beautiful-title">My Account</h1>
          <p>Manage your contact details and default India delivery address for faster checkout.</p>
        </div>

        <div className="acc-grid">
          <aside className="sf-card acc-sidebar">
            <div className="acc-avatar-row">
              <FaUserCircle size={48} className="acc-avatar" />
              <div>
                <strong>{user.name || "Valued Customer"}</strong>
                <span>{form.email || user.email}</span>
                {form.contactNo && (
                  <span className="acc-phone">
                    +91 {form.contactNo}{" "}
                    {form.isVerified && (
                      <span className="acc-verified">
                        <FaCheckCircle /> Verified
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>

            <nav className="acc-links" aria-label="Account navigation">
              <Link href="/my-orders" className="acc-link">
                <FaBoxOpen /> My Orders
              </Link>
              <Link href="/cart" className="acc-link">
                <FaShoppingCart /> Shopping Cart
              </Link>
              <Link href="/inquiry-form" className="acc-link">
                <FaEnvelope /> Custom Gift Inquiry
              </Link>
              <button type="button" className="acc-link acc-link--logout" onClick={handleLogout}>
                <FaSignOutAlt /> Log out
              </button>
            </nav>
          </aside>

          <form className="sf-card acc-form" onSubmit={handleSave}>
            <h2 className="sf-card-title">Personal &amp; Delivery Details</h2>

            {error && (
              <div className="sf-alert sf-alert--error" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div className="sf-alert sf-alert--success" role="status">
                {success}
              </div>
            )}

            <div className="sf-form-grid">
              <div className="sf-field">
                <label htmlFor="acc-first" className="sf-label">
                  First Name
                </label>
                <input
                  id="acc-first"
                  className="sf-input"
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setField("firstName", e.target.value)}
                />
              </div>

              <div className="sf-field">
                <label htmlFor="acc-last" className="sf-label">
                  Last Name
                </label>
                <input
                  id="acc-last"
                  className="sf-input"
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setField("lastName", e.target.value)}
                />
              </div>

              <div className="sf-field">
                <label htmlFor="acc-email" className="sf-label">
                  Email (Account Login)
                </label>
                <input
                  id="acc-email"
                  className="sf-input"
                  type="email"
                  value={form.email}
                  disabled
                />
              </div>

              <div className="sf-field">
                <label htmlFor="acc-phone" className="sf-label">
                  Registered Mobile
                </label>
                <input
                  id="acc-phone"
                  className="sf-input"
                  type="text"
                  value={form.contactNo ? `+91 ${form.contactNo}` : "Not added"}
                  disabled
                />
              </div>

              <div className="sf-field sf-field--full">
                <label htmlFor="acc-address" className="sf-label">
                  Default Delivery Address
                </label>
                <textarea
                  id="acc-address"
                  className="sf-textarea"
                  rows={2}
                  placeholder="House / Flat, Society / Building, Road, Area"
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                />
              </div>

              <div className="sf-field">
                <label htmlFor="acc-landmark" className="sf-label">
                  Landmark
                </label>
                <input
                  id="acc-landmark"
                  className="sf-input"
                  type="text"
                  value={form.landmark}
                  onChange={(e) => setField("landmark", e.target.value)}
                />
              </div>

              <div className="sf-field">
                <label htmlFor="acc-pin" className="sf-label">
                  PIN Code
                </label>
                <div className="sf-inline-input">
                  <input
                    id="acc-pin"
                    className="sf-input"
                    type="text"
                    inputMode="numeric"
                    placeholder="6-digit PIN"
                    value={form.pinCode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                      setField("pinCode", val);
                      if (val.length === 6) handlePinLookup(val);
                    }}
                  />
                  <button
                    type="button"
                    className="sf-btn sf-btn--outline sf-btn--sm"
                    disabled={pinLoading || form.pinCode.length !== 6}
                    onClick={() => handlePinLookup(form.pinCode)}
                  >
                    {pinLoading ? "…" : "Auto-fill"}
                  </button>
                </div>
                {pinHint && <span className="sf-field-hint">{pinHint}</span>}
              </div>

              <div className="sf-field">
                <label htmlFor="acc-city" className="sf-label">
                  City / District
                </label>
                <input
                  id="acc-city"
                  className="sf-input"
                  type="text"
                  value={form.city}
                  onChange={(e) => setField("city", e.target.value)}
                />
              </div>

              <div className="sf-field">
                <label htmlFor="acc-state" className="sf-label">
                  State
                </label>
                <input
                  id="acc-state"
                  className="sf-input"
                  type="text"
                  value={form.state}
                  onChange={(e) => setField("state", e.target.value)}
                />
              </div>
            </div>

            <div className="acc-form-actions">
              <button type="submit" className="sf-btn sf-btn--primary sf-btn--lg" disabled={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}