import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatDate } from '../../lib/dates.js';
import { cleanPhoneForWhatsApp } from '../../lib/phone.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';
import InvoiceModal from '../modals/InvoiceModal.jsx';

export default function AdminInvoices() {
  const invoices = GymStore.getAllInvoicesWithDetails();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const filtered = invoices.filter((inv) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      inv.invoice_number?.toLowerCase().includes(q) ||
      inv.member_name?.toLowerCase().includes(q) ||
      inv.member_mobile?.includes(q) ||
      inv.plan_name_snapshot?.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Invoices" count={filtered.length} />

      {/* Search Bar */}
      <div style={{ padding: '0 16px 12px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: '#0E1424',
          border: '1px solid rgba(59, 130, 246, 0.15)',
          borderRadius: '10px',
          padding: '0 12px',
          height: '44px',
        }}>
          <Search size={16} color="#5B6E8A" />
          <input
            type="text"
            placeholder="Search invoice number, member, phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#F0F6FC',
              fontSize: '13px',
            }}
          />
        </div>
      </div>

      {/* Cards List */}
      <div className="admin-cards-grid" style={{ padding: '0 16px' }}>
        {filtered.length > 0 ? (
          filtered.map((inv) => {
            const orig = Number(inv.original_amount || inv.final_amount || inv.amount || 0);
            const paid = Number(inv.paid_amount ?? (inv.final_amount || inv.amount || 0));
            const disc = Number(inv.discount_amount || 0);
            const bal = Number(inv.balance_amount || 0);
            const isPaid = bal <= 0;
            const token = inv.secure_token || inv.id;
            const invoiceUrl = `${window.location.origin}/invoice/${token}`;

            const waMsg = encodeURIComponent(
              `Hello ${inv.member_name},\n\nYour FIT PLUS invoice is ready.\n` +
              `Plan: ${inv.plan_name_snapshot}\nAmount: ₹${orig.toLocaleString('en-IN')}\nPaid: ₹${paid.toLocaleString('en-IN')}\nBalance: ₹${bal.toLocaleString('en-IN')}\n\n` +
              `View invoice: ${invoiceUrl}\n\nThank you,\nFIT PLUS Gym`
            );

            return (
              <div key={inv.id} className="section-card">
                {/* Invoice ID + status */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.3, color: '#F0F6FC' }}>
                      {inv.invoice_number}
                    </div>
                    <div style={{ fontSize: 12, color: '#8CA0BA', marginTop: 2 }}>
                      {inv.member_name} · {inv.plan_name_snapshot}
                    </div>
                    <div style={{ fontSize: 11, color: '#5B6E8A', marginTop: 1 }}>
                      {formatDate(inv.generated_at || inv.created_at)}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: isPaid ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                      color: isPaid ? '#10B981' : '#F59E0B',
                      letterSpacing: 0.5,
                    }}
                  >
                    {isPaid ? 'PAID' : 'PARTIAL'}
                  </span>
                </div>

                {/* 4-column Amount grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, margin: '12px 0' }}>
                  {[
                    { l: 'Amount', v: `₹${orig.toLocaleString('en-IN')}`, c: '#F0F6FC' },
                    { l: 'Paid', v: `₹${paid.toLocaleString('en-IN')}`, c: '#10B981' },
                    { l: 'Disc', v: `₹${disc.toLocaleString('en-IN')}`, c: '#F0F6FC' },
                    { l: 'Balance', v: `₹${bal.toLocaleString('en-IN')}`, c: bal > 0 ? '#F59E0B' : '#5B6E8A' },
                  ].map((item, i) => (
                    <div
                      key={i}
                      style={{
                        textAlign: 'center',
                        background: '#080C16',
                        borderRadius: 6,
                        padding: '6px 4px',
                      }}
                    >
                      <div style={{ fontSize: 9, color: '#5B6E8A', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 2 }}>
                        {item.l}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: item.c }}>
                        {item.v}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="action-btn btn-ghost"
                    style={{ flex: 1, height: 40 }}
                    onClick={() => setSelectedInvoice(inv)}
                  >
                    View
                  </button>
                  <a
                    href={`https://wa.me/${cleanPhoneForWhatsApp(inv.member_mobile)}?text=${waMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn btn-whatsapp"
                    style={{ flex: 1, height: 40 }}
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="🧾"
            title="No Invoices Found"
            subtitle="No invoices match your search query."
          />
        )}
      </div>

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
