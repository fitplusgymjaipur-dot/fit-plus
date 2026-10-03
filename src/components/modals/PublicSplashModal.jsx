import React, { useState, useEffect } from 'react';
import { X, Sparkles, ArrowRight } from 'lucide-react';

export default function PublicSplashModal({ splash, onClose }) {
  const [fading, setFading] = useState(false);

  const durationSec = Number(splash?.duration) || 7;
  const durationMs = durationSec * 1000;

  useEffect(() => {
    // Begin fade-out 500ms before close
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, Math.max(durationMs - 500, 1000));

    // Auto-close when timer ends
    const closeTimer = setTimeout(() => {
      onClose();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(closeTimer);
    };
  }, [durationMs, onClose]);

  if (!splash || (!splash.active && !splash.enabled)) return null;
  const hasContent = Boolean(splash.headline?.trim() || splash.subtitle?.trim() || splash.image_url);
  if (!hasContent) return null;

  const handleActionClick = (e) => {
    const targetUrl = splash.button_url || '#memberships';
    onClose();
    if (targetUrl.startsWith('#')) {
      e.preventDefault();
      setTimeout(() => {
        const el = document.getElementById(targetUrl.replace('#', ''));
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } else {
      window.location.href = targetUrl;
    }
  };

  return (
    <div
      className={`modal-overlay splash-announcement-overlay ${fading ? 'fade-out' : ''}`}
      onClick={onClose}
    >
      <div
        className={`modal-card public-splash-card max-w-lg w-full ${fading ? 'scale-out' : 'scale-in'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#0E1424',
          border: '1.5px solid #3B82F6',
          borderRadius: '20px',
          boxShadow: '0 0 60px rgba(59, 130, 246, 0.25), 0 30px 80px rgba(0, 0, 0, 0.95)',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* Large Visible Close Button */}
        <button
          type="button"
          className="splash-close-btn"
          onClick={onClose}
          aria-label="Close Splash"
          title="Close (X)"
          style={{
            position: 'absolute',
            top: '14px',
            right: '14px',
            zIndex: 30
          }}
        >
          <X size={22} />
        </button>

        {/* Optional Splash Hero Image */}
        {splash.image_url && (
          <div className="image-container relative w-full bg-black/60 overflow-hidden" style={{ width: '100%', height: '200px', overflow: 'hidden' }}>
            <img
              src={splash.image_url}
              alt="Announcement"
              className="w-full h-full object-cover"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1424] via-transparent to-black/30 pointer-events-none" />
          </div>
        )}

        <div className="p-6 text-center">
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider mb-3"
            style={{
              background: 'rgba(59, 130, 246, 0.12)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              color: '#3B82F6'
            }}
          >
            <Sparkles size={12} />
            <span>FIT PLUS GYM SPECIAL</span>
          </div>

          <h2 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight mb-2">
            {splash.headline || 'Welcome to Fit Plus Gym'}
          </h2>

          {splash.subtitle && (
            <p className="text-sm text-muted leading-relaxed mb-6 max-w-md mx-auto">
              {splash.subtitle}
            </p>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
            {splash.button_text && (
              <button
                type="button"
                className="btn-primary w-full sm:w-auto px-6 py-3 font-bold"
                onClick={handleActionClick}
              >
                <span>{splash.button_text}</span>
                <ArrowRight size={16} />
              </button>
            )}
            <button
              type="button"
              className="btn-ghost w-full sm:w-auto px-5 py-3 text-xs text-muted hover:text-white"
              onClick={onClose}
            >
              Skip / Dismiss
            </button>
          </div>

          {/* Progress bar representing duration countdown */}
          <div className="splash-progress-track mt-6">
            <div
              className="splash-progress-bar"
              style={{ animationDuration: `${durationSec}s` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
