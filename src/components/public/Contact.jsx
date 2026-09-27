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
    <section className="contact-section" id="contact" style={{ backgroundColor: '#040711', color: '#F0F6FC' }}>
      <div className="contact-container">
        <div className="contact-left">
          <span className="eyebrow" style={{ color: '#00E5FF', fontWeight: 800, letterSpacing: '0.08em' }}>COME TRAIN WITH US</span>
          <h2 className="section-title" style={{ color: '#ffffff', marginTop: '8px' }}>
            Your next rep<br />
            starts <i style={{ color: '#3B82F6' }}>here.</i>
          </h2>
          <p className="contact-intro" style={{ color: '#8CA0BA', marginTop: '12px' }}>
            Visit the floor, consult with our head coach, or send an instant WhatsApp message.
            We operate transparently with no unsolicited sales pressure.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '20px' }}>
            <a
              href={buildGeneralWhatsAppUrl(WA_VISIT_GREETING)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-dark-primary"
              style={{
                flex: 1,
                minWidth: '160px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: '#25D366',
                color: '#040711',
                fontWeight: 800,
                borderRadius: '12px',
                padding: '12px 18px',
                textDecoration: 'none',
              }}
            >
              Message {GYM_NAME} <MessageCircle size={18} color="#040711" />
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
                backgroundColor: '#0E1424',
                color: '#F0F6FC',
                border: '1px solid rgba(59, 130, 246, 0.35)',
                fontWeight: 800,
                fontSize: '14px',
                textDecoration: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              }}
            >
              Call Us Now <Phone size={18} color="#3B82F6" />
            </a>
          </div>
        </div>

        <div className="contact-card-info" style={{ backgroundColor: '#0E1424', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '16px', padding: '28px' }}>
          <div className="contact-row" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <Clock className="contact-icon" size={20} color="#3B82F6" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <span className="contact-label" style={{ color: '#8CA0BA', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Opening Hours</span>
              <strong className="contact-value" style={{ color: '#F0F6FC', fontSize: '15px', display: 'block', marginTop: '2px' }}>{hoursSummary}</strong>
              <small className="contact-sub" style={{ color: '#64748B', display: 'block', marginTop: '2px' }}>
                {settings.sunday_status === 'closed' ? 'Monday through Saturday (Sunday rest day)' : 'Open all 7 days'}
              </small>
            </div>
          </div>

          <div className="contact-row" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <Phone className="contact-icon" size={20} color="#3B82F6" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <span className="contact-label" style={{ color: '#8CA0BA', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Phone & Call</span>
              <a href={`tel:${cleanPhoneForTel(settings.phone)}`} className="contact-link" style={{ color: '#F0F6FC', textDecoration: 'none', display: 'block', marginTop: '2px' }}>
                <strong style={{ color: '#F0F6FC', fontSize: '15px' }}>{settings.phone}</strong>
              </a>
            </div>
          </div>

          <div className="contact-row" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <MessageCircle className="contact-icon" size={20} color="#00E5FF" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <span className="contact-label" style={{ color: '#8CA0BA', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>WhatsApp</span>
              <a
                href={buildGeneralWhatsAppUrl(WA_VISIT_GREETING)}
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
                style={{ color: '#F0F6FC', textDecoration: 'none', display: 'block', marginTop: '2px' }}
              >
                <strong style={{ color: '#F0F6FC', fontSize: '15px' }}>{settings.whatsapp || settings.phone}</strong>
              </a>
            </div>
          </div>

          <div className="contact-row" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <Mail className="contact-icon" size={20} color="#3B82F6" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <span className="contact-label" style={{ color: '#8CA0BA', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</span>
              <a href={`mailto:${settings.email || settings.gym_email}`} className="contact-link" style={{ color: '#F0F6FC', textDecoration: 'none', display: 'block', marginTop: '2px' }}>
                <strong style={{ color: '#F0F6FC', fontSize: '15px' }}>{settings.email || settings.gym_email}</strong>
              </a>
            </div>
          </div>

          <div className="contact-row" style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <MapPin className="contact-icon" size={20} color="#00E5FF" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <span className="contact-label" style={{ color: '#8CA0BA', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Location Address</span>
              <strong className="contact-value" style={{ color: '#F0F6FC', fontSize: '15px', display: 'block', marginTop: '2px' }}>{settings.address}</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
