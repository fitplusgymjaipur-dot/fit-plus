import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowRight, ArrowLeft, Lock, User, Loader2 } from 'lucide-react';
import { AuthService } from '../../lib/auth.js';

export default function AdminLogin({ onLoginSuccess, navigate }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // If already logged in as admin, automatically redirect away to admin panel
  useEffect(() => {
    const session = AuthService.getSession();
    if (session && session.role === 'admin') {
      if (onLoginSuccess) {
        onLoginSuccess(session);
      } else {
        navigate('admin', true);
      }
    }
  }, [onLoginSuccess, navigate]);

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // Prevent duplicate clicks
    setError('');
    setLoading(true);

    try {
      const session = await AuthService.loginAdmin(identifier, password, rememberMe);
      if (onLoginSuccess) {
        onLoginSuccess(session);
      } else {
        navigate('admin', true);
      }
    } catch (err) {
      setError(err.message || 'Invalid administrator credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page admin-auth-theme">
      <div className="auth-card-wrap">
        <button className="auth-back-btn" onClick={() => navigate('public')} disabled={loading}>
          <ArrowLeft size={16} /> Back to Website
        </button>

        <div className="auth-card admin-card-border">
          <div className="auth-header">
            <div className="auth-icon-circle admin-icon-circle">
              <ShieldCheck className="text-green" size={28} />
            </div>
            <span className="eyebrow">RESTRICTED ACCESS</span>
            <h1 className="auth-title">Owner <i>Console.</i></h1>
            <p className="auth-desc">
              Sign in to manage members, memberships, renewals, attendance, and revenue.
            </p>
          </div>

          {error && <div className="auth-error-banner">{error}</div>}

          <form onSubmit={handleAdminSubmit} className="auth-form">
            <div className="form-group">
              <label>Admin Username or Mobile</label>
              <div className="input-with-icon">
                <User size={18} className="input-icon" />
                <input
                  type="text"
                  placeholder="Enter admin username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  autoFocus
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Master Password</label>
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

            <div className="form-group flex items-center gap-2 mt-2">
              <input
                type="checkbox"
                id="rememberMeAdmin"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={loading}
                style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#10B981' }}
              />
              <label htmlFor="rememberMeAdmin" style={{ cursor: 'pointer', fontSize: '13px', color: '#888888', fontWeight: 500, margin: 0 }}>
                Remember Me on this device
              </label>
            </div>

            <button type="submit" className="btn-primary w-full mt-3" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  <span>Logging in...</span>
                </>
              ) : (
                <>
                  <span>Access Admin Dashboard</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
