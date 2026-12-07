import React, { useState, useEffect, useRef } from 'react';
import {
  X, Phone, MessageCircle, Calendar, ReceiptText, Activity, RefreshCw,
  CreditCard, Camera, Image, Loader2, User, Send, Globe, CheckCircle2,
  AlertTriangle, Clock, Flame
} from 'lucide-react';
import { GymStore, apiFetch } from '../../lib/storage.js';
import { formatDate, getDaysRemaining, getMembershipStatus, getPlanTag } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { calculateStreak } from '../../lib/streak.js';
import { cleanPhoneForWhatsApp, cleanPhoneForTel } from '../../lib/phone.js';
import InvoiceModal from '../modals/InvoiceModal.jsx';
import ProfilePhotoViewerModal from '../common/ProfilePhotoViewerModal.jsx';
import { compressAndResizeImage } from '../../lib/image.js';
import Avatar from '../common/Avatar.jsx';

const TEMPLATES = [
  { id: 'welcome', label: 'Welcome', icon: '👋' },
  { id: 'invoice', label: 'Invoice', icon: '📄' },
  { id: 'payment', label: 'Payment Pending', icon: '💳' },
  { id: '3days', label: '3-Day Expiry', icon: '⏳' },
  { id: '7days', label: '7-Day Expiry', icon: '📅' },
  { id: 'expired', label: 'Expired (Streak)', icon: '🔥' },
  { id: 'custom', label: 'Custom', icon: '✏️' },
];

export default function MemberDetailModal({ member, onRenewClick, onClose }) {
  const [activeTab, setActiveTab] = useState('overview'); // overview, history, payments, attendance, invoices
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Profile Photo State
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(member?.avatar_url || null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // In-App Message Composer State
  const [showMessageComposer, setShowMessageComposer] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState('welcome');
  const [composerText, setComposerText] = useState('');
  const [portalSentAlert, setPortalSentAlert] = useState(false);

  // Admin Membership Pause State
  const [showAdminPauseModal, setShowAdminPauseModal] = useState(false);
  const [adminPauseDays, setAdminPauseDays] = useState(30);
  const [pauseLoading, setPauseLoading] = useState(false);
  const [, setDetailTick] = useState(0);

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setDetailTick(t => t + 1);
    });
    return unsub;
  }, []);

  useEffect(() => {
    setCurrentAvatarUrl(member?.avatar_url || null);
  }, [member?.avatar_url]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !selectedInvoice && !showPhotoViewer) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, selectedInvoice, showPhotoViewer]);

  if (!member) return null;

  const currentMembership = GymStore.getCurrentMembershipForUser(member.id);
  const membershipHistory = GymStore.getUserMemberships(member.id);
  const userInvoices = GymStore.getUserInvoices(member.id);
  const userPayments = GymStore.getUserPayments(member.id);
  const attendanceLogs = GymStore.getUserAttendance(member.id);
  const streak = calculateStreak(attendanceLogs);

  const daysRemaining = currentMembership ? getDaysRemaining(currentMembership.end_date) : 0;
  const isPaused = currentMembership ? (currentMembership.status === 'paused' || currentMembership.membershipStatus === 'paused') : false;
  const status = currentMembership ? (isPaused ? 'paused' : getMembershipStatus(currentMembership.end_date)) : 'none';
  const isExpired = !isPaused && Boolean(currentMembership) && daysRemaining <= 0;
  const renewalQuote = GymStore.getRenewalQuote(currentMembership);
  const reminderInfo = GymStore.getReminderInfo(member);
  const isActive = currentMembership && !isPaused && !isExpired;

  const handleAdminPause = async () => {
    if (!currentMembership) return;
    setPauseLoading(true);
    try {
      await GymStore.pauseMembership(currentMembership.id, Number(adminPauseDays) || 30);
      setShowAdminPauseModal(false);
    } catch (err) {
      alert(err.message || 'Failed to pause membership.');
    } finally {
      setPauseLoading(false);
    }
  };

  const handleAdminResume = async () => {
    if (!currentMembership) return;
    if (!window.confirm('Resume membership now? Floor access will be immediately reactivated.')) return;
    setPauseLoading(true);
    try {
      await GymStore.resumeMembership(currentMembership.id);
    } catch (err) {
      alert(err.message || 'Failed to resume membership.');
    } finally {
      setPauseLoading(false);
    }
  };

  // Template text generator
  const getTemplateText = (templateId) => {
    const plan = getPlanTag(currentMembership);
    const bal = formatCurrency(currentMembership?.balance_amount || 0);
    const fin = formatCurrency(currentMembership?.final_amount || currentMembership?.amount_snapshot || 0);
    const expDate = currentMembership?.end_date ? formatDate(currentMembership.end_date) : 'soon';
    const invNo = userInvoices[0]?.invoice_number || 'FP-INV';
    const streakCount = streak.currentStreak || streak.longestStreak || 0;
    const renewalLine = ` Renewal: ${renewalQuote.planName} at ${formatCurrency(renewalQuote.amount)}.`;

    switch (templateId) {
      case 'welcome':
        return `Hi ${member.full_name}, welcome to Fit Plus Gym! Your ${plan} membership is officially active. Start building your athletic streak today!`;
      case 'invoice':
        return `Hi ${member.full_name}, your invoice #${invNo} for ${plan} (Final Amount: ${fin}, Balance: ${bal}) is ready at Fit Plus Gym.`;
      case 'payment':
        return `Hi ${member.full_name}, this is a reminder regarding your pending balance of ${bal} for your ${plan} membership at Fit Plus Gym. Please clear the balance at your earliest convenience.`;
      case '3days':
        return `Hey ${member.username}, your Fit Plus membership expires in 3 days on ${expDate}. Renew it to continue your fitness journey and progress without interruption.${renewalLine}`;
      case '7days':
        return `Hey ${member.username}, your Fit Plus membership expires in 7 days on ${expDate}. Renew it to keep your momentum going and maintain your workout routine.${renewalLine}`;
      case 'expired':
        return `Hey ${member.username}, your Fit Plus membership expired on ${expDate}. Every champion faces pauses, but consistency is where real results live! Renew whenever you're ready to restart your training streak (${streakCount} day peak) and crush your next goal with us. We're in your corner!${renewalLine}`;
      case 'custom':
      default:
        return `Hi ${member.full_name}, this is Fit Plus Gym. We hope your workout journey is going strong!`;
    }
  };

  // Initialize composer text when opening composer or changing template
  const handleSelectTemplate = (templateId) => {
    setSelectedTemplate(templateId);
    setComposerText(getTemplateText(templateId));
  };

  const handleToggleComposer = () => {
    const nextState = !showMessageComposer;
    setShowMessageComposer(nextState);
    if (nextState && !composerText) {
      setComposerText(getTemplateText(selectedTemplate));
    }
  };

  // Send Action 1: Member Panel Only
  const handleSendToPortal = () => {
    const textToSend = composerText || getTemplateText(selectedTemplate);
    GymStore.sendMemberSplashMessage({
      userId: member.id,
      type: selectedTemplate.includes('expir') ? 'expiry' : selectedTemplate === 'payment' ? 'payment' : 'owner_message',
      title: 'Notice from Fit Plus Gym',
      message: textToSend
    });
    setPortalSentAlert(true);
    setTimeout(() => setPortalSentAlert(false), 4000);
    GymStore.markMemberMessaged(member.id, selectedTemplate);
  };

  // Send Action 2: WhatsApp Only
  const handleSendWhatsAppOnly = () => {
    const textToSend = composerText || getTemplateText(selectedTemplate);
    const cleanPhone = cleanPhoneForWhatsApp(member.mobile);
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(textToSend)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    GymStore.markMemberMessaged(member.id, selectedTemplate);
  };

  // Send Action 3: Send to Both (Member Panel + WhatsApp)
  const handleSendToBoth = () => {
    const textToSend = composerText || getTemplateText(selectedTemplate);
    GymStore.sendMemberSplashMessage({
      userId: member.id,
      type: selectedTemplate.includes('expir') ? 'expiry' : selectedTemplate === 'payment' ? 'payment' : 'owner_message',
      title: 'Notice from Fit Plus Gym',
      message: textToSend
    });
    setPortalSentAlert(true);
    setTimeout(() => setPortalSentAlert(false), 4000);

    const cleanPhone = cleanPhoneForWhatsApp(member.mobile);
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(textToSend)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    GymStore.markMemberMessaged(member.id, selectedTemplate);
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      setUploadingPhoto(true);
      setPhotoError('');
      const { dataUrl } = await compressAndResizeImage(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.85 });

      const uploadRes = await apiFetch('/api/admin/cms?type=upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: dataUrl,
          folder: 'member-avatars',
          fileName: `${member.username || member.id}-${Date.now()}.jpg`,
          contentType: 'image/jpeg'
        })
      });
      const uploadJson = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || !uploadJson.success || !uploadJson.url) {
        throw new Error(uploadJson.error || 'Failed to upload photo to storage.');
      }

      const newUrl = uploadJson.url;
      await GymStore.updateMemberProfile(member.id, { avatar_url: newUrl });
      setCurrentAvatarUrl(newUrl);
    } catch (err) {
      setPhotoError(err.message || 'Failed to update member photo.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-card-xl" onClick={(e) => e.stopPropagation()}>
        {/* Header with Member Identity */}
        <div className="modal-detail-head">
          <div className="detail-member-identity flex items-start gap-3" style={{ width: '100%' }}>
            <div className="relative flex-shrink-0">
              <Avatar
                src={currentAvatarUrl}
                name={member.full_name}
                size="lg"
                onClick={() => currentAvatarUrl && setShowPhotoViewer(true)}
              />
              {uploadingPhoto && (
                <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center text-white" style={{ borderRadius: '50%' }}>
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="modal-title mb-0" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                  {member.full_name}
                </h2>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={onClose}
                  title="Close (X)"
                  aria-label="Close Modal"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="detail-meta-line mt-1 text-xs flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-primary font-bold bg-blue-500/10 px-1.5 py-0.5 rounded border border-blue-500/20" style={{ color: '#60A5FA' }}>
                  GYM-ID: #{String(member.id).slice(0, 8).toUpperCase()}
                </span>
                <span>·</span>
                <span className="font-mono text-primary">@{member.username}</span>
                <span>·</span>
                <span>{member.mobile}</span>
                <span>·</span>
                <span className="text-muted">Joined {formatDate(member.created_at)}</span>
              </div>

              {/* Admin Photo Controls */}
              <div className="mt-2 flex items-center gap-2 flex-wrap text-xs">
                <input
                  type="file"
                  ref={galleryInputRef}
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn-ghost-sm py-1 px-2 text-xs flex items-center gap-1"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  title="Upload / Change Photo from Gallery"
                >
                  <Image size={13} /> {currentAvatarUrl ? 'Change' : 'Add Photo'}
                </button>
                <button
                  type="button"
                  className="btn-ghost-sm py-1 px-2 text-xs flex items-center gap-1"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  title="Take Photo with Device Camera"
                >
                  <Camera size={13} /> Camera
                </button>
                {currentAvatarUrl && (
                  <button
                    type="button"
                    className="btn-ghost-sm py-1 px-2 text-xs text-primary"
                    onClick={() => setShowPhotoViewer(true)}
                  >
                    View Full
                  </button>
                )}
              </div>
              {photoError && <p className="text-xs text-red mt-1">{photoError}</p>}
            </div>
          </div>
        </div>

        {/* 2x2 Quick Action Grid */}
        <div className="member-quick-actions-grid">
          <button
            type="button"
            className="quick-action-btn quick-action-renew"
            onClick={() => { onClose(); onRenewClick(member); }}
          >
            <RefreshCw size={17} />
            <span>Renew Plan</span>
          </button>

          <button
            type="button"
            data-testid="detail-modal-message-btn"
            className={`quick-action-btn quick-action-message ${showMessageComposer ? 'active' : ''}`}
            onClick={handleToggleComposer}
          >
            <MessageCircle size={17} />
            <span>{showMessageComposer ? 'Hide Message' : reminderInfo.messaged ? 'Message Again' : 'Message'}</span>
          </button>

          <a
            href={`tel:${cleanPhoneForTel(member.mobile)}`}
            className="quick-action-btn quick-action-call"
            title="Call Member"
          >
            <Phone size={17} />
            <span>Call</span>
          </a>

          <button
            type="button"
            className="quick-action-btn quick-action-invoice"
            onClick={() => {
              if (userInvoices && userInvoices.length > 0) {
                setSelectedInvoice(userInvoices[0]);
              } else {
                alert('No invoices on file for this member.');
              }
            }}
          >
            <ReceiptText size={17} />
            <span>Latest Invoice</span>
          </button>
        </div>

        {reminderInfo.messaged && (
          <div style={{ margin: '8px 0', fontSize: '12px', fontWeight: 600, color: '#34D399' }}>
            ✓ Already messaged on {formatDate(reminderInfo.at)}
          </div>
        )}

        {/* Expandable In-App Message Composer */}
        {showMessageComposer && (
          <div className="message-composer-card animate-rise-1">
            <div className="flex items-center justify-between mb-2">
              <span className="eyebrow" style={{ color: '#3B82F6', margin: 0 }}>
                MESSAGE COMPOSER · {member.full_name}
              </span>
              <span className="text-xs text-muted">Dual-dispatch: WhatsApp + Member Portal</span>
            </div>

            {/* Template Selector Chips */}
            <div className="composer-template-chips">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className={`composer-template-chip ${selectedTemplate === tpl.id ? 'active' : ''}`}
                  onClick={() => handleSelectTemplate(tpl.id)}
                >
                  <span style={{ marginRight: '4px' }}>{tpl.icon}</span>
                  {tpl.label}
                </button>
              ))}
            </div>

            {/* Editable Textarea (min 120px, dark styling) */}
            <textarea
              className="composer-textarea"
              rows={4}
              placeholder={`Write message to ${member.full_name}...`}
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
            />

            {/* Confirmation Banner */}
            {portalSentAlert && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 14px',
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  borderRadius: '10px',
                  color: '#10B981',
                  fontSize: '12px',
                  fontWeight: 700,
                  marginBottom: '12px',
                }}
              >
                <CheckCircle2 size={16} />
                <span>Message active on Member Portal notifications & splash!</span>
              </div>
            )}

            {/* 3 Delivery Options: Send to Member Panel, Send to WhatsApp, Send to Both */}
            <div className="composer-actions-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={handleSendToPortal}
                style={{
                  backgroundColor: 'rgba(59, 130, 246, 0.15)',
                  borderColor: 'rgba(59, 130, 246, 0.4)',
                  color: '#60A5FA',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  minHeight: '40px',
                  padding: '8px 12px',
                }}
              >
                <Globe size={15} />
                <span>Send to Member Panel</span>
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={handleSendWhatsAppOnly}
                style={{
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  borderColor: 'rgba(16, 185, 129, 0.4)',
                  color: '#10B981',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  minHeight: '40px',
                  padding: '8px 12px',
                }}
              >
                <MessageCircle size={15} />
                <span>Send to WhatsApp</span>
              </button>

              <button
                type="button"
                className="btn-primary"
                onClick={handleSendToBoth}
                style={{
                  backgroundColor: '#3B82F6',
                  borderColor: '#3B82F6',
                  color: '#ffffff',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 700,
                  minHeight: '40px',
                  padding: '8px 12px',
                  boxShadow: '0 0 12px rgba(59, 130, 246, 0.35)',
                }}
              >
                <Send size={15} />
                <span>Send to Both</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="detail-tabs-bar">
          <button
            className={`detail-tab ${activeTab === 'overview' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview & Plan
          </button>
          <button
            className={`detail-tab ${activeTab === 'history' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            Membership History ({membershipHistory.length})
          </button>
          <button
            className={`detail-tab ${activeTab === 'payments' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            Payments ({userPayments.length})
          </button>
          <button
            className={`detail-tab ${activeTab === 'attendance' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('attendance')}
          >
            Attendance Logs ({attendanceLogs.length})
          </button>
          <button
            className={`detail-tab ${activeTab === 'invoices' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('invoices')}
          >
            Invoices ({userInvoices.length})
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="detail-tab-content">
            <div className="detail-cards-grid">
              {/* Active Plan & Financials Box */}
              <div className="admin-detail-box">
                <span className="eyebrow">CURRENT MEMBERSHIP & FINANCIALS</span>
                {currentMembership ? (
                  <>
                    <div className="flex justify-between items-center mt-2">
                      <h3 className="text-xl font-bold">{getPlanTag(currentMembership)}</h3>
                      {isPaused ? (
                        <span className="status-pill" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#C084FC', border: '1px solid rgba(168, 85, 247, 0.3)' }}>
                          ⏸ PAUSED
                        </span>
                      ) : isExpired ? (
                        <span className="status-pill pill-expired">
                          ❌ EXPIRED
                        </span>
                      ) : (
                        <span className="status-pill pill-active">
                          ✅ ACTIVE
                        </span>
                      )}
                    </div>

                    {/* Pause Status & Controls Strip */}
                    <div style={{
                      marginTop: '10px',
                      padding: '10px 12px',
                      background: isPaused ? 'rgba(168, 85, 247, 0.08)' : 'rgba(59, 130, 246, 0.06)',
                      borderRadius: '8px',
                      border: `1px solid ${isPaused ? 'rgba(168, 85, 247, 0.25)' : 'rgba(59, 130, 246, 0.15)'}`
                    }}>
                      {isPaused ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <div>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#C084FC' }}>
                              ⏸ Membership Paused
                            </div>
                            <div style={{ fontSize: '11px', color: '#8CA0BA', marginTop: '2px' }}>
                              Paused On: {formatDate(currentMembership.pausedOn || currentMembership.updated_at)}
                            </div>
                            <div style={{ fontSize: '11px', color: '#8CA0BA' }}>
                              Auto-Resume: {formatDate(currentMembership.autoResumeDate)}
                            </div>
                            <div style={{ fontSize: '11px', fontWeight: 600, color: '#CBD5E1', marginTop: '2px' }}>
                              Days Left in Pause: {Math.max(0, getDaysRemaining(currentMembership.autoResumeDate))} day(s)
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={pauseLoading}
                            onClick={handleAdminResume}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '6px',
                              background: '#10B981',
                              border: 'none',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              flexShrink: 0
                            }}
                          >
                            {pauseLoading ? <Loader2 size={13} className="spin" /> : null}
                            Resume Now
                          </button>
                        </div>
                      ) : isActive ? (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#F0F6FC' }}>
                              Status: Active
                            </div>
                            <div style={{ fontSize: '11px', color: '#8CA0BA' }}>
                              Floor privileges active until {formatDate(currentMembership.end_date)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAdminPauseModal(true)}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '6px',
                              background: 'rgba(168, 85, 247, 0.15)',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              color: '#C084FC',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              flexShrink: 0
                            }}
                          >
                            Pause Membership
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#EF4444' }}>
                            ❌ Status: Expired
                          </span>
                          <button
                            type="button"
                            onClick={() => onRenewClick && onRenewClick(member)}
                            className="btn-ghost"
                            style={{ padding: '4px 10px', fontSize: '11px', color: '#3B82F6' }}
                          >
                            Renew Now →
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="mt-3 text-sm space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-muted">Original Base:</span>
                        <strong className="font-mono">{formatCurrency(currentMembership.original_amount || currentMembership.final_amount || currentMembership.amount_snapshot)}</strong>
                      </div>
                      {Number(currentMembership.discount_amount) > 0 && (
                        <div className="flex justify-between text-green">
                          <span>Discount Applied:</span>
                          <strong className="font-mono">- {formatCurrency(currentMembership.discount_amount)}</strong>
                        </div>
                      )}
                      <div className="flex justify-between font-bold border-t pt-1">
                        <span>Final Amount:</span>
                        <strong className="font-mono">{formatCurrency(currentMembership.final_amount || currentMembership.amount_snapshot)}</strong>
                      </div>
                      <div className="flex justify-between text-green font-bold">
                        <span>Amount Paid:</span>
                        <strong className="font-mono">{formatCurrency(currentMembership.paid_amount ?? (currentMembership.final_amount || currentMembership.amount_snapshot))}</strong>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span>Balance Due:</span>
                        <strong className={Number(currentMembership.balance_amount) > 0 ? 'text-orange font-mono' : 'text-green font-mono'}>
                          {Number(currentMembership.balance_amount) > 0 ? formatCurrency(currentMembership.balance_amount) : '₹0 (Settled)'}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Payment Status:</span>
                        <span className={`status-pill pill-${currentMembership.payment_status || 'paid'}`}>
                          {(currentMembership.payment_status || 'PAID').toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Validity Window:</span>
                        <strong>{formatDate(currentMembership.start_date)} to {formatDate(currentMembership.end_date)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Days Remaining:</span>
                        <strong className={isPaused ? 'text-purple' : daysRemaining <= 7 ? 'text-orange' : 'text-green'}>
                          {isPaused ? `Paused (Auto-resume: ${formatDate(currentMembership.autoResumeDate)})` : `${daysRemaining} days`}
                        </strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-muted mt-2">No active membership assigned.</p>
                )}
              </div>

              {/* Attendance & Streak Box */}
              <div className="admin-detail-box">
                <span className="eyebrow">ATTENDANCE & STREAK</span>
                <div className="stats-mini-row mt-2">
                  <div>
                    <span className="text-xs text-muted block">Current Streak</span>
                    <strong className="text-2xl text-orange">🔥 {streak.currentStreak}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-muted block">Longest Streak</span>
                    <strong className="text-2xl">{streak.longestStreak}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-muted block">Total Visits</span>
                    <strong className="text-2xl">{attendanceLogs.length}</strong>
                  </div>
                </div>
                <p className="text-xs text-muted mt-3">
                  Last check-in: <strong>{streak.lastCheckInDate ? formatDate(streak.lastCheckInDate) : 'Never'}</strong>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Membership History (Responsive Mobile Cards) */}
        {activeTab === 'history' && (
          <div className="detail-tab-content">
            <div className="detail-cards-stack">
              {membershipHistory.length > 0 ? (
                membershipHistory.map((m) => {
                  const memStatus = getMembershipStatus(m.end_date);
                  return (
                    <div key={m.id} className="responsive-record-card">
                      <div className="record-card-head">
                        <div>
                          <strong className="text-base text-white">{getPlanTag(m)}</strong>
                          <div className="text-xs text-muted mt-0.5">
                            {formatDate(m.start_date)} to {formatDate(m.end_date)}
                          </div>
                        </div>
                        <span className={`status-pill pill-${memStatus}`}>
                          {memStatus.toUpperCase()}
                        </span>
                      </div>

                      <div className="record-card-metrics">
                        <div>
                          <span className="record-label">Original</span>
                          <span className="font-mono text-muted">{formatCurrency(m.original_amount || m.final_amount || m.amount_snapshot)}</span>
                        </div>
                        <div>
                          <span className="record-label">Discount</span>
                          <span className="font-mono text-green">{Number(m.discount_amount) > 0 ? `- ${formatCurrency(m.discount_amount)}` : '₹0'}</span>
                        </div>
                        <div>
                          <span className="record-label">Final Amount</span>
                          <span className="font-mono font-bold text-white">{formatCurrency(m.final_amount || m.amount_snapshot)}</span>
                        </div>
                        <div>
                          <span className="record-label">Paid Amount</span>
                          <span className="font-mono font-bold text-green">{formatCurrency(m.paid_amount ?? (m.final_amount || m.amount_snapshot))}</span>
                        </div>
                        <div>
                          <span className="record-label">Balance Due</span>
                          <span className={`font-mono font-bold ${Number(m.balance_amount) > 0 ? 'text-orange' : 'text-green'}`}>
                            {Number(m.balance_amount) > 0 ? formatCurrency(m.balance_amount) : '₹0 (Settled)'}
                          </span>
                        </div>
                        <div>
                          <span className="record-label">Payment Status</span>
                          <span className={`status-pill pill-${m.payment_status || 'paid'}`}>
                            {(m.payment_status || 'PAID').toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-muted p-4 text-center">No membership history on file.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Payments History (Responsive Mobile Cards) */}
        {activeTab === 'payments' && (
          <div className="detail-tab-content">
            <div className="detail-cards-stack">
              {userPayments.length > 0 ? (
                userPayments.map((p) => (
                  <div key={p.id} className="responsive-record-card">
                    <div className="record-card-head">
                      <div>
                        <div className="text-xs text-muted uppercase font-mono">Payment Date</div>
                        <strong className="text-sm text-white">{formatDate(p.paid_at || p.created_at)}</strong>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-muted uppercase font-mono">Amount Collected</div>
                        <strong className="text-lg font-mono font-bold text-green">{formatCurrency(p.amount)}</strong>
                      </div>
                    </div>

                    <div className="record-card-metrics mt-2 pt-2 border-t border-border-color">
                      <div>
                        <span className="record-label">Method</span>
                        <span className="font-bold text-white">{p.payment_method || 'Direct Payment'}</span>
                      </div>
                      <div>
                        <span className="record-label">Reference</span>
                        <span className="font-mono text-xs text-muted">{p.reference || '—'}</span>
                      </div>
                      <div style={{ gridColumn: 'span 2' }}>
                        <span className="record-label">Memo / Notes</span>
                        <span className="text-xs text-muted">{p.notes || '—'}</span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted p-4 text-center">No individual payment receipts on file.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Attendance Logs (Responsive Mobile Cards) */}
        {activeTab === 'attendance' && (
          <div className="detail-tab-content">
            <div className="detail-cards-stack">
              {attendanceLogs.length > 0 ? (
                attendanceLogs.map((a) => (
                  <div key={a.id} className="responsive-record-card py-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#10B981' }} />
                        <strong className="text-sm text-white">{formatDate(a.check_in_date)}</strong>
                      </div>
                      <div className="text-xs font-mono text-muted">
                        {new Date(a.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <span className="text-green text-xs font-mono bg-green/10 px-2 py-0.5 rounded">
                        Check-In
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted p-4 text-center">No attendance check-ins logged yet.</p>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Invoices (Responsive Mobile Cards) */}
        {activeTab === 'invoices' && (
          <div className="detail-tab-content">
            <div className="detail-cards-stack">
              {userInvoices.length > 0 ? (
                userInvoices.map((inv) => (
                  <div key={inv.id} className="responsive-record-card">
                    <div className="record-card-head">
                      <div className="flex items-center gap-2">
                        <ReceiptText size={16} className="text-primary" />
                        <strong className="sheet-inv-no-badge">{inv.invoice_number}</strong>
                      </div>
                      <span className={`status-pill pill-${inv.payment_status || 'paid'}`}>
                        {(inv.payment_status || 'PAID').toUpperCase()}
                      </span>
                    </div>

                    <div className="record-card-metrics mt-2">
                      <div>
                        <span className="record-label">Final Amount</span>
                        <span className="font-mono font-bold text-white">{formatCurrency(inv.final_amount || inv.amount)}</span>
                      </div>
                      <div>
                        <span className="record-label">Paid</span>
                        <span className="font-mono font-bold text-green">{formatCurrency(inv.paid_amount ?? (inv.final_amount || inv.amount))}</span>
                      </div>
                      <div>
                        <span className="record-label">Balance</span>
                        <span className={`font-mono font-bold ${Number(inv.balance_amount) > 0 ? 'text-orange' : 'text-green'}`}>
                          {Number(inv.balance_amount) > 0 ? formatCurrency(inv.balance_amount) : '₹0'}
                        </span>
                      </div>
                      <div>
                        <span className="record-label">Generated Date</span>
                        <span className="text-xs text-muted">{formatDate(inv.generated_at)}</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-border-color flex justify-end">
                      <button
                        type="button"
                        className="btn-primary-sm"
                        onClick={() => setSelectedInvoice(inv)}
                      >
                        <ReceiptText size={14} /> View Invoice
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-muted p-4 text-center">No invoices generated for this member.</p>
              )}
            </div>
          </div>
        )}
      </div>

      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          member={member}
          isAdmin={true}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {showPhotoViewer && currentAvatarUrl && (
        <ProfilePhotoViewerModal
          photoUrl={currentAvatarUrl}
          name={member.full_name}
          username={member.username}
          onClose={() => setShowPhotoViewer(false)}
        />
      )}

      {/* ADMIN PAUSE MEMBERSHIP MODAL */}
      {showAdminPauseModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          boxSizing: 'border-box'
        }}>
          <div style={{
            background: '#0B1120',
            border: '1px solid rgba(168, 85, 247, 0.35)',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '420px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={20} color="#C084FC" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                  Pause Membership
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminPauseModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: 0, fontSize: '13px', color: '#8CA0BA', lineHeight: 1.5 }}>
              Specify the pause duration for <strong>{member.full_name}</strong>. The expiration date will automatically be extended by the selected number of days.
            </p>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#93C5FD', marginBottom: '6px' }}>
                Duration (Days)
              </label>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                {[15, 30, 60, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setAdminPauseDays(d)}
                    style={{
                      flex: 1,
                      padding: '6px 0',
                      borderRadius: '6px',
                      background: adminPauseDays === d ? '#8B5CF6' : 'rgba(255, 255, 255, 0.05)',
                      border: `1px solid ${adminPauseDays === d ? '#8B5CF6' : 'rgba(255, 255, 255, 0.1)'}`,
                      color: adminPauseDays === d ? '#ffffff' : '#8CA0BA',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    {d}d
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="1"
                max="365"
                value={adminPauseDays}
                onChange={(e) => setAdminPauseDays(Math.max(1, Math.min(365, parseInt(e.target.value) || 1)))}
                style={{
                  width: '100%',
                  height: '40px',
                  background: '#0E1424',
                  border: '1px solid rgba(59, 130, 246, 0.25)',
                  borderRadius: '8px',
                  color: '#ffffff',
                  padding: '0 12px',
                  fontSize: '14px',
                  fontWeight: 600,
                  boxSizing: 'border-box'
                }}
              />
              <span style={{ fontSize: '11px', color: '#64748B', display: 'block', marginTop: '4px' }}>
                Valid range: 1 to 365 days.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setShowAdminPauseModal(false)}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: '8px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#8CA0BA',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pauseLoading}
                onClick={handleAdminPause}
                style={{
                  flex: 2,
                  padding: '10px 0',
                  borderRadius: '8px',
                  background: '#8B5CF6',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  opacity: pauseLoading ? 0.6 : 1
                }}
              >
                {pauseLoading ? <Loader2 size={14} className="spin" /> : null}
                Confirm Pause
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
