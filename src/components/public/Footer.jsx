import React, { useState, useEffect } from 'react';
import { Dumbbell, Phone, MessageCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { buildGeneralWhatsAppUrl, getOwnerTelUrl } from '../../lib/whatsapp';
import { GYM_NAME, WA_GENERAL_GREETING } from '../../config/gym.config.js';

export default function Footer({ navigate }) {
  const [settings, setSettings] = useState(() => GymStore.getSettings());

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
    });
    return unsub;
  }, []);

  return (
    <footer className="footer-container">
      <div className="footer-inner">
        <div className="footer-brand" onClick={() => navigate('public')}>
          <Dumbbell className="text-green" size={24} />
          <span>FIT <em className="text-green">{GYM_NAME.split(' ').slice(1).join(' ') || 'PLUS'}</em></span>
        </div>

        <div className="footer-contact-cluster flex items-center gap-4 text-xs">
          <a
            href={getOwnerTelUrl()}
            className="footer-contact-link flex items-center gap-1.5 text-muted hover:text-green"
            title={`Call ${GYM_NAME}`}
          >
            <Phone size={13} />
            <span>{settings.phone}</span>
          </a>
          <a
            href={buildGeneralWhatsAppUrl(WA_GENERAL_GREETING)}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-contact-link flex items-center gap-1.5 text-muted hover:text-green"
            title={`WhatsApp ${GYM_NAME}`}
          >
            <MessageCircle size={13} />
            <span>WhatsApp</span>
          </a>
        </div>

        <p className="footer-copy">
          Train with purpose. Built for everyday athletes. © {new Date().getFullYear()} {GYM_NAME}. All rights reserved.
        </p>

        <div className="footer-links">
          <button className="footer-admin-link" onClick={() => navigate('admin')}>
            Admin Portal →
          </button>
        </div>
      </div>
    </footer>
  );
}
