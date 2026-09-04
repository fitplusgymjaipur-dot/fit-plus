import React, { useState, useEffect } from 'react';
import { Dumbbell, Phone, MessageCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { buildGeneralWhatsAppUrl, getOwnerTelUrl } from '../../lib/whatsapp';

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
          <span>FIT <em className="text-green">PLUS</em></span>
        </div>

        <div className="footer-contact-cluster flex items-center gap-4 text-xs">
          <a
            href={getOwnerTelUrl()}
            className="footer-contact-link flex items-center gap-1.5 text-muted hover:text-green"
            title="Call Fit Plus Gym"
          >
            <Phone size={13} />
            <span>{settings.phone}</span>
          </a>
          <a
            href={buildGeneralWhatsAppUrl('Hi Fit Plus!')}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-contact-link flex items-center gap-1.5 text-muted hover:text-green"
            title="WhatsApp Fit Plus Gym"
          >
            <MessageCircle size={13} />
            <span>WhatsApp</span>
          </a>
        </div>

        <p className="footer-copy">
          Train with purpose. Built for everyday athletes. © {new Date().getFullYear()} Fit Plus. All rights reserved.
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
