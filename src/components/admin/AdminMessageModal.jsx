import React, { useState } from 'react';
import { X, MessageCircle, Send, CheckCircle, Smartphone, Globe, ExternalLink } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatCurrency } from '../../lib/invoice.js';
import { formatDate } from '../../lib/dates.js';
import { cleanPhoneForWhatsApp } from '../../lib/phone.js';

export default function AdminMessageModal({ member, onClose }) {
  if (!member) return null;

  const { mem: currentMem, status: memberStatus } = GymStore.getMemberStatus(member.id);
  const bal = Number(currentMem?.balance_amount || 0);
  const plan = currentMem?.plan_name_snapshot || 'Gym';
  const quote = GymStore.getRenewalQuote(currentMem);
  const renewalLine = ` Renewal: ${quote.planName} at ${formatCurrency(quote.amount)}.`;
  const [reminder, setReminder] = useState(() => GymStore.getReminderInfo(member));

  const defaultTemplate = memberStatus === 'expired' ? 'expired' : memberStatus === 'expiring_soon' ? '7days' : 'general';
  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplate);
  const [customText, setCustomText] = useState('');
  const [websiteSent, setWebsiteSent] = useState(false);

  const getMessageContent = () => {
    switch (selectedTemplate) {
      case '3days':
        return `Hey ${member.username}, your Fit Plus membership is expiring soon in 3 days. Renew it to continue your fitness journey and progress.${renewalLine}`;
      case '7days':
        return `Hey ${member.username}, your Fit Plus membership expires in 7 days. Renew it to continue your Fit Plus journey.${renewalLine}`;
      case 'today':
        return `Hey ${member.username}, your Fit Plus membership expires today. Please renew to continue your fitness journey.${renewalLine}`;
      case 'expired':
        return `Hey ${member.username}, your Fit Plus membership has expired. Renew your membership to continue your Fit Plus journey.${renewalLine}`;
      case 'payment':
        return `Hi ${member.full_name}, this is a reminder regarding your pending balance of ${formatCurrency(bal)} for your ${plan} membership at Fit Plus Gym. Please clear the balance at your earliest convenience.`;
      case 'custom':
        return customText || `Hi ${member.full_name}, this is Fit Plus Gym.`;
      case 'general':
      default:
        return `Hi ${member.full_name}, this is Fit Plus Gym. We hope your workout journey is going strong!`;
    }
  };

  const messageText = getMessageContent();

  const recordMessaged = () => {
    GymStore.markMemberMessaged(member.id, selectedTemplate);
    setReminder({ messaged: true, at: new Date().toISOString(), type: selectedTemplate });
  };

  const handleSendToWebsite = () => {
    let title = 'Message from Fit Plus Gym';
    if (selectedTemplate === 'payment') title = 'Payment Reminder';
    else if (selectedTemplate === '3days' || selectedTemplate === '7days' || selectedTemplate === 'today') title = 'Membership Renewal Notice';
    else if (selectedTemplate === 'expired') title = 'Membership Expired';

    GymStore.sendMemberSplashMessage({
      userId: member.id,
      type: selectedTemplate.includes('expir') ? 'expiry' : selectedTemplate === 'payment' ? 'payment' : 'owner_message',
      title,
      message: messageText
    });
    setWebsiteSent(true);
    recordMessaged();
  };

  const handleSendOnlyWhatsApp = () => {
    const cleanPhone = cleanPhoneForWhatsApp(member.mobile);
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    recordMessaged();
  };

  const handleSendToBoth = () => {
    handleSendToWebsite();
    handleSendOnlyWhatsApp();
  };

  const templates = [
    { id: 'general', label: '💬 General Greeting', tone: 'green' },
    { id: '3days', label: '⏳ 3-Day Expiry', tone: 'orange' },
    { id: '7days', label: '📅 7-Day Expiry', tone: 'orange' },
    { id: 'today', label: '🚨 Expires Today', tone: 'red' },
    { id: 'expired', label: '⛔ Expired', tone: 'red' },
    { id: 'payment', label: '💳 Payment Reminder', tone: 'orange' },
    { id: 'custom', label: '✏️ Custom Message', tone: 'green', wide: true },
  ];
  const toneColor = { green: '#10B981', orange: '#F59E0B', red: '#EF4444' };
  const labelStyle = { fontSize: '11px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#8CA0BA', marginBottom: '6px', display: 'block' };
  const actionBtn = (bg, color, border) => ({
    minHeight: '44px', padding: '10px 12px', borderRadius: '10px', background: bg, color,
    border: `1px solid ${border}`, fontSize: '13px', fontWeight: 700, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', width: '100%'
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card max-w-lg" onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: '520px', boxSizing: 'border-box' }}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          title="Close"
          aria-label="Close"
        >
          <X size={22} />
        </button>

        <div style={{ marginBottom: '14px', paddingRight: '44px' }}>
          <span className="eyebrow text-green">MEMBER COMMUNICATION</span>
          <h2 className="modal-title" style={{ wordBreak: 'break-word' }}>Message: {member.full_name}</h2>
          <p className="modal-subtitle">@{member.username} · {member.mobile}</p>
        </div>

        {reminder.messaged && (
          <div style={{ marginBottom: '12px', padding: '8px 10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34D399', fontSize: '12px', fontWeight: 600 }}>
            ✓ Already messaged on {formatDate(reminder.at)} — you can send again below.
          </div>
        )}

        {/* Template Selector */}
        <div style={{ marginBottom: '12px' }}>
          <span style={labelStyle}>Choose Message Template</span>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
            {templates.map((t) => {
              const active = selectedTemplate === t.id;
              const c = toneColor[t.tone];
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTemplate(t.id)}
                  style={{
                    gridColumn: t.wide ? 'span 2' : 'auto',
                    minHeight: '40px', padding: '8px 10px', borderRadius: '10px', textAlign: 'left',
                    fontSize: '12px', fontWeight: active ? 700 : 500, cursor: 'pointer',
                    background: active ? `${c}1F` : '#0E1424',
                    color: active ? c : '#E2E8F0',
                    border: `1px solid ${active ? c : 'rgba(59, 130, 246, 0.15)'}`,
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {selectedTemplate === 'custom' && (
          <div style={{ marginBottom: '12px' }}>
            <span style={labelStyle}>Type Custom Message</span>
            <textarea
              rows={3}
              placeholder={`Write message to ${member.full_name}...`}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', background: '#0E1424', border: '1px solid rgba(59, 130, 246, 0.25)', borderRadius: '10px', padding: '10px', color: '#fff', fontSize: '14px', resize: 'vertical' }}
            />
          </div>
        )}

        {/* Live Preview Box */}
        <div style={{ marginBottom: '14px' }}>
          <span style={labelStyle}>Message Preview</span>
          <div className="message-preview-box" style={{ background: 'rgba(0, 0, 0, 0.35)', border: '1px solid rgba(59, 130, 246, 0.15)', borderRadius: '10px', padding: '12px', fontSize: '13px', color: '#F0F6FC', whiteSpace: 'pre-wrap', lineHeight: 1.5, wordBreak: 'break-word' }}>
            {messageText}
          </div>
        </div>

        {websiteSent && (
          <div style={{ marginBottom: '12px', padding: '8px 10px', borderRadius: '8px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34D399', fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle size={15} />
            <span>Message sent to the member's portal.</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px', paddingTop: '12px', borderTop: '1px solid rgba(59, 130, 246, 0.12)' }}>
          <button type="button" onClick={handleSendOnlyWhatsApp} style={actionBtn('rgba(16, 185, 129, 0.12)', '#10B981', 'rgba(16, 185, 129, 0.35)')}>
            <MessageCircle size={15} /> {reminder.messaged ? 'WhatsApp Again' : 'WhatsApp'}
          </button>
          <button type="button" onClick={handleSendToWebsite} style={actionBtn('rgba(59, 130, 246, 0.1)', '#60A5FA', 'rgba(59, 130, 246, 0.3)')}>
            <Globe size={15} /> Member Panel
          </button>
          <button type="button" onClick={handleSendToBoth} style={{ ...actionBtn('#3B82F6', '#ffffff', '#3B82F6'), gridColumn: 'span 2' }}>
            <Send size={15} /> Send to Both
          </button>
          <button type="button" onClick={onClose} style={{ ...actionBtn('transparent', '#8CA0BA', 'rgba(255, 255, 255, 0.1)'), gridColumn: 'span 2', minHeight: '40px', fontWeight: 600 }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
