import React, { useState } from 'react';
import { ReceiptText, Eye, Download } from 'lucide-react';
import { formatDate } from '../../lib/dates';
import { formatCurrency, downloadInvoiceHtml } from '../../lib/invoice';
import InvoiceModal from '../modals/InvoiceModal';

export default function MemberInvoices({ invoices = [], member }) {
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  if (!invoices || invoices.length === 0) {
    return (
      <article className="member-card invoices-card">
        <span className="eyebrow">PAYMENT HISTORY</span>
        <h3 className="section-subheading">My Invoices</h3>
        <p className="text-muted text-sm mt-2">No invoices generated yet.</p>
      </article>
    );
  }

  const latestInvoice = invoices[0];

  return (
    <article className="member-card invoices-card">
      <div className="card-top-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
        <span className="eyebrow" style={{ margin: 0 }}>TRANSACTION HISTORY</span>
        <span className="text-muted text-xs font-mono" style={{ whiteSpace: 'nowrap', fontWeight: 600, color: '#8CA0BA' }}>
          {invoices.length} Record{invoices.length === 1 ? '' : 's'}
        </span>
      </div>
      <h3 className="section-subheading">My Invoices</h3>

      {/* Latest Highlight Banner */}
      <div className="latest-invoice-strip">
        <div className="invoice-strip-info">
          <ReceiptText className="text-green" size={24} />
          <div>
            <strong>{latestInvoice.invoice_number}</strong>
            <p>{latestInvoice.plan_name_snapshot} · {formatCurrency(latestInvoice.amount)}</p>
          </div>
        </div>

        <div className="invoice-strip-actions">
          <button
            className="btn-ghost-sm"
            onClick={() => setSelectedInvoice(latestInvoice)}
            title="View Invoice"
          >
            <Eye size={14} /> View
          </button>
          <button
            className="btn-ghost-sm"
            onClick={() => downloadInvoiceHtml(latestInvoice, member)}
            title="Download Invoice"
          >
            <Download size={14} /> Download
          </button>
        </div>
      </div>

      {/* Full Invoices List */}
      {invoices.length > 1 && (
        <div className="invoice-history-list mt-3">
          <small className="text-muted block mb-2 font-mono">PRIOR INVOICES</small>
          {invoices.slice(1).map((inv) => (
            <div key={inv.id} className="invoice-row-compact">
              <span className="font-mono text-xs">{inv.invoice_number}</span>
              <span className="text-xs">{inv.plan_name_snapshot}</span>
              <strong className="text-xs">{formatCurrency(inv.amount)}</strong>
              <button
                className="btn-link-sm"
                onClick={() => setSelectedInvoice(inv)}
              >
                View
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          member={member}
          isAdmin={false}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </article>
  );
}
