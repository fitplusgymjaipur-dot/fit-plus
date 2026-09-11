import React, { useState } from 'react';
import { X, Printer, Download, MessageCircle, CheckCircle2, AlertCircle, ExternalLink, Copy, Check } from 'lucide-react';
import { formatDate } from '../../lib/dates.js';
import { formatCurrency, printInvoice, downloadInvoiceHtml } from '../../lib/invoice.js';
import { buildInvoiceWhatsAppUrl, getInvoiceWebUrl } from '../../lib/whatsapp.js';
import { GymStore } from '../../lib/storage.js';

export default function InvoiceModal({ invoice, member, isAdmin = false, onClose }) {
  const [copied, setCopied] = useState(false);
  const settings = GymStore.getSettings();

  if (!invoice) return null;

  const invoiceWebUrl = getInvoiceWebUrl(invoice.secure_token || invoice.id);

  const whatsAppUrl = member ? buildInvoiceWhatsAppUrl({
    memberName: member?.full_name || 'Member',
    memberMobile: member?.mobile || member?.phone || '',
    planName: invoice.plan_name_snapshot,
    originalAmount: invoice.original_amount || invoice.final_amount || invoice.amount,
    discountAmount: invoice.discount_amount || 0,
    finalAmount: invoice.final_amount || invoice.amount,
    paidAmount: invoice.paid_amount ?? invoice.final_amount ?? invoice.amount,
    balanceAmount: invoice.balance_amount || 0,
    startDate: invoice.start_date_snapshot,
    endDate: invoice.end_date_snapshot,
    invoiceNumber: invoice.invoice_number,
    invoiceIdOrToken: invoice.secure_token || invoice.id
  }) : '#';

  const handleCopyLink = () => {
    navigator.clipboard.writeText(invoiceWebUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const isPaid = invoice.payment_status === 'paid';
  const hasBalance = Number(invoice.balance_amount) > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card invoice-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-actions no-print">
          <div className="invoice-btn-group">
            <button className="btn-ghost-sm" onClick={printInvoice}>
              <Printer size={15} /> Print
            </button>
            <button className="btn-ghost-sm" onClick={() => downloadInvoiceHtml(invoice, member, settings)}>
              <Download size={14} /> Download
            </button>
            <button className="btn-ghost-sm" onClick={handleCopyLink} title="Copy Web Invoice Link">
              {copied ? <Check size={15} className="text-green" /> : <Copy size={15} />}
              <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
            </button>
            <a
              href={invoiceWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost-sm"
              title="Open Standalone Web Invoice"
            >
              <ExternalLink size={15} /> Web View
            </a>
            {isAdmin && (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary-sm"
              >
                <MessageCircle size={15} /> SEND TO WHATSAPP
              </a>
            )}
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Printable Invoice Container */}
        <div className="invoice-paper" id="printable-invoice">
          <div className="invoice-head-bar">
            <div>
              <h2 className="invoice-brand">FIT <span className="text-green">PLUS</span> GYM</h2>
              <p className="invoice-brand-sub">Elite Athletic & Fitness Management Center</p>
            </div>
            <div className="invoice-meta-right">
              <span className="invoice-badge">OFFICIAL INVOICE</span>
              <strong className="invoice-no">{invoice.invoice_number}</strong>
              <small>Generated: {formatDate(invoice.generated_at || new Date())}</small>
            </div>
          </div>

          <div className="invoice-parties-grid">
            <div className="invoice-party-box">
              <span className="party-label" style={{ color: '#000000', fontWeight: 800, fontSize: '11px', letterSpacing: '0.05em' }}>BILLED TO</span>
              <strong className="party-name" style={{ color: '#000000', fontWeight: 800 }}>{member?.full_name || 'Valued Member'}</strong>
              <p style={{ color: '#111111', fontWeight: 600 }}>Mobile: {member?.mobile || '—'}</p>
              <p style={{ color: '#111111', fontWeight: 600 }}>Username: @{member?.username || '—'}</p>
            </div>

            <div className="invoice-party-box">
              <span className="party-label" style={{ color: '#000000', fontWeight: 800, fontSize: '11px', letterSpacing: '0.05em' }}>ISSUED BY</span>
              <strong className="party-name" style={{ color: '#000000', fontWeight: 800 }}>{settings?.gym_name || 'Fit Plus Gym'}</strong>
              <p style={{ color: '#111111', fontWeight: 600 }}>{settings?.address || 'Fit Plus Gym · Elite Sports District'}</p>
              <p style={{ color: '#111111', fontWeight: 600 }}>Phone: {settings?.phone || '+91 92576 88282'}</p>
              <p style={{ color: '#111111', fontWeight: 600 }}>WhatsApp: +{settings?.whatsapp || '919257688282'}</p>
            </div>
          </div>

          <table className="invoice-table">
            <thead>
              <tr>
                <th>DESCRIPTION</th>
                <th>DURATION</th>
                <th>PERIOD</th>
                <th className="text-right">AGREED FINAL</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>{invoice.plan_name_snapshot} Membership</strong>
                  <br />
                  <small className="text-muted">Full facility access, streak and attendance tracking</small>
                </td>
                <td>{invoice.duration_months ? `${invoice.duration_months} Month(s)` : 'Standard'}</td>
                <td>{formatDate(invoice.start_date_snapshot)} – {formatDate(invoice.end_date_snapshot)}</td>
                <td className="text-right font-bold">{formatCurrency(invoice.final_amount || invoice.amount)}</td>
              </tr>
            </tbody>
          </table>

          {/* Detailed Financial Ledger */}
          <div className="invoice-financials-summary">
            <div className="financials-row">
              <span>Original Base Price:</span>
              <strong className="font-mono">{formatCurrency(invoice.original_amount || invoice.final_amount || invoice.amount)}</strong>
            </div>

            {Number(invoice.discount_amount) > 0 && (
              <div className="financials-row text-green">
                <span>Discount Applied:</span>
                <strong className="font-mono">- {formatCurrency(invoice.discount_amount)}</strong>
              </div>
            )}

            <div className="financials-row font-bold border-t pt-1">
              <span>Final Amount:</span>
              <strong className="font-mono">{formatCurrency(invoice.final_amount || invoice.amount)}</strong>
            </div>

            <div className="financials-row text-green font-bold">
              <span>Amount Paid:</span>
              <strong className="font-mono">{formatCurrency(invoice.paid_amount ?? invoice.final_amount ?? invoice.amount)}</strong>
            </div>

            <div className={`financials-row font-bold ${hasBalance ? 'text-orange' : 'text-green'}`}>
              <span>Balance Due:</span>
              <strong className="font-mono">
                {hasBalance ? formatCurrency(invoice.balance_amount) : '₹0 (Settled)'}
              </strong>
            </div>
          </div>

          <div className="invoice-summary-row mt-4">
            <div className="invoice-payment-status">
              {isPaid ? (
                <span className="text-green inline-flex items-center gap-1 font-bold">
                  <CheckCircle2 size={16} /> PAID IN FULL
                </span>
              ) : hasBalance ? (
                <span className="text-orange inline-flex items-center gap-1 font-bold">
                  <AlertCircle size={16} /> PARTIALLY PAID ({formatCurrency(invoice.balance_amount)} DUE)
                </span>
              ) : (
                <span className="text-red inline-flex items-center gap-1 font-bold">
                  <AlertCircle size={16} /> PAYMENT PENDING
                </span>
              )}
            </div>

            <div className="invoice-total-box">
              <span className="total-label">Total Settled</span>
              <strong className="total-amount">
                {formatCurrency(invoice.paid_amount ?? invoice.final_amount ?? invoice.amount)}
              </strong>
            </div>
          </div>

          <div className="invoice-footer-note">
            <p>Thank you for training with Fit Plus. Retain this verified document for your records.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
