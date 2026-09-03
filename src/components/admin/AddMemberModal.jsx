import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Phone, MessageCircle, UserPlus, ArrowRight } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { toISODateString } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { buildWelcomeWhatsAppUrl } from '../../lib/whatsapp.js';

const PLAN_PRESETS = [
  { name: '1 MONTH', months: 1, original: 1200, discount: 200, defaultFinal: 1000 },
  { name: '3 MONTHS', months: 3, original: 3000, discount: 500, defaultFinal: 2500 },
  { name: '6 MONTHS', months: 6, original: 5500, discount: 1000, defaultFinal: 4500 },
  { name: '12 MONTHS', months: 12, original: 10000, discount: 2000, defaultFinal: 8000 },
  { name: 'CUSTOM PLAN', months: 1, original: 0, discount: 0, defaultFinal: 0 }
];

export default function AddMemberModal({ initialData = null, onSuccess, onClose }) {
  const [fullName, setFullName] = useState(initialData?.name || '');
  const [mobile, setMobile] = useState(initialData?.mobile || '');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('fitplus123');

  const [selectedPlan, setSelectedPlan] = useState(initialData?.plan_name || '1 MONTH');
  const [durationMonths, setDurationMonths] = useState(1);
  const [startDate, setStartDate] = useState(toISODateString(new Date()));

  // Financial State
  const [originalAmount, setOriginalAmount] = useState(1200);
  const [discountAmount, setDiscountAmount] = useState(200);
  const [paymentOption, setPaymentOption] = useState('full'); // 'full', 'partial', 'pending'
  const [customPaidAmount, setCustomPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState(initialData ? `Converted from enquiry #${initialData.id}` : '');

  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  // Derived financial numbers
  const orig = Math.max(0, Number(originalAmount) || 0);
  const disc = Math.max(0, Number(discountAmount) || 0);
  const finalPrice = Math.max(0, orig - disc);

  let paidAmount = 0;
  if (paymentOption === 'full') {
    paidAmount = finalPrice;
  } else if (paymentOption === 'pending') {
    paidAmount = 0;
  } else {
    // partial
    paidAmount = Math.max(0, Number(customPaidAmount) || 0);
  }

  const balanceAmount = Math.max(0, finalPrice - paidAmount);

  const handlePlanSelect = (preset) => {
    setSelectedPlan(preset.name);
    setDurationMonths(preset.months);
    if (preset.original > 0) {
      setOriginalAmount(preset.original);
      setDiscountAmount(preset.discount);
    }
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setFullName(name);
    if (!username || username === fullName.toLowerCase().replace(/\s+/g, '.')) {
      setUsername(name.toLowerCase().trim().replace(/\s+/g, '.'));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (disc > orig) {
      setError(`Discount (${formatCurrency(disc)}) cannot be greater than the original price (${formatCurrency(orig)}).`);
      return;
    }

    if (paymentOption === 'partial' && paidAmount > finalPrice) {
      setError(`Paid amount (${formatCurrency(paidAmount)}) cannot exceed the final price (${formatCurrency(finalPrice)}).`);
      return;
    }

    let canonicalPaymentStatus = 'paid';
    if (balanceAmount <= 0 && finalPrice > 0) {
      canonicalPaymentStatus = 'paid';
    } else if (paidAmount > 0) {
      canonicalPaymentStatus = 'partially_paid';
    } else {
      canonicalPaymentStatus = 'pending';
    }

    try {
      const result = GymStore.addMember({
        fullName,
        mobile,
        username,
        password,
        planName: selectedPlan,
        originalAmount: orig,
        discountAmount: disc,
        finalAmount: finalPrice,
        paidAmount,
        balanceAmount,
        durationMonths: Number(durationMonths),
        startDate,
        paymentStatus: canonicalPaymentStatus,
        paymentMethod,
        reference,
        notes
      });

      if (initialData?.id) {
        GymStore.updateEnquiryStatus(initialData.id, 'converted');
      }

      setCreatedResult(result);
      if (onSuccess) onSuccess(result);
    } catch (err) {
      setError(err.message || 'Failed to create member account.');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-card-lg" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {!createdResult ? (
          <>
            <div className="modal-header-section">
              <span className="eyebrow">ADMINISTRATIVE ACTION</span>
              <h2 className="modal-title">Register New Member</h2>
              <p className="modal-subtitle">
                Creates the authenticated member profile, membership subscription, immutable invoice, and payment transaction atomically.
              </p>
            </div>

            {error && <div className="form-error-alert">{error}</div>}

            <form onSubmit={handleSubmit} className="admin-form-grid">
              {/* Member Identity */}
              <div className="form-section-title">1. Member Identity</div>

              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Rohit Kumar"
                  value={fullName}
                  onChange={handleNameChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Mobile Number * (+91 Normalized)</label>
                <input
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Unique Username *</label>
                <input
                  type="text"
                  placeholder="e.g. rohit"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Initial Login Password *</label>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {/* Membership Plan */}
              <div className="form-section-title mt-3">2. Membership Plan & Timing</div>

              <div className="form-group full-width">
                <label>Select Plan Preset</label>
                <div className="preset-buttons-row">
                  {PLAN_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      className={`btn-preset ${selectedPlan === p.name ? 'preset-active' : ''}`}
                      onClick={() => handlePlanSelect(p)}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Duration (Months) *</label>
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
                <label>Membership Start Date *</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              {/* Financial Architecture */}
              <div className="form-section-title mt-3">3. Financial Breakdown & Payment Status</div>

              <div className="form-group">
                <label>Original Base Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={originalAmount}
                  onChange={(e) => setOriginalAmount(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Discount Amount (₹)</label>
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
                  <div>
                    <span className="text-xs text-muted block">Final Agreed Price:</span>
                    <strong className="text-xl text-green font-mono">{formatCurrency(finalPrice)}</strong>
                  </div>
                  <small className="text-muted">
                    Calculation: {formatCurrency(orig)} (Original) − {formatCurrency(disc)} (Discount)
                  </small>
                </div>
              </div>

              <div className="form-group full-width">
                <label>Payment Settlement Mode *</label>
                <div className="payment-options-toggle">
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'full' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('full')}
                  >
                    Full Payment ({formatCurrency(finalPrice)})
                  </button>
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'partial' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('partial')}
                  >
                    Partial Payment
                  </button>
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'pending' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('pending')}
                  >
                    Pending (₹0 Paid)
                  </button>
                </div>
              </div>

              {paymentOption === 'partial' && (
                <div className="form-group">
                  <label>Amount Paid Now (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    max={finalPrice}
                    placeholder="Enter collected amount"
                    value={customPaidAmount}
                    onChange={(e) => setCustomPaidAmount(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label>Remaining Balance Due</label>
                <div className="balance-readout-box">
                  <strong className={balanceAmount > 0 ? 'text-orange font-mono' : 'text-green font-mono'}>
                    {formatCurrency(balanceAmount)}
                  </strong>
                  <span className="text-xs text-muted ml-2">
                    {balanceAmount > 0 ? '(Receivable recorded in Pending Payments)' : '(Settled)'}
                  </span>
                </div>
              </div>

              {paidAmount > 0 && (
                <>
                  <div className="form-group">
                    <label>Payment Method</label>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                      <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Credit / Debit Card</option>
                      <option value="Bank Transfer">Bank Transfer / NEFT</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Transaction Reference / Txn ID</label>
                    <input
                      type="text"
                      placeholder="e.g. UPI-98765432"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="form-group full-width">
                <label>Notes / Remarks (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Referred by member, cash collected at reception"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="modal-actions-row full-width mt-4">
                <button type="button" className="btn-ghost" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  <UserPlus size={16} /> Create Member Account
                </button>
              </div>
            </form>
          </>
        ) : (
          /* Post-Creation Success Screen */
          <div className="add-member-success-view">
            <CheckCircle className="text-green mx-auto mb-2" size={54} />
            <span className="eyebrow">SUCCESSFULLY REGISTERED</span>
            <h2 className="modal-title">{createdResult.profile.full_name}</h2>
            <p className="modal-subtitle">
              Account created with username <strong>@{createdResult.profile.username}</strong> and verified invoice <strong>{createdResult.invoice.invoice_number}</strong>.
            </p>

            <div className="success-summary-box">
              <div className="summary-item">
                <span>Plan</span>
                <strong>{createdResult.membership.plan_name_snapshot}</strong>
              </div>
              <div className="summary-item">
                <span>Original Price</span>
                <strong className="font-mono">{formatCurrency(createdResult.membership.original_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Discount</span>
                <strong className="font-mono text-green">- {formatCurrency(createdResult.membership.discount_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Final Amount</span>
                <strong className="font-mono">{formatCurrency(createdResult.membership.final_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Paid to Date</span>
                <strong className="font-mono text-green">{formatCurrency(createdResult.membership.paid_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Balance Due</span>
                <strong className={`font-mono ${createdResult.membership.balance_amount > 0 ? 'text-orange' : 'text-green'}`}>
                  {formatCurrency(createdResult.membership.balance_amount)}
                </strong>
              </div>
              <div className="summary-item">
                <span>Payment Status</span>
                <span className={`status-pill pill-${createdResult.membership.payment_status}`}>
                  {createdResult.membership.payment_status.toUpperCase()}
                </span>
              </div>
              <div className="summary-item">
                <span>Validity</span>
                <strong>{createdResult.membership.start_date} to {createdResult.membership.end_date}</strong>
              </div>
            </div>

            <div className="success-actions-grid">
              <a
                href={buildWelcomeWhatsAppUrl({
                  memberName: createdResult.profile.full_name,
                  memberMobile: createdResult.profile.mobile,
                  planName: createdResult.membership.plan_name_snapshot,
                  durationMonths: createdResult.membership.duration_months,
                  startDate: createdResult.membership.start_date,
                  endDate: createdResult.membership.end_date,
                  originalAmount: createdResult.membership.original_amount,
                  discountAmount: createdResult.membership.discount_amount,
                  finalAmount: createdResult.membership.final_amount,
                  paidAmount: createdResult.membership.paid_amount,
                  balanceAmount: createdResult.membership.balance_amount,
                  invoiceIdOrToken: createdResult.invoice.secure_token || createdResult.invoice.id
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <MessageCircle size={16} /> Send WhatsApp Welcome
              </a>

              <a
                href={`tel:${createdResult.profile.mobile}`}
                className="btn-ghost"
              >
                <Phone size={16} /> Call Member
              </a>

              <button className="btn-ghost" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
