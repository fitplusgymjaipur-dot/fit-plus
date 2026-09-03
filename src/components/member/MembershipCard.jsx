import React, { useRef, useState } from 'react';
import { ArrowRight, Calendar, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp.js';

export default function MembershipCard({ membership, profile }) {
  const cardRef = useRef(null);
  const [tiltStyle, setTiltStyle] = useState({});
  const timeoutRef = useRef(null);

  if (!membership) {
    return (
      <article className="member-card empty-membership-card">
        <span className="eyebrow">MEMBERSHIP STATUS</span>
        <h3>No Active Membership</h3>
        <p>Please contact the Fit Plus front desk to activate your membership plan.</p>
      </article>
    );
  }

  const daysRemaining = getDaysRemaining(membership.end_date);
  const status = getMembershipStatus(membership.end_date);
  const isExpired = daysRemaining < 0;
  const isExpiringSoon = daysRemaining >= 0 && daysRemaining <= 7;
  const hasBalance = Number(membership.balance_amount) > 0;

  // 3D tactile tilt with 3.5s auto-reset
  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;

    setTiltStyle({
      transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.01, 1.01, 1.01)`,
      transition: 'transform 0.1s ease-out'
    });
  };

  const handleMouseLeave = () => {
    setTiltStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 0.5s ease-out'
    });
  };

  const handleClick = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setTiltStyle({
      transform: 'perspective(1000px) rotateX(3deg) rotateY(-3deg) scale3d(0.98, 0.98, 0.98)',
      transition: 'transform 0.15s ease'
    });
    timeoutRef.current = setTimeout(() => {
      handleMouseLeave();
    }, 3500);
  };

  const handleRenewClick = (e) => {
    e.stopPropagation();
    const url = buildRenewalWhatsAppUrl({
      memberName: profile?.full_name || 'Member',
      memberMobile: profile?.mobile || '',
      planName: membership.plan_name_snapshot,
      finalAmount: membership.final_amount || membership.amount_snapshot,
      expiryDate: membership.end_date
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <article
      ref={cardRef}
      style={tiltStyle}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      className={`member-card primary-membership-card ${isExpired ? 'membership-expired-theme' : isExpiringSoon ? 'membership-expiring-theme' : ''}`}
    >
      <div className="card-top-row">
        <span className="eyebrow">
          {isExpired ? 'MEMBERSHIP LAPSED' : isExpiringSoon ? 'MEMBERSHIP EXPIRING SOON' : 'ACTIVE MEMBERSHIP'}
        </span>
        <div className="flex items-center gap-1.5">
          <div className={`status-pill pill-${status}`}>
            {isExpired ? (
              <><AlertCircle size={12} /> EXPIRED</>
            ) : isExpiringSoon ? (
              <><AlertCircle size={12} /> {daysRemaining} DAYS LEFT</>
            ) : (
              <><CheckCircle2 size={12} /> ACTIVE</>
            )}
          </div>
          {hasBalance && (
            <span className="status-pill pill-partially_paid">
              PARTIALLY PAID
            </span>
          )}
        </div>
      </div>

      <h2 className="membership-plan-heading">{membership.plan_name_snapshot}</h2>

      {/* Countdown Badge */}
      <div className="days-remaining-badge">
        <strong>
          {isExpired
            ? 'MEMBERSHIP EXPIRED'
            : isExpiringSoon
            ? `⚠️ ${daysRemaining} DAY${daysRemaining === 1 ? '' : 'S'} REMAINING`
            : `${daysRemaining} DAY${daysRemaining === 1 ? '' : 'S'} REMAINING`}
        </strong>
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
          <span className="date-label">Valid Until</span>
          <div className="date-val">
            <Calendar size={13} className="text-green" />
            <span>{formatDate(membership.end_date)}</span>
          </div>
        </div>

        <div className="date-col">
          <span className="date-label">Agreed Amount</span>
          <div className="date-val">
            <strong>{formatCurrency(membership.final_amount || membership.amount_snapshot)}</strong>
          </div>
        </div>
      </div>

      <div className="membership-actions-row">
        <button className="btn-renew-membership" onClick={handleRenewClick}>
          <RefreshCw size={15} />
          <span>RENEW MEMBERSHIP</span>
          <ArrowRight size={16} />
        </button>
      </div>
    </article>
  );
}
