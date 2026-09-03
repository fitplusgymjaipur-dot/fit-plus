import React, { useState } from 'react';
import { ClipboardList, Filter } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatDate, getMembershipStatus } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';

export default function AdminMemberships() {
  const memberships = GymStore.getAllMembershipsWithDetails();
  const [filterPlan, setFilterPlan] = useState('ALL');
  const [filterPayment, setFilterPayment] = useState('ALL');

  const filtered = memberships.filter((m) => {
    if (filterPlan !== 'ALL' && !m.plan_name_snapshot.includes(filterPlan)) return false;
    if (filterPayment !== 'ALL' && m.payment_status !== filterPayment) return false;
    return true;
  });

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">TRANSACTION LEDGER</span>
          <h1 className="admin-page-title">Memberships Registry</h1>
          <p className="admin-page-sub">
            Complete historical record of all membership subscriptions and renewals. Prior records are permanently preserved.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="admin-controls-bar">
        <div className="filter-select-group">
          <label className="text-xs text-muted mr-2">Plan Type:</label>
          <select value={filterPlan} onChange={(e) => setFilterPlan(e.target.value)}>
            <option value="ALL">All Plans</option>
            <option value="1 MONTH">1 Month</option>
            <option value="3 MONTHS">3 Months</option>
            <option value="6 MONTHS">6 Months</option>
            <option value="12 MONTHS">12 Months</option>
            <option value="CUSTOM">Custom</option>
          </select>
        </div>

        <div className="filter-select-group">
          <label className="text-xs text-muted mr-2">Payment Status:</label>
          <select value={filterPayment} onChange={(e) => setFilterPayment(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="partially_paid">Partially Paid</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* Table */}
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
                  <th>PAID / BALANCE</th>
                  <th>VALIDITY</th>
                  <th>PAYMENT</th>
                  <th>MEMBERSHIP</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const status = getMembershipStatus(m.end_date);
                  const bal = Number(m.balance_amount || 0);

                  return (
                    <tr key={m.id}>
                      <td>
                        <strong>{m.member_name}</strong>
                        <small className="text-muted block">@{m.member_username} · {m.member_mobile}</small>
                      </td>
                      <td>
                        <strong>{m.plan_name_snapshot}</strong>
                        <small className="text-muted block">{m.duration_months} Month(s)</small>
                      </td>
                      <td className="font-mono text-muted">{formatCurrency(m.original_amount || m.final_amount || m.amount_snapshot)}</td>
                      <td className="font-mono text-green">
                        {Number(m.discount_amount) > 0 ? `- ${formatCurrency(m.discount_amount)}` : '₹0'}
                      </td>
                      <td className="font-mono font-bold">{formatCurrency(m.final_amount || m.amount_snapshot)}</td>
                      <td>
                        <div>
                          <span className="text-green font-mono font-bold block">
                            Paid: {formatCurrency(m.paid_amount ?? (m.final_amount || m.amount_snapshot))}
                          </span>
                          {bal > 0 ? (
                            <span className="text-orange font-mono text-xs block">
                              Bal: {formatCurrency(bal)}
                            </span>
                          ) : (
                            <span className="text-muted text-xs block">Settled</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <small className="text-muted block">
                          {formatDate(m.start_date)} to {formatDate(m.end_date)}
                        </small>
                      </td>
                      <td>
                        <span className={`status-pill pill-${m.payment_status || 'paid'}`}>
                          {(m.payment_status || 'PAID').replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span className={`status-pill pill-${status}`}>
                          {status.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel-state">
            <p>No memberships found matching the selected filter criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
