import React, { useState } from "react";
import { FaCheckCircle, FaWhatsapp } from "react-icons/fa";

const OCCASIONS = [
  "Birthday Gift",
  "Anniversary Gift",
  "Wedding / Return Gifts",
  "Festive / Diwali Hamper",
  "Corporate / Bulk Order",
  "Custom Photo Frame / LED",
  "Other",
];

export default function InquiryFormPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [occasion, setOccasion] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const cleanMobile = mobile.replace(/\D/g, "");
    if (fullName.trim().length < 2) {
      return setError("Please enter your full name.");
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      return setError("Enter a valid 10-digit Indian mobile number.");
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    if (message.trim().length < 5) {
      return setError("Please share a few details about what you need.");
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          mobile: cleanMobile,
          occasion,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || "Could not send inquiry.");

      setSuccessMsg(
        data?.message || "Thank you! We received your inquiry and will reach out shortly.",
      );
      setFullName("");
      setEmail("");
      setMobile("");
      setOccasion("");
      setMessage("");
    } catch (err) {
      setError((err as Error).message || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const waHref = `https://wa.me/919054344963?text=${encodeURIComponent(
    `Hi Gift Article! I'm inquiring about ${occasion || "a custom gift"}.${message ? ` Details: ${message}` : ""}`,
  )}`;

  return (
    <div id="inquiry-form" className="inquiry-form-container">
      <form className="inquiry-form sf-inquiry-card" onSubmit={handleSubmit} noValidate>
        <h2 className="beautiful-title">Get in Touch</h2>
        <p className="sf-inquiry-sub">
          Need a bulk hamper, custom design, or urgent delivery? Send us your requirement and
          we&apos;ll reply quickly.
        </p>

        {error && (
          <div className="sf-alert sf-alert--error" role="alert">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="sf-alert sf-alert--success" role="status">
            <FaCheckCircle /> <span>{successMsg}</span>
          </div>
        )}

        <div className="sf-form-grid">
          <div className="sf-field">
            <label htmlFor="fullName" className="sf-label">
              Full Name <span className="sf-req">*</span>
            </label>
            <input
              type="text"
              id="fullName"
              name="fullName"
              className="sf-input"
              placeholder="Your name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="sf-field">
            <label htmlFor="mobile" className="sf-label">
              Mobile Number (+91) <span className="sf-req">*</span>
            </label>
            <input
              type="tel"
              id="mobile"
              name="mobile"
              inputMode="numeric"
              className="sf-input"
              placeholder="10-digit mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
              required
            />
          </div>

          <div className="sf-field">
            <label htmlFor="email" className="sf-label">
              Email (optional)
            </label>
            <input
              type="email"
              id="email"
              name="email"
              className="sf-input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="sf-field">
            <label htmlFor="occasion" className="sf-label">
              Occasion
            </label>
            <select
              id="occasion"
              name="occasion"
              className="sf-select"
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
            >
              <option value="">Select occasion</option>
              {OCCASIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="sf-field sf-field--full">
            <label htmlFor="message" className="sf-label">
              Tell us about your gift <span className="sf-req">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              className="sf-textarea"
              rows={4}
              placeholder="Quantity, budget, preferred colors, delivery date & city…"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="sf-inquiry-actions">
          <button type="submit" className="sf-btn sf-btn--primary sf-btn--lg" disabled={submitting}>
            {submitting ? "Sending…" : "Submit Inquiry"}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="sf-btn sf-btn--whatsapp sf-btn--lg"
          >
            <FaWhatsapp /> Chat on WhatsApp
          </a>
        </div>
      </form>
    </div>
  );
}