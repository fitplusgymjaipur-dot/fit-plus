import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight, UserCheck, LayoutDashboard, LogOut, Shield } from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { GymStore } from '../../lib/storage.js';
import { GYM_NAME } from '../../config/gym.config.js';

export default function Navbar({ navigate, currentView }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const session = AuthService.getSession();

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
    });
    return unsub;
  }, []);

  const gymName = settings.gym_name || GYM_NAME || 'FIT PLUS';

  const handleNavClick = (sectionId) => {
    setMobileOpen(false);
    if (currentView !== 'public') {
      navigate('public');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate('public');
  };

  return (
    <nav
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        height: '68px',
        backgroundColor: 'rgba(10, 10, 10, 0.85)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
      }}
    >
      <div
        style={{
          maxWidth: '1200px',
          height: '100%',
          margin: '0 auto',
          padding: '0 1.5rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Brand Logo */}
        <div
          onClick={() => handleNavClick('home')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <span
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: '30px',
              fontWeight: 900,
              letterSpacing: '0.02em',
              color: '#ffffff',
              lineHeight: 1,
              textShadow: '0 2px 12px rgba(255,255,255,0.12)',
            }}
          >
            {gymName}
          </span>
          <span
            style={{
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.14em',
              color: '#3B7BFF',
              backgroundColor: 'rgba(59, 123, 255, 0.12)',
              border: '1px solid rgba(59, 123, 255, 0.25)',
              borderRadius: '999px',
              padding: '2px 8px',
              textTransform: 'uppercase',
            }}
          >
            VIP
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <div
          className="hidden md:flex"
          style={{
            alignItems: 'center',
            gap: '2rem',
          }}
        >
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#888888')}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('memberships')}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#888888')}
          >
            Plans
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('hours')}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#888888')}
          >
            Schedule
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('about')}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#888888')}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('facilities')}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#888888')}
          >
            Facilities
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#888888')}
          >
            Contact
          </button>
        </div>

        {/* Right Action Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {session && session.role === 'member' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: '#3B82F6',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '7px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 0 16px rgba(59, 130, 246, 0.4)',
                }}
              >
                <LayoutDashboard size={14} /> My Dashboard
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  color: '#888888',
                  padding: '7px 10px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : session && session.role === 'admin' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <button
                type="button"
                onClick={() => navigate('admin')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: '#1E1E1E',
                  color: '#60A5FA',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '7px 14px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                }}
              >
                <Shield size={14} /> Admin Console
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '10px',
                  color: '#888888',
                  padding: '7px 10px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('login')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: 'rgba(59, 130, 246, 0.12)',
                color: '#ffffff',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                fontSize: '13px',
                fontWeight: 700,
                padding: '7px 16px',
                borderRadius: '10px',
                cursor: 'pointer',
                boxShadow: '0 0 16px rgba(59, 130, 246, 0.25)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#3B82F6';
                e.currentTarget.style.boxShadow = '0 0 24px rgba(59, 130, 246, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.12)';
                e.currentTarget.style.boxShadow = '0 0 16px rgba(59, 130, 246, 0.25)';
              }}
            >
              Member Login <ArrowRight size={14} />
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            className="md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '10px',
              padding: '6px',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer (Matches Stitch Dark Theme) */}
      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            top: '68px',
            left: 0,
            right: 0,
            backgroundColor: '#0A0A0A',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            padding: '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.8)',
          }}
        >
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              textAlign: 'left',
              padding: '8px 0',
              cursor: 'pointer',
            }}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('memberships')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              textAlign: 'left',
              padding: '8px 0',
              cursor: 'pointer',
            }}
          >
            Membership Plans
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('hours')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              textAlign: 'left',
              padding: '8px 0',
              cursor: 'pointer',
            }}
          >
            Operating Hours
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('about')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              textAlign: 'left',
              padding: '8px 0',
              cursor: 'pointer',
            }}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('facilities')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              textAlign: 'left',
              padding: '8px 0',
              cursor: 'pointer',
            }}
          >
            Facilities
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('contact')}
            style={{
              background: 'none',
              border: 'none',
              color: '#ffffff',
              fontSize: '16px',
              fontWeight: 600,
              textAlign: 'left',
              padding: '8px 0',
              cursor: 'pointer',
            }}
          >
            Contact
          </button>
          <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '0.5rem 0' }} />
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate(session ? (session.role === 'admin' ? 'admin' : 'dashboard') : 'login');
            }}
            style={{
              backgroundColor: '#3B82F6',
              color: '#ffffff',
              border: 'none',
              padding: '12px',
              borderRadius: '12px',
              fontWeight: 700,
              fontSize: '14px',
              cursor: 'pointer',
              textAlign: 'center',
            }}
          >
            {session ? 'Open Portal' : 'Member Login'}
          </button>
        </div>
      )}
    </nav>
  );
}
