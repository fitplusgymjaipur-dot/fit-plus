import React, { useState, useEffect } from 'react';
import { Dumbbell, Phone, MessageCircle, Shield } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { buildGeneralWhatsAppUrl, getOwnerTelUrl } from '../../lib/whatsapp.js';
import { GYM_NAME, WA_GENERAL_GREETING } from '../../config/gym.config.js';

export default function Footer({ navigate }) {
  const [settings, setSettings] = useState(() => GymStore.getSettings());

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
    });
    return unsub;
  }, []);

  const gymName = settings.gym_name || GYM_NAME || 'FIT PLUS';
  const phone = settings.phone || '+91 92574 67854';
  const whatsapp = settings.whatsapp || settings.phone || '+91 92574 67854';

  return (
    <footer className="footer-container" style={{ padding: '40px 20px 100px', backgroundColor: '#040711', borderTop: '1px solid rgba(59, 130, 246, 0.12)' }}>
      <div className="footer-inner" style={{ maxWidth: '480px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '20px' }}>
        {/* Brand */}
        <div
          className="footer-brand"
          onClick={() => navigate('public')}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}
        >
          <Dumbbell style={{ color: '#3B82F6' }} size={24} />
          <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: '22px', fontWeight: 900, color: '#ffffff', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {gymName}
          </span>
        </div>

        {/* Contact Numbers & Actions: Clean Vertical Stack (FIX 9) */}
        <div
          className="footer-contact-cluster"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', width: '100%', maxWidth: '340px' }}
        >
          {/* Line 1: Phone number and Call icon on ONE line */}
          <a
            href={getOwnerTelUrl()}
            className="footer-contact-link"
            title={`Call ${gymName}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              width: '100%',
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: '#ffffff',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              color: '#040711',
              fontSize: '14px',
              fontWeight: 800,
              textDecoration: 'none',
              letterSpacing: '0.02em',
              boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
              transition: 'all 0.2s',
            }}
          >
            <Phone size={16} color="#040711" style={{ flexShrink: 0 }} />
            <span style={{ color: '#040711', fontWeight: 800 }}>Call: {phone}</span>
          </a>

          {/* Line 2: WhatsApp number and WhatsApp icon on the line BELOW it */}
          <a
            href={buildGeneralWhatsAppUrl(WA_GENERAL_GREETING)}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-contact-link"
            title={`WhatsApp ${gymName}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              width: '100%',
              padding: '12px 18px',
              borderRadius: '12px',
              backgroundColor: '#25D366',
              border: '1px solid rgba(37, 211, 102, 0.4)',
              color: '#040711',
              fontSize: '14px',
              fontWeight: 800,
              textDecoration: 'none',
              letterSpacing: '0.02em',
              boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
              transition: 'all 0.2s',
            }}
          >
            <MessageCircle size={16} color="#040711" style={{ flexShrink: 0 }} />
            <span style={{ color: '#040711', fontWeight: 800 }}>WhatsApp: {whatsapp}</span>
          </a>
        </div>

        {/* Address / Motto */}
        <p className="footer-copy" style={{ color: '#8CA0BA', fontSize: '12px', lineHeight: 1.5, margin: 0, maxWidth: '340px' }}>
          Train with purpose. Built for everyday athletes. <br />
          © {new Date().getFullYear()} {gymName}. All rights reserved.
        </p>

        {/* Admin Portal Link */}
        <div className="footer-links">
          <button
            type="button"
            className="footer-admin-link"
            onClick={() => navigate('admin')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'none',
              border: 'none',
              color: '#5B6E8A',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              padding: '6px 12px',
              borderRadius: '6px',
              transition: 'color 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#3B82F6')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#5B6E8A')}
          >
            <Shield size={13} />
            <span>Admin Portal →</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
