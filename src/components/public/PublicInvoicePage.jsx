import React, { useState, useEffect } from 'react';
import { Dumbbell, Printer, Download, MessageCircle, CheckCircle2, AlertCircle, ShieldAlert, ArrowLeft } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { AuthService } from '../../lib/auth.js';
import { formatDate } from '../../lib/dates.js';
import { formatCurrency, printInvoice, downloadInvoiceHtml } from '../../lib/invoice.js';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp.js';

export default function PublicInvoicePage({ navigate }) {
  const [invoice, setInvoice] = useState(null);
  const [currentSettings, setCurrentSettings] = useState(() => GymStore.getSettings());
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setCurrentSettings(GymStore.getSettings());
    });
    return unsub;
  }, []);

  useEffect(() => {
    // Extract invoice id or secure token from URL search params or path
    const params = new URLSearchParams(window.location.search);
    let invoiceIdOrToken = params.get('id');

    if (!invoiceIdOrToken) {
      const pathParts = window.location.pathname.split('/');
      const lastPart = pathParts[pathParts.length - 1];
      if (lastPart && lastPart !== 'invoice') {
        invoiceIdOrToken = lastPart;
      }
    }

    if (!invoiceIdOrToken) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    const curSession = AuthService.getSession();
    GymStore.fetchInvoiceById(invoiceIdOrToken).then((found) => {
      if (!found) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      // Security check:
      // If user is logged in as a member, they can ONLY view their own invoice unless accessed via the exact unguessable secure_token!
      // If a member guesses another member's invoice ID or number, deny access.
      if (curSession && curSession.role === 'member') {
        const isOwner = found.user_id === curSession.userId;
        const isTokenAccess = found.secure_token && found.secure_token === invoiceIdOrToken;
        if (!isOwner && !isTokenAccess) {
          setUnauthorized(true);
          setLoading(false);
          return;
        }
      }

      setInvoice(found);
      setLoading(false);
    }).catch((err) => {
      console.error('Invoice load error:', err);
      setNotFound(true);
    });
  }, []);

  if (loading) {
    return (
      <div className="invoice-standalone-page">
        <div className="loading-spinner" />
        <p className="mt-3 text-muted">Retrieving verified invoice...</p>
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="invoice-standalone-page">
        <div className="auth-card text-center max-w-md">
          <ShieldAlert className="text-red mx-auto mb-2" size={44} />
          <h2 className="modal-title">Access Denied</h2>
          <p className="text-muted text-sm mt-2">
            You do not have authorization to view another member's financial documents.
          </p>
          <button className="btn-primary mt-4" onClick={() => navigate('dashboard')}>
            <ArrowLeft size={16} /> Return to My Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (notFound || !invoice) {
    return (
      <div className="invoice-standalone-page">
        <div className="auth-card text-center max-w-md">
          <AlertCircle className="text-orange mx-auto mb-2" size={44} />
          <h2 className="modal-title">Invoice Not Found</h2>
          <p className="text-muted text-sm mt-2">
            The requested invoice document does not exist or the link may have expired. Please verify the URL with Fit Plus Gym.
          </p>
          <button className="btn-primary mt-4" onClick={() => navigate('public')}>
            <ArrowLeft size={16} /> Return to Homepage
          </button>
        </div>
      </div>
    );
  }

  const isPaid = invoice.payment_status === 'paid';
  const isPartial = invoice.payment_status === 'partially_paid';

  return (
    <div className="invoice-standalone-page">
      {/* Top Action Bar (hidden on print) */}
      <div className="standalone-invoice-topbar no-print">
        <button className="btn-ghost-sm" onClick={() => navigate('public')}>
          <ArrowLeft size={15} /> Fit Plus Gym
        </button>

        <div className="flex gap-2">
          <button className="btn-ghost-sm" onClick={printInvoice}>
            <Printer size={15} /> Print Document
          </button>
          <button
            className="btn-ghost-sm"
            onClick={() => downloadInvoiceHtml(invoice, invoice.member, currentSettings)}
          >
            <Download size={15} /> Download
          </button>
          <a
            href={buildGeneralWhatsAppUrl(`Hi Fit Plus, I am viewing invoice ${invoice.invoice_number}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary-sm"
          >
            <MessageCircle size={15} /> Contact Gym
          </a>
        </div>
      </div>

      {/* Official Invoice Sheet */}
      <div className="standalone-invoice-card" id="printable-invoice">
        {/* Header */}
        <div className="invoice-sheet-header">
          <div>
            <div className="invoice-sheet-brand">
              <Dumbbell className="text-green" size={28} />
              <span>FIT <em className="text-green">PLUS</em> GYM</span>
            </div>
            <p className="invoice-sheet-sub">Elite Athletic & Fitness Management Center</p>
            <small className="text-muted block mt-1">{invoice.settings?.address || 'Elite Sports District'}</small>
          </div>

          <div className="invoice-sheet-meta">
            <span className="official-receipt-pill">OFFICIAL INVOICE</span>
            <strong className="sheet-inv-no">{invoice.invoice_number}</strong>
            <span className="text-xs text-muted block">
              Generated: {formatDate(invoice.generated_at || new Date())}
            </span>
          </div>
        </div>

        {/* Billed To / Issued By */}
        <div className="invoice-sheet-parties">
          <div className="party-card">
            <span className="party-title">BILLED TO MEMBER</span>
            <strong className="party-name">{invoice.member?.full_name || 'Member'}</strong>
            <p>Mobile: {invoice.member?.mobile || '—'}</p>
            <p>Username: @{invoice.member?.username || '—'}</p>
          </div>

          <div className="party-card">
            <span className="party-title">ISSUING GYM</span>
            <strong className="party-name">{currentSettings?.gym_name || invoice.settings?.gym_name || 'Fit Plus Gym'}</strong>
            <p>Phone: {currentSettings?.phone || invoice.settings?.phone}</p>
            <p>WhatsApp: +{currentSettings?.whatsapp || invoice.settings?.whatsapp}</p>
            <p>{currentSettings?.address || invoice.settings?.address || 'Fit Plus Gym · Elite Sports District'}</p>
          </div>
        </div>

        {/* Membership Details */}
        <div className="invoice-sheet-plan-box">
          <div className="plan-summary-title">
            <span>MEMBERSHIP PLAN DETAILS</span>
            <span className={`status-pill pill-${invoice.payment_status}`}>
              {invoice.payment_status?.toUpperCase()}
            </span>
          </div>

          <div className="plan-details-cols">
            <div>
              <span className="text-xs text-muted block">Subscription</span>
              <strong>{invoice.plan_name_snapshot}</strong>
            </div>
            <div>
              <span className="text-xs text-muted block">Duration</span>
              <strong>{invoice.duration_months ? `${invoice.duration_months} Month(s)` : 'Standard'}</strong>
            </div>
            <div>
              <span className="text-xs text-muted block">Validity Window</span>
              <strong>{formatDate(invoice.start_date_snapshot)} – {formatDate(invoice.end_date_snapshot)}</strong>
            </div>
            <div>
              <span className="text-xs text-muted block">Payment Method</span>
              <strong>{invoice.payment_method || 'Direct Payment'}</strong>
            </div>
          </div>
        </div>

        {/* Financial Breakdown Table */}
        <table className="invoice-sheet-table">
          <thead>
            <tr>
              <th>FINANCIAL BREAKDOWN</th>
              <th className="text-right">AMOUNT (INR)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Original Base Price</td>
              <td className="text-right font-mono">{formatCurrency(invoice.original_amount || invoice.final_amount)}</td>
            </tr>
            {Number(invoice.discount_amount) > 0 && (
              <tr className="discount-row">
                <td className="text-green">Gym Membership Discount</td>
                <td className="text-right font-mono text-green">- {formatCurrency(invoice.discount_amount)}</td>
              </tr>
            )}
            <tr className="final-amount-row">
              <td><strong>Final Agreed Amount</strong></td>
              <td className="text-right font-mono font-bold text-base">{formatCurrency(invoice.final_amount || invoice.amount)}</td>
            </tr>
            <tr>
              <td>Amount Paid to Date</td>
              <td className="text-right font-mono text-green font-bold">{formatCurrency(invoice.paid_amount ?? invoice.final_amount)}</td>
            </tr>
            <tr className={Number(invoice.balance_amount) > 0 ? 'balance-due-row' : ''}>
              <td><strong>Balance Due</strong></td>
              <td className="text-right font-mono font-bold">
                {Number(invoice.balance_amount) > 0 ? (
                  <span className="text-orange">{formatCurrency(invoice.balance_amount)}</span>
                ) : (
                  <span className="text-green">₹0 (Full Settlement)</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Payment History if multiple payments recorded */}
        {invoice.payments && invoice.payments.length > 0 && (
          <div className="invoice-payments-audit mt-4">
            <span className="text-xs text-muted font-mono block mb-2">PAYMENT TRANSACTION LOG</span>
            <table className="mini-payments-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>METHOD</th>
                  <th>REFERENCE</th>
                  <th className="text-right">COLLECTED</th>
                </tr>
              </thead>
              <tbody>
                {invoice.payments.map((p) => (
                  <tr key={p.id}>
                    <td>{formatDate(p.paid_at || p.created_at)}</td>
                    <td>{p.payment_method || 'Direct Payment'}</td>
                    <td><small className="font-mono text-muted">{p.reference || '—'}</small></td>
                    <td className="text-right font-mono font-bold">{formatCurrency(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Notes */}
        {invoice.notes && (
          <div className="invoice-notes-block">
            <span className="text-xs text-muted block">Notes / Remarks:</span>
            <p className="text-sm">{invoice.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="invoice-sheet-footer">
          <p>
            This document is an authentic digital invoice issued by {currentSettings?.gym_name || invoice.settings?.gym_name || 'Fit Plus Gym'}.<br />
            For inquiries, reach out directly at {currentSettings?.phone || invoice.settings?.phone} or {currentSettings?.email || invoice.settings?.email || 'contact@fitplusgym.com'}.
          </p>
        </div>
      </div>
    </div>
  );
}
