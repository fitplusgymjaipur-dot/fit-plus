import React, { useState, useEffect } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { buildGeneralWhatsAppUrl, getOwnerTelUrl } from '../../lib/whatsapp';
import { GYM_NAME, WA_INFO_GREETING } from '../../config/gym.config.js';

export default function FloatingContact() {
  const [settings, setSettings] = useState(() => GymStore.getSettings());

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
    });
    return unsub;
  }, []);

  return (
    <div className="floating-contact-container">
      <a
        href={buildGeneralWhatsAppUrl(WA_INFO_GREETING)}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-btn floating-whatsapp"
        title={`Chat on WhatsApp (${settings.whatsapp || ''})`}
      >
        <MessageCircle size={22} />
      </a>
      <a
        href={getOwnerTelUrl()}
        className="floating-btn floating-call"
        title={`Call ${GYM_NAME} (${settings.phone || ''})`}
      >
        <Phone size={20} />
      </a>
    </div>
  );
}
