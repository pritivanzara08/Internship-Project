import { sendOtp, verifyOtp } from "@/utils/otpApi";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useState } from "react";
import Swal from "sweetalert2";

const Signup: React.FC = () => {
  const router = useRouter();

  // ============================================
  // CUSTOMER INFORMATION
  // ============================================

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");

  // Keeping these because your backend already uses them
  const [address] = useState("");
  const [landmark] = useState("");
  const [city] = useState("");
  const [state] = useState("");
  const [pinCode] = useState("");
  const [country] = useState("India");

  // ============================================
  // MOBILE / OTP
  // ============================================

  const [contactNo, setContactNo] = useState("");
  const [otp, setOtp] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // ============================================
  // PASSWORD
  // ============================================

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // ============================================
  // GENERAL
  // ============================================

  const [agreement, setAgreement] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // ============================================
  // VALIDATION
  // ============================================

  const validateContactNo = (number: string) => {
    return /^[6-9]\d{9}$/.test(number);
  };

  const validateEmail = (emailAddress: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAddress);
  };

  const validateName = (name: string) => {
    return /^[A-Za-z ]{2,30}$/.test(name.trim());
  };

  const getPasswordStrength = (pw: string) => {
    let score = 0;

    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw)) score++;
    if (/[0-9]/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const labels = [
      "Too weak",
      "Weak",
      "Okay",
      "Strong",
      "Very strong",
    ];

    return {
      score,
      label: labels[score] || "Too weak",
    };
  };

  // ============================================
  // SEND OTP
  // ============================================

  const handleSendPhoneOtp = async () => {
    setError("");

    if (!validateContactNo(contactNo)) {
      setError(
        "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9."
      );
      return;
    }

    if (isPhoneVerified) return;

    setSendingOtp(true);

    try {
      await sendOtp(contactNo);

      setOtpSent(true);

      Swal.fire({
        icon: "success",
        title: "OTP Sent",
        text: `OTP has been sent to +91 ${contactNo}.`,
        confirmButtonColor: "#ff5434",
      });
    } catch (error: any) {
      Swal.fire({
        icon: "error",
        title: "OTP Failed",
        text:
          error?.message ||
          "We could not send the OTP. Please try again.",
        confirmButtonColor: "#ff5434",
      });
    } finally {
      setSendingOtp(false);
    }
  };

  // ============================================
  // VERIFY OTP
  // ============================================

  const handleVerifyPhoneOtp = async () => {
    setError("");

    if (!otp) {
      setError("Please enter the OTP sent to your mobile number.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setVerifyingOtp(true);

    try {
      await verifyOtp(contactNo, otp);

      setIsPhoneVerified(true);
      setOtpSent(false);
      setOtp("");

      Swal.fire({
        icon: "success",
        title: "Mobile Verified",
        text: "Your mobile number has been verified successfully.",
        confirmButtonColor: "#ff5434",
      });
    } catch (error: any) {
      Swal.fire({
        icon: "error",
        title: "Invalid OTP",
        text:
          error?.message ||
          "The OTP you entered is incorrect.",
        confirmButtonColor: "#ff5434",
      });
    } finally {
      setVerifyingOtp(false);
    }
  };

  // ============================================
  // CHANGE MOBILE NUMBER
  // ============================================

  const handleChangeNumber = () => {
    setIsPhoneVerified(false);
    setOtpSent(false);
    setOtp("");
    setError("");
  };

  // ============================================
  // SIGNUP
  // ============================================

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    setError("");

    if (!isPhoneVerified) {
      setError("Please verify your mobile number first.");
      return;
    }

    if (!validateName(firstName)) {
      setError(
        "Please enter a valid first name with at least 2 letters."
      );
      return;
    }

    if (!validateName(lastName)) {
      setError(
        "Please enter a valid last name with at least 2 letters."
      );
      return;
    }

    if (!validateEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError(
        "Password must contain at least one uppercase letter."
      );
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError("Password must contain at least one number.");
      return;
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
      setError(
        "Password must contain at least one special character."
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }

    if (!agreement) {
      setError(
        "Please agree to the Terms and Conditions before creating your account."
      );
      return;
    }

    const payload = {
      email: email.trim().toLowerCase(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      address,
      landmark,
      city,
      state,
      pinCode,
      country,
      contactNo,
      dob,
    };

    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data?.message || "Signup failed.");
        return;
      }

      await Swal.fire({
        icon: "success",
        title: "Account Created!",
        text: "Your Gift Article account has been created successfully.",
        confirmButtonColor: "#ff5434",
      });

      router.push("/login");
    } catch (err: any) {
      setError(
        err?.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ============================================
  // UI
  // ============================================

  return (
    <div className="signup-wrapper">
      <div className="signup-container">

        <h2>Create Your Account</h2>

        {/* STEP INDICATOR */}

        <div className="signup-progress">
          <div
            className={`progress-step ${
              !isPhoneVerified ? "active" : "completed"
            }`}
          >
            <span>{isPhoneVerified ? "✓" : "1"}</span>
            <p>Verify Mobile</p>
          </div>

          <div
            className={`progress-line ${
              isPhoneVerified ? "completed" : ""
            }`}
          />

          <div
            className={`progress-step ${
              isPhoneVerified ? "active" : ""
            }`}
          >
            <span>2</span>
            <p>Account Details</p>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <form
          onSubmit={handleSignup}
          className="signup-form"
          noValidate
        >

          {/* ====================================
              STEP 1 - MOBILE VERIFICATION
          ==================================== */}

          {!isPhoneVerified && (
            <div className="verification-section">

              <div className="section-heading">
                <h3>Verify your mobile</h3>

                <p>
                  We'll send a 6-digit OTP to verify your
                  mobile number.
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="contactNo">
                  Mobile Number
                </label>

                <div className="phone-input-wrapper">

                  <div className="country-code">
                    🇮🇳 +91
                  </div>

                  <input
                    id="contactNo"
                    type="tel"
                    inputMode="numeric"
                    placeholder="9876543210"
                    value={contactNo}
                    onChange={(e) => {
                      const value = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10);

                      setContactNo(value);
                      setError("");
                    }}
                    maxLength={10}
                    autoComplete="tel"
                  />

                </div>

                <small className="field-hint">
                  Enter your 10-digit Indian mobile number.
                </small>
              </div>

              <button
                type="button"
                className="send-otp-button"
                onClick={handleSendPhoneOtp}
                disabled={
                  sendingOtp ||
                  contactNo.length !== 10
                }
              >
                {sendingOtp
                  ? "Sending OTP..."
                  : otpSent
                  ? "Resend OTP"
                  : "Send OTP"}
              </button>

              {otpSent && (
                <div className="otp-section">

                  <div className="otp-message">
                    OTP sent to{" "}
                    <strong>
                      +91 {contactNo}
                    </strong>
                  </div>

                  <div className="otp-input-group">

                    <input
                      id="otp-input"
                      className="otp-input"
                      type="text"
                      inputMode="numeric"
                      placeholder="••••••"
                      value={otp}
                      onChange={(e) => {
                        const value = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6);

                        setOtp(value);
                        setError("");
                      }}
                      maxLength={6}
                      autoComplete="one-time-code"
                    />

                    <button
                      type="button"
                      className="verify-otp-button"
                      onClick={handleVerifyPhoneOtp}
                      disabled={
                        verifyingOtp ||
                        otp.length !== 6
                      }
                    >
                      {verifyingOtp
                        ? "Verifying..."
                        : "Verify OTP"}
                    </button>

                  </div>

                  <button
                    type="button"
                    className="change-number-btn"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                    }}
                  >
                    Change mobile number
                  </button>

                </div>
              )}
            </div>
          )}

          {/* ====================================
              STEP 2 - ACCOUNT DETAILS
          ==================================== */}

          {isPhoneVerified && (
            <>
              <div className="verified-mobile">

                <div>
                  <span className="verified-icon">
                    ✓
                  </span>

                  <div>
                    <strong>
                      +91 {contactNo}
                    </strong>

                    <p>Mobile number verified</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleChangeNumber}
                >
                  Change
                </button>

              </div>

              <div className="section-heading account-heading">
                <h3>Account Details</h3>

                <p>
                  Enter your information to complete your
                  Gift Article account.
                </p>
              </div>

              {/* NAME */}

              <div className="name-fields">

                <div className="form-group">
                  <label htmlFor="firstName">
                    First Name
                  </label>

                  <input
                    id="firstName"
                    type="text"
                    placeholder="First name"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setError("");
                    }}
                    autoComplete="given-name"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="lastName">
                    Last Name
                  </label>

                  <input
                    id="lastName"
                    type="text"
                    placeholder="Last name"
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      setError("");
                    }}
                    autoComplete="family-name"
                    required
                  />
                </div>

              </div>

              {/* EMAIL */}

              <div className="form-group">
                <label htmlFor="email">
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="example@gmail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  autoComplete="email"
                  required
                />
              </div>

              {/* DOB */}

              <div className="form-group">
                <label htmlFor="dob">
                  Date of Birth
                  <span className="optional-text">
                    {" "} (Optional)
                  </span>
                </label>

                <input
                  id="dob"
                  type="date"
                  value={dob}
                  onChange={(e) =>
                    setDob(e.target.value)
                  }
                />
              </div>

              {/* PASSWORD */}

              <div className="form-group">
                <label htmlFor="password">
                  Password
                </label>

                <div className="password-input-wrapper">

                  <input
                    id="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowPassword(
                        (current) => !current
                      )
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>

                </div>

                {password && (
                  <div className="pwd-meter">

                    <div className="meter-track">
                      <div
                        className={`meter-bar m-${
                          getPasswordStrength(password)
                            .score
                        }`}
                      />
                    </div>

                    <div className="meter-label">
                      Password strength:{" "}
                      <strong>
                        {
                          getPasswordStrength(password)
                            .label
                        }
                      </strong>
                    </div>

                  </div>
                )}

                <small className="field-hint">
                  Use 8+ characters with uppercase,
                  number and special character.
                </small>
              </div>

              {/* CONFIRM PASSWORD */}

              <div className="form-group">
                <label htmlFor="confirmPassword">
                  Confirm Password
                </label>

                <div className="password-input-wrapper">

                  <input
                    id="confirmPassword"
                    type={
                      showConfirmPassword
                        ? "text"
                        : "password"
                    }
                    placeholder="Enter password again"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(
                        e.target.value
                      );
                      setError("");
                    }}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(
                        (current) => !current
                      )
                    }
                  >
                    {showConfirmPassword
                      ? "Hide"
                      : "Show"}
                  </button>

                </div>

                {confirmPassword &&
                  password !== confirmPassword && (
                    <small className="password-error">
                      Passwords do not match.
                    </small>
                  )}

                {confirmPassword &&
                  password === confirmPassword && (
                    <small className="password-match">
                      ✓ Passwords match
                    </small>
                  )}
              </div>

              {/* TERMS */}

              <div className="terms-container">

                <input
                  id="agreement"
                  type="checkbox"
                  checked={agreement}
                  onChange={(e) => {
                    setAgreement(e.target.checked);
                    setError("");
                  }}
                />

                <label htmlFor="agreement">
                  I agree to the{" "}
                  <Link href="/terms">
                    Terms & Conditions
                  </Link>
                  .
                </label>

              </div>

              {/* CREATE ACCOUNT */}

              <button
                type="submit"
                className="primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? "Creating Account..."
                  : "Create Account"}
              </button>
            </>
          )}

        </form>

        <div className="auth-switch">
          Already have an account?
          <Link href="/login">
            Log In
          </Link>
        </div>

      </div>
    </div>
  );
};

export default Signup;