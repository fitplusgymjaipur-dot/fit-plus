import React, { useState } from 'react';
import { X, RefreshCw, AlertCircle, MessageCircle, Loader2, Phone, Eye } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { suggestEarlyRenewalStart, formatDate } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { buildWelcomeWhatsAppUrl } from '../../lib/whatsapp.js';

export default function RenewModal({ member, onSuccess, onSelectMember, onClose }) {
  const currentMem = GymStore.getCurrentMembershipForUser(member.id);
  const suggestedStart = suggestEarlyRenewalStart(currentMem?.end_date);

  const [planName, setPlanName] = useState(currentMem?.plan_name_snapshot || '1 MONTH');
  const [durationMonths, setDurationMonths] = useState(currentMem?.duration_months || 1);
  const [originalAmount, setOriginalAmount] = useState(1200);
  const [discountAmount, setDiscountAmount] = useState(200);
  const [paymentOption, setPaymentOption] = useState('full');
  const [customPaidAmount, setCustomPaidAmount] = useState('');
  const [startDate, setStartDate] = useState(suggestedStart);
  const [notes, setNotes] = useState(`Renewal following expiry on ${currentMem ? formatDate(currentMem.end_date) : 'N/A'}`);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [renewalSuccess, setRenewalSuccess] = useState(null);

  const orig = Math.max(0, Number(originalAmount) || 0);
  const disc = Math.max(0, Number(discountAmount) || 0);
  const finalPrice = Math.max(0, orig - disc);

  let paidAmount = 0;
  if (paymentOption === 'full') {
    paidAmount = finalPrice;
  } else if (paymentOption === 'pending') {
    paidAmount = 0;
  } else {
    paidAmount = Math.max(0, Number(customPaidAmount) || 0);
  }

  const balanceAmount = Math.max(0, finalPrice - paidAmount);

  const handlePlanChange = (name) => {
    setPlanName(name);
    if (name === '1 MONTH') {
      setDurationMonths(1);
      setOriginalAmount(1200);
      setDiscountAmount(200);
    } else if (name === '3 MONTHS') {
      setDurationMonths(3);
      setOriginalAmount(3000);
      setDiscountAmount(500);
    } else if (name === '6 MONTHS') {
      setDurationMonths(6);
      setOriginalAmount(5500);
      setDiscountAmount(1000);
    } else if (name === '12 MONTHS') {
      setDurationMonths(12);
      setOriginalAmount(10000);
      setDiscountAmount(2000);
    }
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (disc > orig) {
      setError('Discount amount cannot exceed original amount.');
      return;
    }
    if (paymentOption === 'partial' && paidAmount > finalPrice) {
      setError('Paid amount cannot exceed final agreed amount.');
      return;
    }

    setSubmitting(true);

    let canonicalPaymentStatus = 'paid';
    if (balanceAmount <= 0 && finalPrice > 0) canonicalPaymentStatus = 'paid';
    else if (paidAmount > 0) canonicalPaymentStatus = 'partially_paid';
    else canonicalPaymentStatus = 'pending';

    try {
      const result = await GymStore.renewMembership({
        userId: member.id,
        planName,
        originalAmount: orig,
        discountAmount: disc,
        finalAmount: finalPrice,
        paidAmount,
        durationMonths: Number(durationMonths),
        startDate,
        paymentStatus: canonicalPaymentStatus,
        notes
      });

      setRenewalSuccess(result);
      setSubmitting(false);
      if (onSuccess) onSuccess(result);
    } catch (err) {
      setError(err.message || 'Renewal failed.');
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {!renewalSuccess ? (
          <>
            <div className="modal-header-section">
              <span className="eyebrow">MEMBERSHIP TRANSACTION</span>
              <h2 className="modal-title">Renew: {member.full_name}</h2>
              <p className="modal-subtitle">
                Extends membership with a new transaction record without overwriting previous history.
              </p>
            </div>

            {currentMem && (
              <div className="early-renewal-notice">
                <AlertCircle size={16} className="text-green flex-shrink-0" />
                <p>
                  Current expiry is <strong>{formatDate(currentMem.end_date)}</strong>.<br />
                  New start date defaults to <strong>{formatDate(suggestedStart)}</strong> to preserve any remaining days.
                </p>
              </div>
            )}

            {error && <div className="form-error-alert">{error}</div>}

            <form onSubmit={handleRenewSubmit} className="admin-form-grid">
              <div className="form-group">
                <label>Plan Name</label>
                <select value={planName} onChange={(e) => handlePlanChange(e.target.value)}>
                  <option value="1 MONTH">1 MONTH</option>
                  <option value="3 MONTHS">3 MONTHS</option>
                  <option value="6 MONTHS">6 MONTHS</option>
                  <option value="12 MONTHS">12 MONTHS</option>
                  <option value="CUSTOM PLAN">CUSTOM PLAN</option>
                </select>
              </div>

              <div className="form-group">
                <label>Duration (Months)</label>
                <input
                  type="number"
                  min="1"
                  max="36"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Original Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={originalAmount}
                  onChange={(e) => setOriginalAmount(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Discount (₹)</label>
                <input
                  type="number"
                  min="0"
                  max={orig}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </div>

              <div className="form-group full-width">
                <div className="calculated-final-strip">
                  <span>Agreed Final Amount:</span>
                  <strong className="text-green font-mono">{formatCurrency(finalPrice)}</strong>
                </div>
              </div>

              <div className="form-group full-width">
                <label>Payment Settlement Mode</label>
                <div className="payment-options-toggle">
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'full' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('full')}
                  >
                    Full ({formatCurrency(finalPrice)})
                  </button>
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'partial' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('partial')}
                  >
                    Partial
                  </button>
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'pending' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('pending')}
                  >
                    Pending (₹0)
                  </button>
                </div>
              </div>

              {paymentOption === 'partial' && (
                <div className="form-group">
                  <label>Amount Collected Now (₹)</label>
                  <input
                    type="number"
                    min="1"
                    max={finalPrice}
                    value={customPaidAmount}
                    onChange={(e) => setCustomPaidAmount(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label>Renewal Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>Notes / Memo</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="modal-actions-row full-width mt-3">
                <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin mr-2" />
                      <span>Processing Renewal...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw size={16} /> Process Renewal
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="add-member-success-view">
            <RefreshCw className="text-green mx-auto mb-2" size={48} />
            <h2 className="modal-title">Renewal Successful!</h2>
            <p className="modal-subtitle">
              Valid until <strong>{formatDate(renewalSuccess.membership.end_date)}</strong>.<br />
              Generated Invoice: <strong>{renewalSuccess.invoice.invoice_number}</strong>.
            </p>

            {/* Explicitly displays: RENEWAL SUCCESSFUL · INVOICE CREATED */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
              <span className="status-pill pill-active font-mono font-bold text-xs">✓ RENEWAL SUCCESSFUL</span>
              <span className="status-pill pill-active font-mono font-bold text-xs">✓ INVOICE CREATED</span>
            </div>

            <div className="success-summary-box">
              <div className="summary-item">
                <span>Plan:</span>
                <strong>{renewalSuccess.membership.plan_name_snapshot}</strong>
              </div>
              <div className="summary-item">
                <span>Final Price:</span>
                <strong className="font-mono">{formatCurrency(renewalSuccess.membership.final_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Paid Amount:</span>
                <strong className="font-mono text-green">{formatCurrency(renewalSuccess.membership.paid_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Remaining Balance:</span>
                <strong className={`font-mono ${renewalSuccess.membership.balance_amount > 0 ? 'text-orange' : 'text-green'}`}>
                  {formatCurrency(renewalSuccess.membership.balance_amount)}
                </strong>
              </div>
              <div className="summary-item">
                <span>Validity:</span>
                <strong>{renewalSuccess.membership.start_date} to {renewalSuccess.membership.end_date}</strong>
              </div>
            </div>

            {/* Success Actions: SEND TO WHATSAPP · CALL MEMBER · VIEW MEMBER · CLOSE */}
            <div className="success-actions-grid mt-4">
              <a
                href={buildWelcomeWhatsAppUrl({
                  memberName: member.full_name,
                  memberMobile: member.mobile,
                  planName: renewalSuccess.membership.plan_name_snapshot,
                  durationMonths: renewalSuccess.membership.duration_months,
                  startDate: renewalSuccess.membership.start_date,
                  endDate: renewalSuccess.membership.end_date,
                  originalAmount: renewalSuccess.membership.original_amount,
                  discountAmount: renewalSuccess.membership.discount_amount,
                  finalAmount: renewalSuccess.membership.final_amount,
                  paidAmount: renewalSuccess.membership.paid_amount,
                  balanceAmount: renewalSuccess.membership.balance_amount,
                  invoiceIdOrToken: renewalSuccess.invoice.secure_token || renewalSuccess.invoice.id
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <MessageCircle size={16} /> SEND TO WHATSAPP
              </a>

              <a
                href={`tel:${member.mobile}`}
                className="btn-ghost"
              >
                <Phone size={16} /> CALL MEMBER
              </a>

              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  onClose();
                  if (onSelectMember) onSelectMember(member);
                }}
              >
                <Eye size={16} /> VIEW MEMBER
              </button>

              <button type="button" className="btn-ghost" onClick={onClose}>
                CLOSE
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
