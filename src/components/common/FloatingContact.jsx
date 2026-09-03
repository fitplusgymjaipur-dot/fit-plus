import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp';

export default function FloatingContact() {
  const phone = import.meta.env.VITE_GYM_PHONE || '+919999999999';

  return (
    <div className="floating-contact-container">
      <a
        href={buildGeneralWhatsAppUrl('Hi Fit Plus! I would like to know more about the gym.')}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-btn floating-whatsapp"
        title="Chat on WhatsApp"
      >
        <MessageCircle size={22} />
      </a>
      <a
        href={`tel:${phone}`}
        className="floating-btn floating-call"
        title="Call Fit Plus"
      >
        <Phone size={20} />
      </a>
    </div>
  );
}
