import React, { useState } from 'react';
import { CreditCard, MessageCircle, Phone, Eye, Search, AlertCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatDate } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { buildPaymentReminderWhatsAppUrl } from '../../lib/whatsapp.js';
import CollectPaymentModal from './CollectPaymentModal.jsx';

export default function AdminPendingPayments({ onSelectMember }) {
  const [pendingList, setPendingList] = useState(GymStore.getPendingPayments());
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCollectItem, setActiveCollectItem] = useState(null);

  const settings = GymStore.getSettings();

  const reload = () => {
    setPendingList(GymStore.getPendingPayments());
  };

  const filtered = pendingList.filter((item) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      item.member.full_name.toLowerCase().includes(q) ||
      item.member.mobile.includes(q) ||
      item.member.username.toLowerCase().includes(q) ||
      item.membership.plan_name_snapshot.toLowerCase().includes(q)
    );
  });

  const totalOutstanding = pendingList.reduce((acc, cur) => acc + (Number(cur.membership.balance_amount) || 0), 0);

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow text-orange">RECEIVABLES & DUES</span>
          <h1 className="admin-page-title">Pending Payments ({pendingList.length})</h1>
          <p className="admin-page-sub">
            Track members with outstanding balances. Collect partial payments and dispatch dynamic WhatsApp payment reminders with official invoice URLs.
          </p>
        </div>

        <div className="outstanding-balance-banner">
          <span className="text-xs text-muted block">TOTAL OUTSTANDING BALANCE</span>
          <strong className="text-2xl text-orange font-mono">{formatCurrency(totalOutstanding)}</strong>
          <small className="text-xs text-dim block mt-1">
            Reminder policy window: <strong>{settings.pending_payment_reminder_days || 5} days</strong>
          </small>
        </div>
      </div>

      <div className="admin-controls-bar">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search by member name, phone, or plan..."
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
                  <th>MEMBER</th>
                  <th>PLAN</th>
                  <th>ORIGINAL</th>
                  <th>DISCOUNT</th>
                  <th>FINAL</th>
                  <th>PAID</th>
                  <th>BALANCE DUE</th>
                  <th>VALIDITY</th>
                  <th>LAST PAYMENT</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const { membership, invoice, member, lastPayment } = item;
                  const bal = Number(membership.balance_amount || 0);

                  return (
                    <tr key={membership.id}>
                      <td>
                        <strong>{member.full_name}</strong>
                        <small className="text-muted block">@{member.username} · {member.mobile}</small>
                      </td>
                      <td>
                        <strong>{membership.plan_name_snapshot}</strong>
                      </td>
                      <td className="font-mono text-muted">
                        {formatCurrency(membership.original_amount || membership.final_amount)}
                      </td>
                      <td className="font-mono text-green">
                        {Number(membership.discount_amount) > 0 ? `- ${formatCurrency(membership.discount_amount)}` : '₹0'}
                      </td>
                      <td className="font-mono font-bold">
                        {formatCurrency(membership.final_amount)}
                      </td>
                      <td className="font-mono text-green font-bold">
                        {formatCurrency(membership.paid_amount || 0)}
                      </td>
                      <td>
                        <strong className="font-mono text-orange font-bold text-sm">
                          {formatCurrency(bal)}
                        </strong>
                      </td>
                      <td>
                        <small className="text-muted block">
                          {formatDate(membership.start_date)} to {formatDate(membership.end_date)}
                        </small>
                      </td>
                      <td>
                        <small className="text-muted block">
                          {lastPayment ? formatDate(lastPayment.paid_at) : 'None'}
                        </small>
                      </td>
                      <td>
                        <div className="table-actions-cell">
                          <button
                            className="btn-primary-sm"
                            onClick={() => setActiveCollectItem(item)}
                            title="Collect Payment"
                          >
                            <CreditCard size={13} /> Collect
                          </button>
                          <a
                            href={buildPaymentReminderWhatsAppUrl({
                              memberName: member.full_name,
                              memberMobile: member.mobile,
                              planName: membership.plan_name_snapshot,
                              finalAmount: membership.final_amount,
                              paidAmount: membership.paid_amount || 0,
                              balanceAmount: bal,
                              startDate: membership.start_date,
                              endDate: membership.end_date,
                              invoiceIdOrToken: invoice?.secure_token || invoice?.id || membership.id
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost-sm text-green flex items-center gap-1"
                            onClick={() => {
                              GymStore.sendMemberSplashMessage({
                                userId: member.id,
                                type: 'payment_reminder',
                                title: 'Payment Reminder',
                                message: `You have a remaining balance of ${formatCurrency(bal)} on your ${membership.plan_name_snapshot} membership. Please complete the payment at the front desk.`
                              });
                            }}
                            title="SEND TO WHATSAPP"
                          >
                            <MessageCircle size={13} />
                            <span>SEND TO WHATSAPP</span>
                          </a>
                          <a
                            href={`tel:${member.mobile}`}
                            className="btn-table-action"
                            title="Call Member"
                          >
                            <Phone size={14} />
                          </a>
                          <button
                            className="btn-table-action"
                            onClick={() => onSelectMember(member)}
                            title="View Member Dossier"
                          >
                            <Eye size={14} />
                          </button>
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
            <span className="text-green text-xl font-bold">✓</span>
            <p className="mt-2">No pending balances found! All member accounts are fully settled.</p>
          </div>
        )}
      </div>

      {activeCollectItem && (
        <CollectPaymentModal
          pendingItem={activeCollectItem}
          onSuccess={() => {
            setActiveCollectItem(null);
            reload();
          }}
          onClose={() => setActiveCollectItem(null)}
        />
      )}
    </div>
  );
}
