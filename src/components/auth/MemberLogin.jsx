import React, { useState, useEffect } from 'react';
import { Dumbbell, ArrowRight, ArrowLeft, MessageCircle, Phone, Lock, User, Loader2 } from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp.js';

export default function MemberLogin({ navigate }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const phone = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GYM_PHONE) || '+919999999999';

  // Protect route: If already authenticated, redirect away immediately
  useEffect(() => {
    const session = AuthService.getSession();
    if (session) {
      if (session.role === 'admin') {
        navigate('admin');
      } else if (session.role === 'member') {
        navigate('dashboard');
      }
    }
  }, [navigate]);

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Provide immediate responsive feedback with loading state
    setTimeout(() => {
      try {
        AuthService.loginMember(identifier, password);
        // Redirect immediately to dashboard — user should not see login page again
        navigate('dashboard', true);
      } catch (err) {
        setError(err.message || 'Login failed. Please check your credentials.');
        setLoading(false);
      }
    }, 150);
  };

  return (
    <main className="auth-page">
      <div className="auth-card-wrap">
        <button className="auth-back-btn" onClick={() => navigate('public')} disabled={loading}>
          <ArrowLeft size={16} /> Back to Website
        </button>

        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-icon-circle">
              <Dumbbell className="text-green" size={28} />
            </div>
            <span className="eyebrow">MEMBER PORTAL</span>
            <h1 className="auth-title">Welcome <i>back.</i></h1>
            <p className="auth-desc">
              Sign in with your registered mobile number or username.
            </p>
          </div>

          {error && <div className="auth-error-banner">{error}</div>}

          <form onSubmit={handleLogin} className="auth-form">
            <div className="form-group">
              <label>Mobile Number or Username</label>
              <div className="input-with-icon">
                <User size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="e.g. 9876543210 or username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoFocus
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-with-icon">
                <Lock size={18} className="input-icon" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <button type="submit" className="btn-primary w-full mt-3" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  <span>Logging in...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="auth-divider">
            <span>NEED ACCESS?</span>
          </div>

          <div className="auth-no-account-box">
            <p className="auth-notice-text">
              <strong>Your Fit Plus account is created by the gym.</strong><br />
              Please contact the front desk or owner to receive your login credentials.
            </p>
            <div className="auth-contact-actions">
              <a
                href={buildGeneralWhatsAppUrl('Hi Fit Plus, I am a gym member and need my dashboard login credentials.')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost-sm"
              >
                <MessageCircle size={15} /> WhatsApp Fit Plus
              </a>
              <a href={`tel:${phone}`} className="btn-ghost-sm">
                <Phone size={15} /> Call Fit Plus
              </a>
            </div>
          </div>

          <div className="auth-footer-admin">
            <button className="auth-admin-switch" onClick={() => navigate('admin')} disabled={loading}>
              Gym Owner / Staff Login →
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
