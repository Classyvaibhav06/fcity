// // frontend/src/pages/ProfilePage.jsx
// frontend/src/pages/ProfilePage.jsx
import React, { useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import DarkModeToggle from "../components/DarkModeToggle";
import SmoothTab from '@/components/kokonutui/smooth-tab';
import API from "../utils/api";
import "../styles/global.css";
import { getImageURL } from "../utils/imageHelper";

export default function ProfilePage() {
  const { user, logout, refreshUser } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState("profile"); // profile, transactions
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [referralCode, setReferralCode] = useState(user?.referralCode || null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const navigate = useNavigate();

  // Generate referral code if not already present
  useEffect(() => {
    if (!user) return;
    
    if (!user.referralCode && !referralCode && !generatingCode) {
      // Only generate once
      generateReferralCode();
    } else if (user.referralCode) {
      setReferralCode(user.referralCode);
    }
  }, [user?._id, user?.referralCode]);

  const generateReferralCode = async () => {
    setGeneratingCode(true);
    try {
      const response = await API.post("/user/referral-code");
      if (response.data.referralCode) {
        setReferralCode(response.data.referralCode);
        // Refresh user data to sync the context
        if (refreshUser) {
          await refreshUser();
        }
      }
    } catch (error) {
      console.error("Failed to generate referral code:", error);
    } finally {
      setGeneratingCode(false);
    }
  };

  // Load payment transactions
  useEffect(() => {
    if (activeTab === "transactions" && payments.length === 0) {
      loadPayments();
    }
  }, [activeTab]);

  const loadPayments = async () => {
    setTransactionsLoading(true);
    try {
      const response = await API.get("/payments/user-payments");
      setPayments(response.data || []);
    } catch (error) {
      console.error("Failed to load payments:", error);
    } finally {
      setTransactionsLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try {
      await logout();
      window.location.href = "/";
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoading(false);
    }
  };

  const avatarURL = user?.profileImage && !imgError ? getImageURL(user.profileImage) : null;
  const placeholderURL = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    user?.fullName || user?.username || "User"
  )}&background=6366f1&color=fff&bold=true`;

  // Tabs rendered with Kokonut UI SmoothTab
  const profileTabs = [
    {
      id: "profile",
      title: "Profile",
      content: (
        <div className="profile-actions">
          <button className="action-button primary" onClick={() => navigate("/edit-profile")}>
            Edit Profile
          </button>
          <button className="action-button secondary">Change Password</button>
          <button className="action-button danger" onClick={handleLogout} disabled={loading}>
            {loading ? "⌛️Logging out..." : "Logout"}
          </button>
        </div>
      ),
    },
    {
      id: "transactions",
      title: "Transactions",
      content: (
        <div style={{ marginTop: '20px' }}>
          <h3 style={{ marginBottom: '15px' }}>Payment History</h3>
          {transactionsLoading ? (
            <p style={{ textAlign: 'center', color: '#666' }}>Loading...</p>
          ) : payments.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#999' }}>No transactions yet</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '14px'
              }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #ddd', backgroundColor: '#f5f5f5' }}>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Date</th>
                    <th style={{ padding: '10px', textAlign: 'left' }}>Quiz Date</th>
                    <th style={{ padding: '10px', textAlign: 'center' }}>Amount</th>
                    <th style={{ padding: '10px', textAlign: 'center' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment._id} style={{ borderBottom: '1px solid #eee' }}>
                      <td style={{ padding: '10px' }}>
                        {new Date(payment.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '10px' }}>
                        {payment.quizDate}
                      </td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>
                        ₹{payment.amount}
                      </td>
                      <td style={{ padding: '10px', textAlign: 'center' }}>
                        <span style={{
                          padding: '5px 10px',
                          borderRadius: '5px',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          backgroundColor: payment.status === 'SUCCESS' ? '#d4edda' : 
                                           payment.status === 'FAILED' ? '#f8d7da' : '#fff3cd',
                          color: payment.status === 'SUCCESS' ? '#155724' : 
                                 payment.status === 'FAILED' ? '#721c24' : '#856404'
                        }}>
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <header className="header">
        <div className="logo">
          <img src="/imgs/logo-DME2.png" alt="Logo" />
        </div>
        <DarkModeToggle />
        <h2>PROFILE</h2>
      </header>

      <main className="profile-page">
        <section className="profile-card">
          <div className="profile-header">
            <div className="profile-avatar">
              {avatarURL ? (
                <img
                  src={avatarURL}
                  alt="Profile"
                  onError={() => setImgError(true)}
                />
              ) : (
                <img src={placeholderURL} alt="Placeholder" />
              )}
            </div>

            <div className="profile-info">
              <h2>{user?.fullName || "User"}</h2>
              <p className="profile-username">@{user?.username || "No username"}</p>
              <span className={`verified-badge ${user?.isVerified ? "is-verified" : "is-unverified"}`}>
                {user?.isVerified ? "✓ Verified" : "⚠ Not Verified"}
              </span>
            </div>

            <div className="profile-joined">
              <span className="profile-joined-label">Joined</span>
              <span className="profile-joined-value">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Recently"}
              </span>
            </div>
          </div>

          {/* Referral & access summary */}
          <section className="referral-card">
            <div className="referral-head">
              <h3>Referral Program</h3>
              <span className="referral-pdf">
                PDF Access:{" "}
                <strong>
                  {user?.hasPdfAccess ? "✓ Lifetime unlocked" : "Locked until payment"}
                </strong>
              </span>
            </div>

            <div className="referral-code">
              <div>
                <p className="referral-code-label">Your Referral Code</p>
                <p className="referral-code-value">
                  {generatingCode ? "Generating…" : referralCode || "Not generated yet"}
                </p>
              </div>
              {referralCode ? (
                <button
                  className="referral-btn"
                  onClick={() => {
                    navigator.clipboard.writeText(referralCode);
                    alert("Referral code copied!");
                  }}
                >
                  Copy
                </button>
              ) : !generatingCode ? (
                <button className="referral-btn" onClick={generateReferralCode}>
                  Generate
                </button>
              ) : null}
            </div>

            <div className="referral-stats">
              <div className="referral-stat">
                <span className="referral-stat-value">
                  {user?.referralStats?.totalReferrals || 0}
                </span>
                <span className="referral-stat-label">Total Referrals</span>
              </div>
              <div className="referral-stat">
                <span className="referral-stat-value">
                  {user?.successfulReferrals || 0}
                </span>
                <span className="referral-stat-label">Successful</span>
              </div>
              <div className="referral-stat">
                <span className="referral-stat-value">
                  {user?.freeQuizCredits || 0}
                </span>
                <span className="referral-stat-label">Free Credits</span>
              </div>
            </div>

            <div className="referral-rule">
              <strong>Reward Rule:</strong> Every 3 successful referrals = 1 free quiz entry
            </div>

            <div className="referral-share">
              <p className="referral-share-title">📢 Share your code</p>
              <p>
                Share your referral code with friends and family. When they sign up
                using your code and complete their first quiz payment, you earn a
                successful referral.
              </p>
            </div>
          </section>

          {/* Tabs (Kokonut UI SmoothTab) */}
          <SmoothTab
            items={profileTabs}
            value={activeTab}
            onChange={setActiveTab}
            label="Profile sections"
            className="w-full mt-4"
          />
        </section>
      </main>
    </>
  );
}
