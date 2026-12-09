// // // frontend/src/pages/AdminLoginPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "../context/AdminAuthContext";
import "../styles/global.css";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { adminLogin } = useAdminAuth();

  const [darkMode, setDarkMode] = useState(
    document.body.classList.contains("dark")
  );
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    phone: "",
    password: "",
  });

  useEffect(() => {
    document.body.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const handleChange = (e) => {
    if (e.target.name === "phone") {
      // Only allow digits and limit to 10 characters
      const value = e.target.value.replace(/\D/g, "").slice(0, 10);
      setFormData({ ...formData, phone: value });
    } else {
      setFormData({ ...formData, [e.target.name]: e.target.value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.phone || formData.phone.length !== 10) {
      alert("Please enter a valid 10-digit phone number");
      return;
    }

    if (!formData.password) {
      alert("Please enter your password");
      return;
    }

    setIsLoading(true);
    const result = await adminLogin(formData);
    setIsLoading(false);

    if (result.success) {
      navigate("/admin-dashboard");
    } else {
      alert(result.error || "Invalid credentials.");
    }
  };

  return (
    <div className="admin-login-page auth-container">
      <button className="back-btn" onClick={() => navigate("/")}>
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

        <span className="admin-pill">Admin access</span>
        <h2>Daily Mind Education</h2>
        <p className="auth-subtitle">Sign in with your admin credentials</p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="admin-phone">Phone Number</label>
            <input
              id="admin-phone"
              type="tel"
              name="phone"
              placeholder="Enter 10-digit phone number"
              required
              value={formData.phone}
              onChange={handleChange}
              autoComplete="tel"
            />
          </div>

          <div className="input-group">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              name="password"
              placeholder="Enter your password"
              required
              value={formData.password}
              onChange={handleChange}
              autoComplete="current-password"
            />
          </div>

          <button type="submit" className="auth-button" disabled={isLoading}>
            {isLoading ? "Logging in…" : "Login"}
          </button>
        </form>

        <div className="auth-footer admin-links">
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate("/admin-register")}
          >
            Register as admin
          </button>
          <span className="link-dot">•</span>
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate("/admin-forgot-password")}
          >
            Forgot password?
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="spinner-overlay">
          <div className="spinner"></div>
        </div>
      )}
    </div>
  );
}
