import React, { useState } from 'react';
import { X, MessageCircle, Send, CheckCircle, Smartphone, Globe, ExternalLink } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatCurrency } from '../../lib/invoice.js';
import { cleanPhoneForWhatsApp } from '../../lib/phone.js';

export default function AdminMessageModal({ member, onClose }) {
  if (!member) return null;

  const currentMem = GymStore.getCurrentMembershipForUser(member.id);
  const bal = Number(currentMem?.balance_amount || 0);
  const plan = currentMem?.plan_name_snapshot || 'Gym';

  const [selectedTemplate, setSelectedTemplate] = useState('general');
  const [customText, setCustomText] = useState('');
  const [websiteSent, setWebsiteSent] = useState(false);

  const getMessageContent = () => {
    switch (selectedTemplate) {
      case '3days':
        return `Hey ${member.username}, your Fit Plus membership is expiring soon in 3 days. Renew it to continue your fitness journey and progress.`;
      case '7days':
        return `Hey ${member.username}, your Fit Plus membership expires in 7 days. Renew it to continue your Fit Plus journey.`;
      case 'today':
        return `Hey ${member.username}, your Fit Plus membership expires today. Please renew to continue your fitness journey.`;
      case 'expired':
        return `Hey ${member.username}, your Fit Plus membership has expired. Renew your membership to continue your Fit Plus journey.`;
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
  };

  const handleSendOnlyWhatsApp = () => {
    const cleanPhone = cleanPhoneForWhatsApp(member.mobile);
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleSendToBoth = () => {
    handleSendToWebsite();
    handleSendOnlyWhatsApp();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card max-w-lg" onClick={(e) => e.stopPropagation()}>
        {/* Large Visible Close Button */}
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          title="Close / Cancel (X)"
          aria-label="Close"
        >
          <X size={22} />
        </button>

        <div className="modal-header-section mb-4">
          <span className="eyebrow text-green">MEMBER COMMUNICATION</span>
          <h2 className="modal-title">Message: {member.full_name}</h2>
          <p className="modal-subtitle">
            @{member.username} · {member.mobile}
          </p>
        </div>

        {/* Template Selector */}
        <div className="form-group mb-3">
          <label className="text-xs uppercase font-mono font-bold text-muted mb-1 block">
            Choose Message Template
          </label>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              className={`p-2.5 rounded text-left border transition-all ${selectedTemplate === 'general' ? 'bg-green/10 border-green text-green font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('general')}
            >
              💬 General Greeting
            </button>
            <button
              type="button"
              className={`p-2.5 rounded text-left border transition-all ${selectedTemplate === '3days' ? 'bg-orange/10 border-orange text-orange font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('3days')}
            >
              ⏳ 3-Day Expiry Notice
            </button>
            <button
              type="button"
              className={`p-2.5 rounded text-left border transition-all ${selectedTemplate === '7days' ? 'bg-orange/10 border-orange text-orange font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('7days')}
            >
              📅 7-Day Expiry Notice
            </button>
            <button
              type="button"
              className={`p-2.5 rounded text-left border transition-all ${selectedTemplate === 'today' ? 'bg-red/10 border-red text-red font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('today')}
            >
              🚨 Expires Today
            </button>
            <button
              type="button"
              className={`p-2.5 rounded text-left border transition-all ${selectedTemplate === 'expired' ? 'bg-red/10 border-red text-red font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('expired')}
            >
              ⛔ Membership Expired
            </button>
            <button
              type="button"
              className={`p-2.5 rounded text-left border transition-all ${selectedTemplate === 'payment' ? 'bg-orange/10 border-orange text-orange font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('payment')}
            >
              💳 Payment Reminder
            </button>
            <button
              type="button"
              className={`p-2.5 rounded text-left border col-span-2 transition-all ${selectedTemplate === 'custom' ? 'bg-green/10 border-green text-green font-bold' : 'bg-card border-border-color text-cream'}`}
              onClick={() => setSelectedTemplate('custom')}
            >
              ✏️ Custom Message
            </button>
          </div>
        </div>

        {selectedTemplate === 'custom' && (
          <div className="form-group mb-3">
            <label className="text-xs uppercase font-mono font-bold text-muted mb-1 block">
              Type Custom Message
            </label>
            <textarea
              className="w-full bg-input-bg border border-border-color rounded p-2.5 text-sm text-white"
              rows={3}
              placeholder={`Write message to ${member.full_name}...`}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
            />
          </div>
        )}

        {/* Live Preview Box */}
        <div className="form-group mb-4">
          <label className="text-xs uppercase font-mono font-bold text-muted mb-1 block">
            Message Preview
          </label>
          <div className="bg-black/40 border border-border-color rounded p-3 text-sm text-white font-mono whitespace-pre-wrap leading-relaxed">
            {messageText}
          </div>
        </div>

        {websiteSent && (
          <div className="p-2.5 mb-3 bg-green/10 border border-green rounded flex items-center gap-2 text-green text-xs font-bold animate-rise-1">
            <CheckCircle size={15} />
            <span>Message sent and active on Member's Website Splash!</span>
          </div>
        )}

        {/* 3 Explicit Action Buttons: Send to Member Panel, Send on WhatsApp, Send to Both */}
        <div className="flex flex-col gap-2 pt-2 border-t border-border-color">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              className="btn-ghost flex items-center justify-center gap-1.5 text-xs font-bold"
              onClick={handleSendToWebsite}
              title="Show announcement on member panel"
            >
              <Globe size={14} /> Send to Member Panel
            </button>

            <button
              type="button"
              className="btn-ghost flex items-center justify-center gap-1.5 text-xs font-bold text-green border-green/30"
              onClick={handleSendOnlyWhatsApp}
              title="Send on WhatsApp"
            >
              <MessageCircle size={14} /> Send on WhatsApp
            </button>

            <button
              type="button"
              className="btn-primary flex items-center justify-center gap-1.5 text-xs font-bold"
              onClick={handleSendToBoth}
              title="Send to both Member Panel and WhatsApp"
            >
              <Send size={14} /> Send to Both
            </button>
          </div>

          <button
            type="button"
            className="btn-ghost w-full text-xs text-muted mt-1"
            onClick={onClose}
          >
            Close / Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
