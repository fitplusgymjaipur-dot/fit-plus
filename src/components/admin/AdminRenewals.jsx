import React, { useState } from 'react';
import { Clock, RefreshCw, MessageCircle, Phone, AlertCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates';
import { formatCurrency } from '../../lib/invoice';
import { buildCategoryRenewalWhatsAppUrl } from '../../lib/whatsapp';

export default function AdminRenewals({ onRenewMember }) {
  const members = GymStore.getMembers();
  const [activeGroup, setActiveGroup] = useState('ALL'); // ALL, TODAY, 3DAYS, 7DAYS, EXPIRED

  // Process all members and their current membership
  const categorized = members.map((m) => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    const days = mem ? getDaysRemaining(mem.end_date) : -999;
    const status = mem ? getMembershipStatus(mem.end_date) : 'expired';
    return { member: m, membership: mem, daysRemaining: days, status };
  });

  const expiringToday = categorized.filter((c) => c.membership && c.daysRemaining === 0);
  const expiring3Days = categorized.filter((c) => c.membership && c.daysRemaining > 0 && c.daysRemaining <= 3);
  const expiring7Days = categorized.filter((c) => c.membership && c.daysRemaining > 3 && c.daysRemaining <= 7);
  const expired = categorized.filter((c) => !c.membership || c.daysRemaining < 0);

  let currentList = categorized;
  if (activeGroup === 'TODAY') currentList = expiringToday;
  if (activeGroup === '3DAYS') currentList = expiring3Days;
  if (activeGroup === '7DAYS') currentList = expiring7Days;
  if (activeGroup === 'EXPIRED') currentList = expired;

  const handleSendWhatsAppNotice = (member, membership, rowCategory, daysRemaining) => {
    let title = 'Membership Renewal Notice';
    let message = `Your Fit Plus membership expires in ${daysRemaining} days. Renew your membership to continue your progress without interruption.`;
    if (rowCategory === 'TODAY') {
      title = 'Membership Expires Today';
      message = 'Your Fit Plus membership expires today. Please renew to continue your fitness journey.';
    } else if (rowCategory === 'EXPIRED') {
      title = 'Membership Expired';
      message = 'Your Fit Plus membership has expired. Renew your membership to continue your Fit Plus journey.';
    }
    GymStore.sendMemberSplashMessage({
      userId: member.id,
      type: rowCategory === 'EXPIRED' ? 'expired' : 'expiry',
      title,
      message
    });
  };

  const renderRenewalsTable = (list, title) => (
    <div className="admin-panel-card mb-6">
      <div className="card-header-bar">
        <h3 className="card-title">{title} ({list.length})</h3>
      </div>

      {list.length > 0 ? (
        <div className="admin-table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>MEMBER</th>
                <th>PLAN</th>
                <th>EXPIRY DATE</th>
                <th>DAYS REMAINING</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {list.map(({ member, membership, daysRemaining, status }) => {
                let rowCategory = 'EXPIRED';
                if (daysRemaining === 0) rowCategory = 'TODAY';
                else if (daysRemaining > 0 && daysRemaining <= 3) rowCategory = '3DAYS';
                else if (daysRemaining > 3 && daysRemaining <= 7) rowCategory = '7DAYS';

                const waUrl = buildCategoryRenewalWhatsAppUrl({
                  username: member.username,
                  memberMobile: member.mobile,
                  category: rowCategory,
                  daysRemaining
                });

                return (
                  <tr key={member.id}>
                    <td>
                      <strong>{member.full_name}</strong>
                      <small className="text-muted block">@{member.username} · {member.mobile}</small>
                    </td>
                    <td>{membership?.plan_name_snapshot || 'None'}</td>
                    <td>{membership ? formatDate(membership.end_date) : '—'}</td>
                    <td>
                      {daysRemaining < 0 ? (
                        <span className="text-red font-bold">Expired</span>
                      ) : daysRemaining === 0 ? (
                        <span className="text-orange font-bold">Expires Today</span>
                      ) : (
                        <strong className={daysRemaining <= 3 ? 'text-orange' : 'text-green'}>
                          {daysRemaining} Days
                        </strong>
                      )}
                    </td>
                    <td>
                      <span className={`status-pill pill-${status}`}>{status.toUpperCase()}</span>
                    </td>
                    <td>
                      <div className="table-actions-cell">
                        <button
                          className="btn-primary-sm"
                          onClick={() => onRenewMember(member)}
                        >
                          <RefreshCw size={13} /> Renew
                        </button>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-ghost-sm text-green flex items-center gap-1"
                          onClick={() => handleSendWhatsAppNotice(member, membership, rowCategory, daysRemaining)}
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
          <p>No members in this queue.</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">RETENTION & CONTINUITY</span>
          <h1 className="admin-page-title">Renewals Hub</h1>
          <p className="admin-page-sub">
            Prioritize outreach to members nearing expiry. Early renewals preserve all remaining days automatically.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="filter-pill-group mb-4">
        <button
          className={`filter-pill ${activeGroup === 'ALL' ? 'filter-pill-active' : ''}`}
          onClick={() => setActiveGroup('ALL')}
        >
          All Categories ({categorized.length})
        </button>
        <button
          className={`filter-pill ${activeGroup === 'TODAY' ? 'filter-pill-active' : ''}`}
          onClick={() => setActiveGroup('TODAY')}
        >
          Expiring Today ({expiringToday.length})
        </button>
        <button
          className={`filter-pill ${activeGroup === '3DAYS' ? 'filter-pill-active' : ''}`}
          onClick={() => setActiveGroup('3DAYS')}
        >
          Within 3 Days ({expiring3Days.length})
        </button>
        <button
          className={`filter-pill ${activeGroup === '7DAYS' ? 'filter-pill-active' : ''}`}
          onClick={() => setActiveGroup('7DAYS')}
        >
          Within 7 Days ({expiring7Days.length})
        </button>
        <button
          className={`filter-pill ${activeGroup === 'EXPIRED' ? 'filter-pill-active' : ''}`}
          onClick={() => setActiveGroup('EXPIRED')}
        >
          Expired ({expired.length})
        </button>
      </div>

      {activeGroup === 'ALL' ? (
        <>
          {renderRenewalsTable(expiringToday, 'Expiring Today')}
          {renderRenewalsTable(expiring3Days, 'Expiring Within 3 Days')}
          {renderRenewalsTable(expiring7Days, 'Expiring Within 7 Days')}
          {renderRenewalsTable(expired, 'Expired Memberships')}
        </>
      ) : (
        renderRenewalsTable(currentList, `Queue: ${activeGroup}`)
      )}
    </div>
  );
}
