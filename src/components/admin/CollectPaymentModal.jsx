import React, { useState } from 'react';
import { X, CheckCircle, CreditCard, MessageCircle, Loader2 } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatCurrency } from '../../lib/invoice.js';
import { toISODateString } from '../../lib/dates.js';
import { buildPaymentReceiptWhatsAppUrl } from '../../lib/whatsapp.js';

export default function CollectPaymentModal({ pendingItem, onSuccess, onClose }) {
  const { membership, invoice, member } = pendingItem;

  const currentBalance = Number(membership.balance_amount || 0);

  const [collectAmount, setCollectAmount] = useState(currentBalance);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [reference, setReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(toISODateString(new Date()));
  const [notes, setNotes] = useState('Payment settlement towards outstanding balance');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return; // Prevent double submission
    setError('');

    const amt = Number(collectAmount);
    if (amt <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }
    if (amt > currentBalance) {
      setError(`Payment cannot exceed current balance of ${formatCurrency(currentBalance)}.`);
      return;
    }

    setSubmitting(true);

    try {
      const res = await GymStore.collectPayment({
        membershipId: membership.id,
        amount: amt,
        paymentMethod,
        reference,
        notes,
        paidAt: paymentDate
      });
      setResult(res);
      setSubmitting(false);
      if (onSuccess) onSuccess(res);
    } catch (err) {
      setError(err.message || 'Payment collection failed.');
      setSubmitting(false);
    }
  };

  const remainingBalance = result ? Number(result.membership?.balance_amount || 0) : currentBalance;

  return (
    <div className="modal-overlay" onClick={!submitting ? onClose : undefined}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} disabled={submitting}>
          <X size={20} />
        </button>

        {!result ? (
          <>
            <div className="modal-header-section">
              <span className="eyebrow">PAYMENT SETTLEMENT</span>
              <h2 className="modal-title">Collect Payment: {member.full_name}</h2>
              <p className="modal-subtitle">
                Plan: <strong>{membership.plan_name_snapshot}</strong> · Outstanding Balance:{' '}
                <strong className="text-orange">{formatCurrency(currentBalance)}</strong>
              </p>
            </div>

            {error && <div className="form-error-alert mb-3">{error}</div>}

            <form onSubmit={handleSubmit} className="admin-form-grid">
              <div className="form-group">
                <label>Amount to Collect (₹) *</label>
                <input
                  type="number"
                  min="1"
                  max={currentBalance}
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  required
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Payment Method *</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={submitting}
                >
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
                  placeholder="e.g. UPI-12345678"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group">
                <label>Payment Date</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  required
                  disabled={submitting}
                />
              </div>

              <div className="form-group full-width">
                <label>Notes / Receipt Memo</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={submitting}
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
                      <span>Recording Payment...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={16} />
                      <span>Record Payment</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="add-member-success-view">
            <CheckCircle className="text-green mx-auto mb-2" size={48} />
            <h2 className="modal-title">Payment Recorded!</h2>
            <p className="modal-subtitle">
              Collected <strong>{formatCurrency(result.payment.amount)}</strong> via {result.payment.payment_method}.
            </p>

            <div className="success-summary-box">
              <div className="summary-item">
                <span>Total Paid:</span>
                <strong className="text-green">{formatCurrency(result.membership.paid_amount)}</strong>
              </div>
              <div className="summary-item">
                <span>Remaining Balance:</span>
                <strong className={remainingBalance > 0 ? 'text-orange' : 'text-green'}>
                  {remainingBalance > 0 ? formatCurrency(remainingBalance) : '₹0 (Fully Settled)'}
                </strong>
              </div>
            </div>

            <div className="success-actions-grid mt-3">
              <a
                href={buildPaymentReceiptWhatsAppUrl({
                  memberName: member.full_name,
                  memberMobile: member.mobile,
                  planName: membership.plan_name_snapshot,
                  amountCollected: result.payment.amount,
                  totalPaid: result.membership.paid_amount,
                  balanceAmount: remainingBalance,
                  paymentMethod: result.payment.payment_method,
                  receiptDate: result.payment.paid_at,
                  invoiceIdOrToken: invoice?.secure_token || invoice?.id
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                <MessageCircle size={16} /> SEND TO WHATSAPP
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
