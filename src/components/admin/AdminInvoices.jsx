import React, { useState } from 'react';
import { ReceiptText, Search, Eye, Download, MessageCircle, ExternalLink } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatDate } from '../../lib/dates.js';
import { formatCurrency, downloadInvoiceHtml } from '../../lib/invoice.js';
import { buildInvoiceWhatsAppUrl, getInvoiceWebUrl } from '../../lib/whatsapp.js';
import InvoiceModal from '../modals/InvoiceModal.jsx';

export default function AdminInvoices() {
  const invoices = GymStore.getAllInvoicesWithDetails();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const filtered = invoices.filter((inv) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      inv.invoice_number.toLowerCase().includes(q) ||
      inv.member_name.toLowerCase().includes(q) ||
      inv.member_mobile.includes(q)
    );
  });

  const handleShareWhatsApp = (inv) => {
    GymStore.addNotification({
      userId: inv.user_id,
      type: 'invoice',
      title: 'Invoice Issued',
      message: `Invoice ${inv.invoice_number} for ${inv.plan_name_snapshot} (${formatCurrency(inv.final_amount || inv.amount)}) is ready in your transaction history.`
    });

    const url = buildInvoiceWhatsAppUrl({
      memberName: inv.member_name,
      memberMobile: inv.member_mobile,
      planName: inv.plan_name_snapshot,
      originalAmount: inv.original_amount || inv.final_amount || inv.amount,
      discountAmount: inv.discount_amount || 0,
      finalAmount: inv.final_amount || inv.amount,
      paidAmount: inv.paid_amount ?? inv.final_amount ?? inv.amount,
      balanceAmount: inv.balance_amount || 0,
      startDate: inv.start_date_snapshot,
      endDate: inv.end_date_snapshot,
      invoiceNumber: inv.invoice_number,
      invoiceIdOrToken: inv.secure_token || inv.id
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">FINANCIAL LEDGER</span>
          <h1 className="admin-page-title">Invoice Records ({invoices.length})</h1>
          <p className="admin-page-sub">
            Immutable snapshots of every membership transaction. Invoice numbers follow the standardized FP-YYYY-XXXXXX sequence with web-accessible URLs.
          </p>
        </div>
      </div>

      <div className="admin-controls-bar">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search by invoice number, member name, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="admin-panel-card mt-4">
        {filtered.length > 0 ? (
          <div className="admin-table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>INVOICE NUMBER</th>
                  <th>MEMBER</th>
                  <th>PLAN</th>
                  <th>ORIGINAL</th>
                  <th>DISCOUNT</th>
                  <th>FINAL</th>
                  <th>PAID / BALANCE</th>
                  <th>STATUS</th>
                  <th>DATE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inv) => {
                  const bal = Number(inv.balance_amount || 0);
                  const webUrl = getInvoiceWebUrl(inv.secure_token || inv.id);

                  return (
                    <tr key={inv.id}>
                      <td>
                        <strong className="sheet-inv-no-badge">{inv.invoice_number}</strong>
                      </td>
                      <td>
                        <strong>{inv.member_name}</strong>
                        <small className="text-muted block">@{inv.member_username} · {inv.member_mobile}</small>
                      </td>
                      <td>
                        <strong>{inv.plan_name_snapshot}</strong>
                        <small className="text-muted block">{inv.duration_months} Month(s)</small>
                      </td>
                      <td className="font-mono text-muted">{formatCurrency(inv.original_amount || inv.final_amount || inv.amount)}</td>
                      <td className="font-mono text-green">
                        {Number(inv.discount_amount) > 0 ? `- ${formatCurrency(inv.discount_amount)}` : '₹0'}
                      </td>
                      <td className="font-mono font-bold">{formatCurrency(inv.final_amount || inv.amount)}</td>
                      <td>
                        <span className="text-green font-mono font-bold block">
                          Paid: {formatCurrency(inv.paid_amount ?? (inv.final_amount || inv.amount))}
                        </span>
                        {bal > 0 ? (
                          <span className="text-orange font-mono text-xs block">
                            Bal: {formatCurrency(bal)}
                          </span>
                        ) : (
                          <span className="text-muted text-xs block">Settled</span>
                        )}
                      </td>
                      <td>
                        <span className={`status-pill pill-${inv.payment_status || 'paid'}`}>
                          {(inv.payment_status || 'PAID').replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <small className="text-muted">{formatDate(inv.generated_at)}</small>
                      </td>
                      <td>
                        <div className="table-actions-cell">
                          <button
                            className="btn-table-action"
                            onClick={() => setSelectedInvoice(inv)}
                            title="View / Print Invoice"
                          >
                            <Eye size={14} />
                          </button>
                          <a
                            href={webUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-table-action"
                            title="Open Web Invoice Link"
                          >
                            <ExternalLink size={14} />
                          </a>
                          <button
                            className="btn-table-action"
                            onClick={() => downloadInvoiceHtml(inv, { full_name: inv.member_name, mobile: inv.member_mobile, username: inv.member_username }, GymStore.getSettings())}
                            title="Download Invoice"
                          >
                            <Download size={14} />
                          </button>
                          <a
                            href={buildInvoiceWhatsAppUrl({
                              memberName: inv.member_name,
                              memberMobile: inv.member_mobile,
                              planName: inv.plan_name_snapshot,
                              originalAmount: inv.original_amount || inv.final_amount || inv.amount,
                              discountAmount: inv.discount_amount || 0,
                              finalAmount: inv.final_amount || inv.amount,
                              paidAmount: inv.paid_amount ?? inv.final_amount ?? inv.amount,
                              balanceAmount: inv.balance_amount || 0,
                              startDate: inv.start_date_snapshot,
                              endDate: inv.end_date_snapshot,
                              invoiceNumber: inv.invoice_number,
                              invoiceIdOrToken: inv.secure_token || inv.id
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-table-action"
                            title="Send to WhatsApp"
                          >
                            <MessageCircle size={14} className="text-green" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel-state">
            <p>No invoices matched your search.</p>
          </div>
        )}
      </div>

      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          member={{
            full_name: selectedInvoice.member_name,
            mobile: selectedInvoice.member_mobile,
            username: selectedInvoice.member_username
          }}
          isAdmin={true}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
