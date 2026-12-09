// // frontend/src/pages/AdminRegisterPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import '../styles/global.css';

export default function AdminRegisterPage() {
  const navigate = useNavigate();
  const { admin, adminRegister, sendAdminOtp } = useAdminAuth();

  const [step, setStep] = useState(1);
  const [otpMethod, setOtpMethod] = useState('sms'); // 'sms' or 'email'
  const [formData, setFormData] = useState({
    fullName: '',
    username: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [otpData, setOtpData] = useState({
    sessionId: '',
    otp: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [darkMode, setDarkMode] = useState(
    document.body.classList.contains('dark')
  );

  useEffect(() => {
    if (admin) {
      navigate('/admin-dashboard');
    }
  }, [admin, navigate]);

  useEffect(() => {
    document.body.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setMessage('');
  };

  const handleOtpChange = (e) => {
    setOtpData({ ...otpData, [e.target.name]: e.target.value });
    setMessage('');
  };

  const handleResendOtp = async () => {
    if (!validateForm()) return;
    setIsLoading(true);
    setMessage('');

    const payload = {
      fullName: formData.fullName,
      username: formData.username,
      method: otpMethod
    };

    if (otpMethod === 'sms') {
      payload.phone = formData.phone;
    } else {
      payload.email = formData.email;
    }

    const result = await sendAdminOtp(payload);
    if (result.success) {
      if (otpMethod === 'sms') {
        setOtpData(prev => ({ ...prev, sessionId: result.data.sessionId }));
        setMessage('SMS OTP resent successfully! Please check your phone.');
      } else {
        setMessage('Email OTP resent successfully! Please check your email.');
      }
    } else {
      setMessage(result.error);
    }
    setIsLoading(false);
  };

  const validateForm = () => {
    if (!formData.fullName || !formData.username || !formData.password) {
      setMessage('Full name, username, and password are required');
      return false;
    }

    if (otpMethod === 'sms' && !formData.phone) {
      setMessage('Phone number is required for SMS OTP');
      return false;
    }
    if (otpMethod === 'email' && !formData.email) {
      setMessage('Email is required for Email OTP');
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setMessage('Passwords do not match');
      return false;
    }
    if (formData.password.length < 6) {
      setMessage('Password must be at least 6 characters long');
      return false;
    }
    if (formData.username.length < 3) {
      setMessage('Username must be at least 3 characters long');
      return false;
    }

    if (formData.phone) {
      const phoneRegex = /^[6-9]\d{9}$/;
      if (!phoneRegex.test(formData.phone)) {
        setMessage('Please enter a valid 10-digit phone number');
        return false;
      }
    }

    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      setMessage('Please enter a valid email address');
      return false;
    }
    return true;
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    setMessage('');

    const payload = {
      fullName: formData.fullName,
      username: formData.username,
      method: otpMethod
    };

    if (otpMethod === 'sms') {
      payload.phone = formData.phone;
    } else {
      payload.email = formData.email;
    }

    const result = await sendAdminOtp(payload);
    if (result.success) {
      if (otpMethod === 'sms') {
        setOtpData({ ...otpData, sessionId: result.data.sessionId });
        setMessage('SMS OTP sent successfully! Please check your phone.');
      } else {
        setMessage('Email OTP sent successfully! Please check your email.');
      }
      setStep(2);
    } else {
      setMessage(result.error);
    }
    setIsLoading(false);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpData.otp) {
      setMessage(`Please enter the ${otpMethod.toUpperCase()} OTP`);
      return;
    }

    if (otpMethod === 'sms' && !otpData.sessionId) {
      setMessage('Session ID missing. Please request a new OTP.');
      return;
    }

    setIsLoading(true);
    setMessage('');

    const payload = {
      fullName: formData.fullName,
      username: formData.username,
      password: formData.password,
      method: otpMethod,
      otp: otpData.otp
    };

    if (otpMethod === 'sms') {
      payload.phone = formData.phone;
      payload.sessionId = otpData.sessionId;
    } else {
      payload.email = formData.email;
    }

    console.log('[AdminRegister] Verifying OTP with payload:', { ...payload, otp: '***', password: '***' });

    const result = await adminRegister(payload);
    if (result.success) {
      setMessage('Admin registration successful! Redirecting to dashboard...');
      setTimeout(() => {
        navigate('/admin-dashboard');
      }, 2000);
    } else {
      setMessage(result.error || 'Registration failed. Please try again.');
    }
    setIsLoading(false);
  };

  const goBack = () => {
    if (step === 2) {
      setStep(1);
      setMessage('');
    } else {
      navigate('/admin-login');
    }
  };

  return (
    <div className="admin-register-page auth-container">
      <button className="back-btn" onClick={goBack}>
        ← Back
      </button>
      <button
        className="dark-toggle"
        type="button"
        aria-label="Toggle dark mode"
        onClick={() => setDarkMode(!darkMode)}
      >
        {darkMode ? '☀️' : '🌙'}
      </button>

      <div className="auth-box admin-auth-box">
        <div className="logo-auth">
          <img src="/imgs/logo-DME2.png" alt="Daily Mind Education" />
        </div>

        <span className="admin-pill">Admin setup</span>
        <h2>Create admin account</h2>
        <p className="auth-subtitle">
          {step === 1
            ? 'Register a new administrator for Daily Mind Education'
            : `Verify your ${otpMethod === 'sms' ? 'phone number' : 'email address'}`}
        </p>

        {step === 1 ? (
          <form onSubmit={handleSendOtp}>
            <div className="input-group">
              <label htmlFor="admin-fullname">Full Name</label>
              <input
                id="admin-fullname"
                type="text"
                name="fullName"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={handleChange}
                required
                disabled={isLoading}
                autoComplete="name"
              />
            </div>

            <div className="input-group">
              <label htmlFor="admin-username">Username</label>
              <input
                id="admin-username"
                type="text"
                name="username"
                placeholder="Choose a username"
                value={formData.username}
                onChange={handleChange}
                required
                disabled={isLoading}
                autoComplete="username"
              />
            </div>

            <div className="input-group">
              <span className="field-label">Choose OTP Method *</span>
              <div className="radio-group">
                <label className={`radio-pill ${otpMethod === 'sms' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="otpMethod"
                    value="sms"
                    checked={otpMethod === 'sms'}
                    onChange={(e) => setOtpMethod(e.target.value)}
                    disabled={isLoading}
                  />
                  <span>SMS</span>
                </label>
                <label className={`radio-pill ${otpMethod === 'email' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="otpMethod"
                    value="email"
                    checked={otpMethod === 'email'}
                    onChange={(e) => setOtpMethod(e.target.value)}
                    disabled={isLoading}
                  />
                  <span>Email</span>
                </label>
              </div>
            </div>

            {otpMethod === 'sms' && (
              <div className="input-group">
                <label htmlFor="admin-phone">Phone Number</label>
                <input
                  id="admin-phone"
                  type="tel"
                  name="phone"
                  placeholder="10-digit phone number"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  autoComplete="tel"
                  maxLength="10"
                />
              </div>
            )}

            {otpMethod === 'email' && (
              <div className="input-group">
                <label htmlFor="admin-email">Email Address</label>
                <input
                  id="admin-email"
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  autoComplete="email"
                />
              </div>
            )}

            <div className="input-group">
              <label htmlFor="admin-reg-password">Password</label>
              <input
                id="admin-reg-password"
                type="password"
                name="password"
                placeholder="Minimum 6 characters"
                value={formData.password}
                onChange={handleChange}
                required
                disabled={isLoading}
                autoComplete="new-password"
                minLength="6"
              />
            </div>

            <div className="input-group">
              <label htmlFor="admin-reg-confirm">Confirm Password</label>
              <input
                id="admin-reg-confirm"
                type="password"
                name="confirmPassword"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                disabled={isLoading}
                autoComplete="new-password"
              />
            </div>

            <button type="submit" className="auth-button" disabled={isLoading}>
              {isLoading ? 'Sending OTP…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp}>
            <div className="otp-note">
              We&apos;ve sent a verification code to{' '}
              <strong>{otpMethod === 'sms' ? formData.phone : formData.email}</strong>
            </div>

            <div className="input-group">
              <label htmlFor="admin-otp">Verification Code</label>
              <input
                id="admin-otp"
                type="text"
                name="otp"
                placeholder={`Enter 6-digit ${otpMethod.toUpperCase()} OTP`}
                value={otpData.otp}
                onChange={handleOtpChange}
                required
                disabled={isLoading}
                inputMode="numeric"
                maxLength="6"
                pattern="[0-9]{6}"
                autoComplete="one-time-code"
              />
            </div>

            <button type="submit" className="auth-button" disabled={isLoading}>
              {isLoading ? 'Verifying…' : 'Verify & Register'}
            </button>

            <div className="auth-secondary-actions">
              <button type="button" className="link-btn" onClick={handleResendOtp} disabled={isLoading}>
                Resend OTP
              </button>
              <span className="link-dot">•</span>
              <button type="button" className="link-btn" onClick={() => setStep(1)} disabled={isLoading}>
                Edit details
              </button>
            </div>
          </form>
        )}

        {message && (
          <div
            className={`form-message ${message.toLowerCase().includes('success') ? 'success' : 'error'}`}
            role="alert"
            aria-live="polite"
          >
            {message}
          </div>
        )}

        <div className="auth-footer admin-links">
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate('/admin-login')}
          >
            Already have an account? Sign in
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="spinner-overlay" aria-hidden="true">
          <div className="spinner" role="progressbar" aria-label="Loading"></div>
        </div>
      )}
    </div>
  );
}
