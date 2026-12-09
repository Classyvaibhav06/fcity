// frontend/src/pages/AdminForgotPasswordPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import "../styles/global.css";

export default function AdminForgotPasswordPage() {
  const navigate = useNavigate();
  const { forgotAdminPassword, resetAdminPassword } = useAdminAuth();

  const [step, setStep] = useState(1); // 1: Enter phone/email, 2: Enter OTP & new password
  const [method, setMethod] = useState(""); // "sms" or "email"
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [darkMode, setDarkMode] = useState(
    document.body.classList.contains("dark")
  );

  useEffect(() => {
    document.body.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (!phone && !email) {
        setError("Please enter phone or email");
        return;
      }

      const result = await forgotAdminPassword(phone || null, email || null);
      if (result.success) {
        setMethod(result.data.method);
        setSessionId(result.data.sessionId || "");
        setStep(2);
        setMessage(result.data.message || "OTP sent successfully");
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpAndReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (!otp) {
        setError("Please enter OTP");
        return;
      }

      if (!newPassword || !confirmPassword) {
        setError("Please enter new password and confirmation");
        return;
      }

      if (newPassword.length < 6) {
        setError("Password must be at least 6 characters");
        return;
      }

      if (newPassword !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      const payload = {
        method,
        newPassword,
        otp,
      };

      if (method === "sms") {
        payload.phone = phone;
        payload.sessionId = sessionId;
      } else {
        payload.email = email;
      }

      const result = await resetAdminPassword(payload);
      if (result.success) {
        setMessage("Password reset successful! Redirecting to login...");
        setTimeout(() => {
          navigate("/admin-login");
        }, 2000);
      } else {
        setError(result.error);
      }
    } catch (err) {
      console.error(err);
      setError("Password reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-forgot-password-page auth-container">
      <button className="back-btn" onClick={() => navigate("/admin-login")}>
        ← Back
      </button>
      <button
        className="dark-toggle"
        type="button"
        aria-label="Toggle dark mode"
        onClick={() => setDarkMode(!darkMode)}
      >
        {darkMode ? "☀️" : "🌙"}
      </button>

      <div className="auth-box admin-auth-box">
        <div className="logo-auth">
          <img src="/imgs/logo-DME2.png" alt="Daily Mind Education" />
        </div>

        <span className="admin-pill">Admin recovery</span>
        <h2>Reset admin password</h2>
        <p className="auth-subtitle">
          {step === 1
            ? "Enter your phone or email to receive a reset OTP"
            : "Enter the OTP and choose a new password"}
        </p>

        {step === 1 ? (
          <form onSubmit={handleRequestOtp}>
            <div className="input-group">
              <label htmlFor="admin-reset-phone">Phone Number</label>
              <input
                id="admin-reset-phone"
                type="tel"
                placeholder="Enter your phone number"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setEmail("");
                }}
                autoComplete="tel"
              />
            </div>

            <div className="auth-or">OR</div>

            <div className="input-group">
              <label htmlFor="admin-reset-email">Email Address</label>
              <input
                id="admin-reset-email"
                type="email"
                placeholder="Enter your email address"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setPhone("");
                }}
                autoComplete="email"
              />
            </div>

            <button type="submit" className="auth-button" disabled={loading || (!phone && !email)}>
              {loading ? "Sending OTP…" : "Send Reset OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtpAndReset}>
            <div className="input-group">
              <label htmlFor="admin-reset-otp">Verification Code</label>
              <input
                id="admin-reset-otp"
                type="text"
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength="6"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
              />
            </div>

            <div className="input-group">
              <label htmlFor="admin-reset-password">New Password</label>
              <input
                id="admin-reset-password"
                type="password"
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength="6"
                autoComplete="new-password"
              />
            </div>

            <div className="input-group">
              <label htmlFor="admin-reset-confirm">Confirm Password</label>
              <input
                id="admin-reset-confirm"
                type="password"
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength="6"
                autoComplete="new-password"
              />
            </div>

            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? "Resetting…" : "Reset Password"}
            </button>

            <div className="auth-secondary-actions">
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setStep(1);
                  setOtp("");
                  setNewPassword("");
                  setConfirmPassword("");
                  setError("");
                  setMessage("");
                }}
              >
                ← Back
              </button>
            </div>
          </form>
        )}

        {error && <div className="form-message error" role="alert">{error}</div>}
        {message && <div className="form-message success" role="status">{message}</div>}

        <div className="auth-footer admin-links">
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate("/admin-login")}
          >
            Back to admin login
          </button>
        </div>
      </div>

      {loading && (
        <div className="spinner-overlay">
          <div className="spinner" role="progressbar" aria-label="Loading"></div>
        </div>
      )}
    </div>
  );
}
