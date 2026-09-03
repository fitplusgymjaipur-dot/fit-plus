import React, { useState, useEffect } from 'react';
import { X, Dumbbell, Sparkles, MessageCircle, AlertCircle, RefreshCw, CreditCard } from 'lucide-react';

export default function MemberSplashModal({ splash, onClose }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // 1. Auto-fade begins at 9.5s
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 9500);

    // 2. Unmounts / closes at 10.0s
    const closeTimer = setTimeout(() => {
      onClose();
    }, 10000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(closeTimer);
    };
  }, [onClose]);

  if (!splash) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'renewal':
      case 'renewal_confirmation':
        return <RefreshCw size={40} className="text-green" />;
      case 'payment':
      case 'payment_reminder':
        return <CreditCard size={40} className="text-orange" />;
      case 'expiry':
      case 'expired':
        return <AlertCircle size={40} className="text-red" />;
      case 'welcome':
        return <Sparkles size={40} className="text-green" />;
      default:
        return <Dumbbell size={40} className="text-green" />;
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
      >
        {/* Large Visible Close Button at Top */}
        <button
          type="button"
          className="splash-close-btn"
          onClick={onClose}
          aria-label="Close Announcement"
          title="Close (X)"
        >
          <X size={26} />
        </button>

        <div className="splash-content-body text-center">
          {/* Gym Branding */}
          <div className="splash-brand-badge mb-3">
            <span className="eyebrow text-green tracking-widest font-black">
              FIT PLUS GYM
            </span>
          </div>

          {/* Premium Glowing Icon */}
          <div className="splash-icon-wrapper mx-auto mb-4">
            {getIcon(splash.type)}
          </div>

          {/* Message Title */}
          <h2 className="splash-title text-white font-black tracking-tight mb-3">
            {splash.title || 'Official Announcement'}
          </h2>

          {/* Message Content */}
          <div className="splash-message-box p-4 mb-4">
            <p className="splash-message-text text-base leading-relaxed">
              {splash.message}
            </p>
          </div>

          {/* Dismiss hint / manual button */}
          <div className="splash-actions-row flex justify-center gap-3">
            <button
              type="button"
              className="btn-primary-sm px-6"
              onClick={onClose}
            >
              GOT IT
            </button>
          </div>

          <div className="splash-progress-track mt-4">
            <div className="splash-progress-bar" />
          </div>
        </div>
      </div>
    </div>
  );
}
