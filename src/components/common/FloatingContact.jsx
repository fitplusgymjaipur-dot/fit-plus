import React, { useState, useEffect } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { buildGeneralWhatsAppUrl, getOwnerTelUrl } from '../../lib/whatsapp';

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
        href={buildGeneralWhatsAppUrl('Hi Fit Plus! I would like to know more about the gym.')}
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
        title={`Call Fit Plus (${settings.phone || ''})`}
      >
        <Phone size={20} />
      </a>
    </div>
  );
}
