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
        {/* Left placeholder to preserve flex layout */}
        <div />

        {/* Right Action Cluster: Portal/Login Button + 3-Panel Hamburger Icon */}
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
                  backgroundColor: '#3B7BFF',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '7px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 0 16px rgba(59, 123, 255, 0.35)',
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
                  border: '1px solid rgba(59, 123, 255, 0.3)',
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
                backgroundColor: 'rgba(59, 123, 255, 0.12)',
                color: '#ffffff',
                border: '1px solid rgba(59, 123, 255, 0.35)',
                fontSize: '13px',
                fontWeight: 700,
                padding: '7px 16px',
                borderRadius: '10px',
                cursor: 'pointer',
                boxShadow: '0 0 16px rgba(59, 123, 255, 0.25)',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#3B7BFF';
                e.currentTarget.style.boxShadow = '0 0 24px rgba(59, 123, 255, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(59, 123, 255, 0.12)';
                e.currentTarget.style.boxShadow = '0 0 16px rgba(59, 123, 255, 0.25)';
              }}
            >
              Member Login <ArrowRight size={14} />
            </button>
          )}

          {/* 3-Panel Hamburger Menu Button (Kept visible as requested) */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Navigation Menu"
            style={{
              background: mobileOpen ? 'rgba(59, 123, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              border: mobileOpen ? '1px solid #3B7BFF' : '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: '10px',
              width: '42px',
              height: '42px',
              color: mobileOpen ? '#3B7BFF' : '#ffffff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s ease',
            }}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* 3-Panel Side Menu Drawer with Backdrop Blur */}
      {mobileOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            top: '68px',
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            zIndex: 99,
            display: 'flex',
            justifyContent: 'flex-end',
          }}
          onClick={() => setMobileOpen(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '320px',
              height: '100%',
              backgroundColor: '#0E0E0E',
              borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '1.75rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              boxShadow: '-10px 0 40px rgba(0, 0, 0, 0.8)',
              overflowY: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header / Label */}
            <div style={{ padding: '0 0.5rem 0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '0.15em',
                  color: '#3B7BFF',
                  textTransform: 'uppercase',
                }}
              >
                MENU
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#6B7280',
                  letterSpacing: '0.05em',
                }}
              >
                4 SECTIONS
              </span>
            </div>

            {/* Exactly 4 Clean, Properly Spaced & Aligned Items: Home | Memberships | Plans | Operating Hours */}
            {[
              { id: 'home', label: 'Home', target: 'home' },
              { id: 'memberships', label: 'Memberships', target: 'memberships' },
              { id: 'plans', label: 'Plans', target: 'memberships' },
              { id: 'hours', label: 'Operating Hours', target: 'hours' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.target)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  padding: '0.85rem 1.1rem',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: '#ffffff',
                  fontFamily: "'Barlow Condensed', sans-serif",
                  fontSize: '20px',
                  fontWeight: 800,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  minHeight: '48px',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(59, 123, 255, 0.12)';
                  e.currentTarget.style.borderColor = 'rgba(59, 123, 255, 0.35)';
                  e.currentTarget.style.color = '#3B7BFF';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                  e.currentTarget.style.color = '#ffffff';
                }}
              >
                <span>{item.label}</span>
                <span style={{ fontSize: '15px', color: '#6B7280' }}>→</span>
              </button>
            ))}

            {/* Subtle Divider */}
            <div style={{ height: '1px', background: 'rgba(255, 255, 255, 0.08)', margin: '0.5rem 0' }} />

            {/* Portal / Member Login CTA */}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate(session ? (session.role === 'admin' ? 'admin' : 'dashboard') : 'login');
              }}
              style={{
                width: '100%',
                minHeight: '48px',
                backgroundColor: '#3B7BFF',
                color: '#ffffff',
                border: 'none',
                borderRadius: '12px',
                fontWeight: 700,
                fontSize: '14px',
                letterSpacing: '0.03em',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                boxShadow: '0 4px 16px rgba(59, 123, 255, 0.35)',
              }}
            >
              <span>{session ? (session.role === 'admin' ? 'Admin Console' : 'My Dashboard') : 'Member Login'}</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
