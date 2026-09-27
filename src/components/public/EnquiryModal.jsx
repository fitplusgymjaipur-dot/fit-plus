import React, { useState } from 'react';
import { X, MessageCircle, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { buildEnquiryWhatsAppUrl } from '../../lib/whatsapp.js';
import { normalizePhone, isValidPhone } from '../../lib/phone.js';

export default function EnquiryModal({ plan, onClose }) {
  const [formData, setFormData] = useState({ name: '', mobile: '', notes: '' });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [whatsAppUrl, setWhatsAppUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return; // Prevent duplicate clicks
    setError('');

    if (!formData.name.trim()) {
      setError('Please provide your name.');
      return;
    }

    if (!isValidPhone(formData.mobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    const amountFormatted = plan.amount ? `₹${Number(plan.amount).toLocaleString('en-IN')}` : 'Custom';

    try {
      // 1. Save enquiry to database/storage (Firestore membership_enquiries)
      await GymStore.addEnquiry({
        name: formData.name.trim(),
        mobile: formData.mobile,
        plan_name: plan.name,
        notes: formData.notes?.trim() || `Interest in ${plan.name} (${amountFormatted})`
      });

      // 2. Build properly encoded WhatsApp message
      const url = buildEnquiryWhatsAppUrl({
        name: formData.name.trim(),
        mobile: normalizePhone(formData.mobile),
        planName: plan.name,
        amount: amountFormatted
      });

      setWhatsAppUrl(url);
      setSubmitted(true);
    } catch (err) {
      console.error('Enquiry error:', err);
      setError('Failed to record enquiry. Please try reaching out directly on WhatsApp.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppDirect = async () => {
    if (!formData.name.trim()) {
      setError('Please provide your name.');
      return;
    }
    if (!isValidPhone(formData.mobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    const amountFormatted = plan.amount ? `₹${Number(plan.amount).toLocaleString('en-IN')}` : 'Custom';
    GymStore.addEnquiry({
      name: formData.name.trim(),
      mobile: formData.mobile,
      plan_name: plan.name,
      notes: formData.notes?.trim() || `Instant WhatsApp enquiry for ${plan.name} (${amountFormatted})`
    }).catch(() => {});

    const url = buildEnquiryWhatsAppUrl({
      name: formData.name.trim(),
      mobile: normalizePhone(formData.mobile),
      planName: plan.name,
      amount: amountFormatted
    });
    window.open(url, '_blank');
  };

  return (
    <div className="modal-overlay" onClick={!submitting ? onClose : undefined}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} disabled={submitting}>
          <X size={20} />
        </button>

        {!submitted ? (
          <>
            <span className="eyebrow">MEMBERSHIP ENQUIRY</span>
            <h2 className="modal-title">{plan.name}</h2>
            <p className="modal-subtitle">
              {plan.amount ? `₹${Number(plan.amount).toLocaleString('en-IN')} · ` : ''}
              Send an enquiry directly to the Fit Plus gym owner to finalize your registration.
            </p>

            {error && <div className="form-error-alert mb-3">{error}</div>}

            <form onSubmit={handleSubmit} className="enquiry-form">
              <div className="form-group">
                <label>Your Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Arjun Mehta"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  autoFocus
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  required
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Notes / Questions (Optional)</label>
                <textarea
                  placeholder="e.g. Preferred gym timings, personal training questions..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  disabled={submitting}
                  rows={2}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(59, 130, 246, 0.2)',
                    color: '#F0F6FC',
                    fontSize: '13px',
                    resize: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '1rem' }}>
                <button type="submit" className="btn-primary w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin mr-2" />
                      <span>Submitting Enquiry...</span>
                    </>
                  ) : (
                    <span>Submit Enquiry</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleWhatsAppDirect}
                  className="btn-outline w-full"
                  disabled={submitting}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    borderColor: '#25D366',
                    color: '#25D366',
                    padding: '12px'
                  }}
                >
                  <MessageCircle size={18} />
                  <span>Enquire via WhatsApp</span>
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="enquiry-success-view">
            <CheckCircle className="text-green mx-auto mb-3" size={54} />
            <span className="eyebrow">ENQUIRY RECORDED</span>
            <h2 className="modal-title mt-1" style={{ fontSize: '18px', fontWeight: 800 }}>Enquiry Received! We'll call you shortly.</h2>
            <p className="modal-subtitle">
              Your interest in the <strong>{plan.name}</strong> membership has been registered.
            </p>

            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full mt-4"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: '#25D366',
                borderColor: '#25D366',
                color: '#ffffff'
              }}
            >
              <MessageCircle size={18} />
              <span>Or chat now on WhatsApp</span>
            </a>

            <button className="btn-ghost w-full mt-2" onClick={onClose}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
