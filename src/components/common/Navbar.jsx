import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowRight, UserCheck, LayoutDashboard, LogOut, Shield } from 'lucide-react';
import { AuthService } from '../../lib/auth.js';
import { GymStore } from '../../lib/storage.js';
import { GYM_NAME } from '../../config/gym.config.js';

export default function Navbar({ navigate, currentView, onOpenPlans }) {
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

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id) => {
    if (currentView !== 'public') {
      navigate('public');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    AuthService.logout();
    navigate('public');
  };

  return (
    <>
      <nav
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          height: '56px',
          backgroundColor: 'rgba(4, 7, 17, 0.92)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderBottom: '1px solid var(--border-dim, rgba(59, 130, 246, 0.12))',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            height: '100%',
            margin: '0 auto',
            padding: '0 1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Top-Left: FIT PLUS + VIP Badge (from screenshot) */}
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
            onClick={() => {
              if (currentView !== 'public') navigate('public');
              else scrollToTop();
            }}
          >
            <span
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontWeight: 900,
                fontSize: '20px',
                letterSpacing: '0.04em',
                color: '#ffffff',
                textTransform: 'uppercase',
              }}
            >
              {gymName}
            </span>
            <span
              style={{
                background: 'var(--blue, #3B82F6)',
                color: '#ffffff',
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                padding: '2px 8px',
                borderRadius: '999px',
                textTransform: 'uppercase',
              }}
            >
              VIP
            </span>
          </div>

          {/* Right Action Cluster: Member Login + Hamburger */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            {session && session.role === 'member' ? (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'var(--blue, #3B82F6)',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <LayoutDashboard size={14} /> My Dashboard
              </button>
            ) : session && session.role === 'admin' ? (
              <button
                type="button"
                onClick={() => navigate('admin')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'var(--bg-card, #0E1424)',
                  color: 'var(--blue, #3B82F6)',
                  border: '1px solid var(--border-bright, rgba(59, 130, 246, 0.35))',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '6px 12px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                <Shield size={14} /> Owner Console
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('login')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: 'rgba(59, 130, 246, 0.15)',
                  color: '#ffffff',
                  border: '1px solid var(--border-bright, rgba(59, 130, 246, 0.35))',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '6px 14px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                Member Login <ArrowRight size={13} />
              </button>
            )}

            {/* 3-Bar Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              style={{
                background: mobileOpen ? 'rgba(59, 130, 246, 0.2)' : 'var(--bg-card, #0E1424)',
                border: mobileOpen ? '1px solid var(--blue, #3B82F6)' : '1px solid var(--border-dim, rgba(59, 130, 246, 0.15))',
                borderRadius: '8px',
                width: '38px',
                height: '38px',
                color: mobileOpen ? 'var(--blue, #3B82F6)' : '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s ease',
              }}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* FIX 4: Left-side HomepageDrawer */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 7, 17, 0.85)',
            zIndex: 300,
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }}
        />
      )}

      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 280,
          height: '100dvh',
          background: 'var(--bg-card, #0E1424)',
          borderRight: '1px solid var(--border-bright, rgba(59, 130, 246, 0.25))',
          zIndex: 301,
          transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          overflowY: 'auto',
          padding: '40px 0 40px',
          boxShadow: '10px 0 30px rgba(0,0,0,0.8)',
        }}
      >
        <div style={{ padding: '0 20px 20px', borderBottom: '1px solid var(--border-dim, rgba(59, 130, 246, 0.15))', marginBottom: 8 }}>
          <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 22, fontWeight: 900, color: '#ffffff', textTransform: 'uppercase' }}>
            FIT PLUS
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted, #5B6E8A)', letterSpacing: 1, textTransform: 'uppercase' }}>
            DO IT ACCORDING TO YOU
          </div>
        </div>

        {[
          { label: 'Home', action: () => { scrollToTop(); setMobileOpen(false); } },
          { label: 'About & Timings', action: () => { scrollToSection('hours'); setMobileOpen(false); } },
          {
            label: 'Plans',
            action: () => {
              setMobileOpen(false);
              if (typeof onOpenPlans === 'function') {
                onOpenPlans();
              } else {
                scrollToSection('memberships');
              }
            }
          },
          { label: 'Facility', action: () => { scrollToSection('facility'); setMobileOpen(false); } },
          { label: 'Contact', action: () => { scrollToSection('contact'); setMobileOpen(false); } },
          {
            label: session ? (session.role === 'admin' ? 'Owner Console' : 'My Dashboard') : 'Member Login',
            action: () => {
              setMobileOpen(false);
              navigate(session ? (session.role === 'admin' ? 'admin' : 'dashboard') : 'login');
            }
          },
        ].map((item, i) => (
          <button
            key={i}
            onClick={item.action}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '16px 24px',
              background: 'transparent',
              border: 'none',
              color: 'var(--text-primary, #F0F6FC)',
              fontSize: 15,
              fontWeight: 500,
              cursor: 'pointer',
              borderBottom: '1px solid var(--border-dim, rgba(59, 130, 246, 0.10))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              transition: 'background 0.2s',
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.08)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
          >
            <span>{item.label}</span>
            <span style={{ fontSize: 14, color: 'var(--text-muted, #5B6E8A)' }}>→</span>
          </button>
        ))}

        {session && (
          <div style={{ padding: '20px' }}>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#EF4444',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </>
  );
}
