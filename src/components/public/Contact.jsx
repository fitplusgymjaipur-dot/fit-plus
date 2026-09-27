import React, { useState, useEffect } from 'react';
import { Phone, MessageCircle, Mail, MapPin, Clock } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp';
import { cleanPhoneForTel } from '../../lib/phone';
import { GYM_NAME, WA_VISIT_GREETING } from '../../config/gym.config.js';

export default function Contact() {
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const [hoursSummary, setHoursSummary] = useState(() => GymStore.getOpeningHoursSummary());

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
      setHoursSummary(GymStore.getOpeningHoursSummary());
    });
    return unsubscribe;
  }, []);

  return (
    <section className="contact-section" id="contact">
      <div className="contact-container">
        <div className="contact-left">
          <span className="eyebrow text-dark font-bold">COME TRAIN WITH US</span>
          <h2 className="section-title text-dark">
            Your next rep<br />
            starts <i>here.</i>
          </h2>
          <p className="contact-intro text-dark-muted">
            Visit the floor, consult with our head coach, or send an instant WhatsApp message.
            We operate transparently with no unsolicited sales pressure.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
            <a
              href={buildGeneralWhatsAppUrl(WA_VISIT_GREETING)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-dark-primary"
              style={{ flex: 1, minWidth: '160px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              Message {GYM_NAME} <MessageCircle size={18} />
            </a>
            <a
              href={`tel:${cleanPhoneForTel(settings.phone)}`}
              className="btn-dark-secondary"
              style={{
                flex: 1,
                minWidth: '130px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '12px 18px',
                borderRadius: '12px',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                color: '#60A5FA',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                fontWeight: 700,
                fontSize: '14px',
                textDecoration: 'none',
              }}
            >
              Call Us <Phone size={18} />
            </a>
          </div>
        </div>

        <div className="contact-card-info">
          <div className="contact-row">
            <Clock className="contact-icon" size={20} />
            <div>
              <span className="contact-label">Opening Hours</span>
              <strong className="contact-value">{hoursSummary}</strong>
              <small className="contact-sub">
                {settings.sunday_status === 'closed' ? 'Monday through Saturday (Sunday rest day)' : 'Open all 7 days'}
              </small>
            </div>
          </div>

          <div className="contact-row">
            <Phone className="contact-icon" size={20} color="#040711" />
            <div>
              <span className="contact-label">Phone & Call</span>
              <a href={`tel:${cleanPhoneForTel(settings.phone)}`} className="contact-link">
                <strong>{settings.phone}</strong>
              </a>
            </div>
          </div>

          <div className="contact-row">
            <MessageCircle className="contact-icon" size={20} color="#040711" />
            <div>
              <span className="contact-label">WhatsApp</span>
              <a
                href={buildGeneralWhatsAppUrl(WA_VISIT_GREETING)}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
              >
                <strong>{settings.whatsapp || settings.phone}</strong>
              </a>
            </div>
          </div>

          <div className="contact-row">
            <Mail className="contact-icon" size={20} color="#040711" />
            <div>
              <span className="contact-label">Email</span>
              <a href={`mailto:${settings.email || settings.gym_email}`} className="contact-link">
                <strong>{settings.email || settings.gym_email}</strong>
              </a>
            </div>
          </div>

          <div className="contact-row">
            <MapPin className="contact-icon" size={20} color="#040711" />
            <div>
              <span className="contact-label">Location Address</span>
              <strong className="contact-value">{settings.address}</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
