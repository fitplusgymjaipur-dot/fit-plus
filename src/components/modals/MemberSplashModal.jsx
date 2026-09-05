import React, { useState, useEffect } from 'react';
import { X, Dumbbell, Sparkles, AlertCircle, RefreshCw, CreditCard } from 'lucide-react';

export default function MemberSplashModal({ splash, onClose }) {
  const [fading, setFading] = useState(false);

  const durationSec = Number(splash?.duration) || 7;
  const durationMs = durationSec * 1000;

  useEffect(() => {
    // 1. Auto-fade begins 500ms before close
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, Math.max(durationMs - 500, 1000));

    // 2. Unmounts / closes at durationMs
    const closeTimer = setTimeout(() => {
      onClose();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(closeTimer);
    };
  }, [durationMs, onClose]);

  if (!splash) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'renewal':
      case 'renewal_confirmation':
        return <RefreshCw size={36} className="text-green" />;
      case 'payment':
      case 'payment_reminder':
        return <CreditCard size={36} className="text-orange" />;
      case 'expiry':
      case 'expired':
        return <AlertCircle size={36} className="text-red" />;
      case 'welcome':
        return <Sparkles size={36} className="text-green" />;
      default:
        return <Dumbbell size={36} className="text-green" />;
    }
  };

  return (
    <div
      className={`modal-overlay splash-announcement-overlay ${fading ? 'fade-out' : ''}`}
      onClick={onClose}
    >
      <div
        className={`modal-card member-splash-card ${fading ? 'scale-out' : 'scale-in'}`}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#141414',
          border: '1.5px solid #3B7BFF',
          borderRadius: '20px',
          boxShadow: '0 0 50px rgba(59, 123, 255, 0.2), 0 25px 60px rgba(0, 0, 0, 0.95)',
          overflow: 'hidden'
        }}
      >
        {/* Large Visible Close Button at Top */}
        <button
          type="button"
          className="splash-close-btn"
          onClick={onClose}
          aria-label="Close Announcement"
          title="Close (X)"
          style={{ position: 'absolute', top: '14px', right: '14px', zIndex: 30 }}
        >
          <X size={24} />
        </button>

        {/* Optional Splash Hero Image */}
        {splash.image_url && (
          <div className="image-container relative w-full bg-black/60 overflow-hidden" style={{ width: '100%', height: '180px', overflow: 'hidden' }}>
            <img
              src={splash.image_url}
              alt="Announcement"
              className="w-full h-full object-cover"
              style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent pointer-events-none" />
          </div>
        )}

        <div className="splash-content-body text-center p-6">
          {/* Gym Branding */}
          <div className="splash-brand-badge mb-3">
            <span className="eyebrow text-green tracking-widest font-black">
              FIT PLUS GYM
            </span>
          </div>

          {!splash.image_url && (
            <div className="splash-icon-wrapper mx-auto mb-4">
              {getIcon(splash.type)}
            </div>
          )}

          {/* Message Title / Headline */}
          <h2 className="splash-title text-white font-black tracking-tight mb-3 text-2xl">
            {splash.title || splash.headline || 'Official Announcement'}
          </h2>

          {/* Message Content / Subtitle */}
          <div className="splash-message-box p-4 mb-4 text-left sm:text-center">
            <p className="splash-message-text text-sm md:text-base leading-relaxed text-white/90">
              {splash.message || splash.subtitle}
            </p>
          </div>

          {/* Dismiss hint / manual button */}
          <div className="splash-actions-row flex justify-center gap-3">
            <button
              type="button"
              className="btn-primary-sm px-6 py-2.5 font-bold"
              onClick={onClose}
            >
              GOT IT
            </button>
          </div>

          <div className="splash-progress-track mt-4">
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
