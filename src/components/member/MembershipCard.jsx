import React, { useRef, useState } from 'react';
import { ArrowRight, Calendar, AlertCircle, CheckCircle2, RefreshCw, PauseCircle, Play, X, Check, Loader2 } from 'lucide-react';
import { formatDate, getDaysRemaining, getMembershipStatus, getPlanTag } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { GymStore } from '../../lib/storage.js';
import { 
  buildMemberRenewalRequestWhatsAppUrl, 
  buildMemberPauseRequestWhatsAppUrl, 
  buildMemberResumeRequestWhatsAppUrl 
} from '../../lib/whatsapp.js';

export default function MembershipCard({ membership, profile }) {
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [showEarlyResumeModal, setShowEarlyResumeModal] = useState(false);
  const [pauseDays, setPauseDays] = useState(15);
  const [pauseReason, setPauseReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!membership) {
    return (
      <article className="member-card empty-membership-card">
        <span className="eyebrow">MEMBERSHIP STATUS</span>
        <h3>No Active Membership</h3>
        <p>Please contact the Fit Plus front desk to activate your membership plan.</p>
      </article>
    );
  }

  const settings = GymStore.getSettings() || {};
  const isPauseEnabled = Boolean(settings.membershipPauseEnabled);
  const isPaused = membership.status === 'paused' || membership.membershipStatus === 'paused';
  const daysRemaining = getDaysRemaining(membership.end_date);
  const status = isPaused ? 'paused' : getMembershipStatus(membership.end_date);
  const isExpired = !isPaused && daysRemaining < 0;
  const isExpiringSoon = !isPaused && daysRemaining >= 0 && daysRemaining <= 7;
  const hasBalance = Number(membership.balance_amount) > 0;

  const handlePauseSubmit = async (e) => {
    if (e) e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await GymStore.createPauseRequest({
        memberId: profile?.id || membership.user_id,
        memberName: profile?.full_name || profile?.username || 'Member',
        memberPhone: profile?.mobile || '',
        daysRequested: Number(pauseDays) || 15,
        reason: pauseReason.trim()
      });
      const url = buildMemberPauseRequestWhatsAppUrl({
        memberName: profile?.full_name || profile?.username || 'Member',
        memberMobile: profile?.mobile || '',
        days: pauseDays,
        reason: pauseReason.trim()
      });
      window.open(url, '_blank', 'noopener,noreferrer');
      setShowPauseModal(false);
      setPauseReason('');
    } catch (err) {
      alert(err.message || 'Failed to submit pause request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEarlyResumeSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await GymStore.createResumeRequest({
        memberId: profile?.id || membership.user_id,
        memberName: profile?.full_name || profile?.username || 'Member',
        memberPhone: profile?.mobile || '',
        originalPauseEndDate: membership.autoResumeDate || null
      });
      const url = buildMemberResumeRequestWhatsAppUrl({
        memberName: profile?.full_name || profile?.username || 'Member',
        memberMobile: profile?.mobile || ''
      });
      window.open(url, '_blank', 'noopener,noreferrer');
      setShowEarlyResumeModal(false);
    } catch (err) {
      alert(err.message || 'Failed to submit resume request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <article
        className={`member-card primary-membership-card ${isExpired ? 'membership-expired-theme' : isExpiringSoon ? 'membership-expiring-theme' : isPaused ? 'membership-paused-theme' : ''}`}
      >
        <div className="card-top-row">
          <span className="eyebrow">
            MEMBERSHIP
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {isPaused ? (
              <div className="status-pill" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#C084FC', border: '1px solid rgba(168, 85, 247, 0.3)' }}>
                <PauseCircle size={12} /> PAUSED
              </div>
            ) : (
              <div className={`status-pill pill-${status}`}>
                {isExpired ? (
                  <><AlertCircle size={12} /> EXPIRED</>
                ) : isExpiringSoon ? (
                  <><AlertCircle size={12} /> {daysRemaining} DAYS LEFT</>
                ) : (
                  <><CheckCircle2 size={12} /> ACTIVE</>
                )}
              </div>
            )}
            {hasBalance && (
              <span
                className="status-pill pill-partially_paid"
                style={{
                  fontSize: '9px',
                  padding: '2px 6px',
                  fontWeight: 800,
                  borderRadius: '4px',
                  letterSpacing: '0.04em',
                  lineHeight: 1.2
                }}
              >
                PARTIALLY PAID
              </span>
            )}
          </div>
        </div>

        <h2 className="membership-plan-heading">{getPlanTag(membership)}</h2>

        {/* Countdown Badge */}
        <div className="days-remaining-badge" style={isPaused ? { borderColor: 'rgba(168, 85, 247, 0.4)', background: 'rgba(168, 85, 247, 0.08)' } : {}}>
          {isPaused ? (
            <div>
              <strong style={{ color: '#C084FC' }}>⏸ MEMBERSHIP PAUSED</strong>
              {membership.autoResumeDate && (
                <div style={{ fontSize: '11px', color: '#CBD5E1', marginTop: '4px' }}>
                  Pause ends on: {formatDate(membership.autoResumeDate)}
                </div>
              )}
            </div>
          ) : (
            <strong>
              {isExpired
                ? 'MEMBERSHIP EXPIRED'
                : isExpiringSoon
                ? `⚠️ ${daysRemaining} DAY${daysRemaining === 1 ? '' : 'S'} REMAINING`
                : `${daysRemaining} DAY${daysRemaining === 1 ? '' : 'S'} REMAINING`}
            </strong>
          )}
        </div>

        {/* Urgency Alert Strip if expiring soon */}
        {isExpiringSoon && (
          <div className="membership-urgency-strip">
            <span>🫥 Renew your membership to continue your progress without interruption.</span>
          </div>
        )}

        {/* Dates & Financials */}
        <div className="membership-dates-row">
          <div className="date-col">
            <span className="date-label">Started</span>
            <div className="date-val">
              <Calendar size={13} className="text-green" />
              <span>{formatDate(membership.start_date)}</span>
            </div>
          </div>

          <div className="date-col">
            <span className="date-label">{isPaused ? 'Resume Date' : 'Valid Until'}</span>
            <div className="date-val">
              <Calendar size={13} className="text-green" />
              <span>{formatDate(isPaused ? (membership.autoResumeDate || membership.end_date) : membership.end_date)}</span>
            </div>
          </div>

          <div className="date-col">
            <span className="date-label">Agreed Amount</span>
            <div className="date-val">
              <strong>{formatCurrency(membership.final_amount || membership.amount_snapshot || membership.amount || 0)}</strong>
            </div>
          </div>
        </div>

        <div className="membership-actions-row" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {isPaused ? (
            <button
              type="button"
              onClick={() => setShowEarlyResumeModal(true)}
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '10px',
                background: 'rgba(168, 85, 247, 0.15)',
                border: '1px solid rgba(168, 85, 247, 0.4)',
                color: '#C084FC',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <Play size={15} />
              <span>REQUEST EARLY RESUME</span>
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <a 
                href={buildMemberRenewalRequestWhatsAppUrl({ username: profile?.username || 'member' })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-renew-membership"
                style={{ flex: 1 }}
                onClick={(e) => e.stopPropagation()}
              >
                <RefreshCw size={15} />
                <span>RENEW MEMBERSHIP</span>
                <ArrowRight size={16} />
              </a>

              {isPauseEnabled && !isExpired && (
                <button
                  type="button"
                  onClick={() => setShowPauseModal(true)}
                  style={{
                    padding: '0 14px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#8CA0BA',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <PauseCircle size={14} />
                  <span>Request Pause</span>
                </button>
              )}
            </div>
          )}
        </div>
      </article>

      {/* PAUSE REQUEST MODAL */}
      {showPauseModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          boxSizing: 'border-box'
        }}>
          <div style={{
            background: '#0B1120',
            border: '1px solid rgba(168, 85, 247, 0.3)',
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
                <PauseCircle size={20} color="#C084FC" />
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                  Request Membership Pause
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPauseModal(false)}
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

            <form onSubmit={handlePauseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#93C5FD', marginBottom: '6px' }}>
                  Pause Duration (Days)
                </label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  {[7, 15, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setPauseDays(d)}
                      style={{
                        flex: 1,
                        padding: '6px 0',
                        borderRadius: '6px',
                        background: pauseDays === d ? '#8B5CF6' : 'rgba(255, 255, 255, 0.05)',
                        border: `1px solid ${pauseDays === d ? '#8B5CF6' : 'rgba(255, 255, 255, 0.1)'}`,
                        color: pauseDays === d ? '#ffffff' : '#8CA0BA',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      {d} Days
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={pauseDays}
                  onChange={(e) => setPauseDays(Math.max(1, Math.min(90, parseInt(e.target.value) || 1)))}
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
                  Minimum 1 day, maximum 90 days. Expiry date will be extended upon approval.
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#93C5FD', marginBottom: '6px' }}>
                  Reason (Optional)
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g. Traveling, health recovery, exams..."
                  value={pauseReason}
                  onChange={(e) => setPauseReason(e.target.value)}
                  style={{
                    width: '100%',
                    background: '#0E1424',
                    border: '1px solid rgba(59, 130, 246, 0.25)',
                    borderRadius: '8px',
                    color: '#ffffff',
                    padding: '8px 12px',
                    fontSize: '13px',
                    boxSizing: 'border-box',
                    resize: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowPauseModal(false)}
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
                  type="submit"
                  disabled={submitting}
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
                    opacity: submitting ? 0.6 : 1
                  }}
                >
                  {submitting ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EARLY RESUME MODAL */}
      {showEarlyResumeModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          boxSizing: 'border-box'
        }}>
          <div style={{
            background: '#0B1120',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '400px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Play size={20} color="#10B981" />
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                Request Early Resume
              </h3>
            </div>
            <p style={{ margin: 0, fontSize: '13px', color: '#8CA0BA', lineHeight: 1.5 }}>
              Are you ready to resume your workouts early? This will notify gym management and reopen your floor access upon approval.
            </p>
            <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
              <button
                type="button"
                onClick={() => setShowEarlyResumeModal(false)}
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
                disabled={submitting}
                onClick={handleEarlyResumeSubmit}
                style={{
                  flex: 2,
                  padding: '10px 0',
                  borderRadius: '8px',
                  background: '#10B981',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  opacity: submitting ? 0.6 : 1
                }}
              >
                {submitting ? <Loader2 size={14} className="spin" /> : <Check size={14} />}
                Confirm & Send
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
