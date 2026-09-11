import React, { useState } from 'react';
import { Search, Filter, Phone, MessageCircle, RefreshCw, Eye } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { cleanPhoneForTel } from '../../lib/phone.js';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates';
import { formatCurrency } from '../../lib/invoice';
import { calculateStreak } from '../../lib/streak';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp';
import AdminMessageModal from './AdminMessageModal';
import Avatar from '../common/Avatar.jsx';

export default function AdminMembers({ onSelectMember, onRenewMember, initialFilter = 'ALL' }) {
  const members = GymStore.getMembers();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter); // ALL, ACTIVE, EXPIRING, EXPIRED, exp3, expired
  const [sortBy, setSortBy] = useState('name'); // name, expiry, days
  const [messagingMember, setMessagingMember] = useState(null);

  React.useEffect(() => {
    if (initialFilter) {
      setStatusFilter(initialFilter);
    }
  }, [initialFilter]);

  // Filter & Search
  const filteredMembers = members.filter((m) => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    const days = mem ? getDaysRemaining(mem.end_date) : -1;
    const status = mem ? getMembershipStatus(mem.end_date) : 'none';

    // Status filter
    if (statusFilter === 'ACTIVE' && status !== 'active') return false;
    if (statusFilter === 'EXPIRING' && status !== 'expiring_soon') return false;
    if (statusFilter === 'EXPIRED' && status !== 'expired') return false;
    if (statusFilter === 'exp3' && !(days >= 0 && days <= 3)) return false;
    if (statusFilter === 'expired' && days >= 0) return false;

    // Search query
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    return (
      m.full_name.toLowerCase().includes(q) ||
      m.mobile.includes(q) ||
      m.username.toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">DIRECTORY</span>
          <h1 className="admin-page-title">Members Management</h1>
        </div>
        <div className="member-count-badge">
          <strong>{filteredMembers.length}</strong> of {members.length} Members
        </div>
      </div>

      {/* Control Bar: Search & Filters */}
      <div className="admin-controls-bar">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            placeholder="Search by name, mobile number, or username..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-pill-group">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'ACTIVE', label: 'Active' },
            { id: 'EXPIRING', label: 'Expiring' },
            { id: 'EXPIRED', label: 'Expired' },
            ...(statusFilter === 'exp3' ? [{ id: 'exp3', label: 'Expiring in 3 Days (Urgent)' }] : []),
          ].map((st) => (
            <button
              key={st.id}
              className={`filter-pill ${statusFilter === st.id ? 'filter-pill-active' : ''}`}
              onClick={() => setStatusFilter(st.id)}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Stacked Cards (Visible on screens < 768px) */}
      <div className="show-on-mobile" style={{ marginTop: '16px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredMembers.length > 0 ? (
            filteredMembers.map((m) => {
              const mem = GymStore.getCurrentMembershipForUser(m.id);
              const days = mem ? getDaysRemaining(mem.end_date) : 0;
              const status = mem ? getMembershipStatus(mem.end_date) : 'none';
              const isExpired = days < 0;

              const whatsAppUrl = buildRenewalWhatsAppUrl({
                memberName: m.full_name,
                memberMobile: m.mobile,
                planName: mem?.plan_name_snapshot || 'Standard Plan',
                finalAmount: mem?.final_amount || mem?.amount_snapshot || 0,
                expiryDate: mem?.end_date || ''
              });

              return (
                <article
                  key={m.id}
                  style={{
                    backgroundColor: '#0E1424',
                    border: '1px solid rgba(59, 130, 246, 0.12)',
                    borderRadius: '14px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                      <Avatar
                        src={m.photo_url || m.avatar_url}
                        name={m.full_name}
                        size="sm"
                        onClick={() => onSelectMember(m)}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h4
                          className="member-truncate-name"
                          style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff', margin: 0, cursor: 'pointer' }}
                          onClick={() => onSelectMember(m)}
                        >
                          {m.full_name}
                        </h4>
                        <span
                          className="member-truncate-name"
                          style={{ fontSize: '11px', color: '#8CA0BA', fontFamily: 'monospace', display: 'block' }}
                        >
                          @{m.username}
                        </span>
                      </div>
                    </div>

                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '10px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        flexShrink: 0,
                        backgroundColor: isExpired ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                        color: isExpired ? '#EF4444' : '#60A5FA',
                        border: isExpired ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(59, 130, 246, 0.3)',
                      }}
                    >
                      {isExpired ? 'Expired' : 'Active'}
                    </span>
                  </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '8px', borderTop: '1px solid rgba(59, 130, 246, 0.08)' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', display: 'block' }}>Plan</span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#F0F6FC' }}>{mem?.plan_name_snapshot || 'Custom'}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', display: 'block' }}>Validity</span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: isExpired ? '#EF4444' : '#10B981' }}>
                      {isExpired ? 'Expired' : `${days} days left`}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '6px' }}>
                  {/* Action 1: Eye Icon -> Details */}
                  <button
                    type="button"
                    onClick={() => onSelectMember(m)}
                    title="View Member Details & Invoices"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#F0F6FC',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                    }}
                  >
                    <Eye size={14} color="#60A5FA" />
                    <span>Details</span>
                  </button>

                  {/* Action 2: Call Icon -> Direct tel */}
                  <a
                    href={`tel:${cleanPhoneForTel(m.mobile)}`}
                    title={`Call ${m.full_name}`}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.25)',
                      color: '#60A5FA',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <Phone size={14} />
                    <span>Call</span>
                  </a>

                  {/* Action 3: Message Icon -> Composer */}
                  <button
                    type="button"
                    onClick={() => setMessagingMember(m)}
                    title={`Message ${m.full_name}`}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(16, 185, 129, 0.12)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      color: '#10B981',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>Message</span>
                  </button>

                  {/* Renew Button */}
                  <button
                    type="button"
                    onClick={() => onRenewMember(m)}
                    title="Renew Membership"
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(245, 158, 11, 0.12)',
                      border: '1px solid rgba(245, 158, 11, 0.25)',
                      color: '#F59E0B',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                    }}
                  >
                    <RefreshCw size={13} />
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <div className="empty-panel-state">
            <p>No members matched your search criteria.</p>
          </div>
        )}
      </div>
      </div>

      {/* Desktop Table (Hidden on mobile) */}
      <div className="show-on-desktop admin-panel-card mt-4">
        {filteredMembers.length > 0 ? (
          <div className="admin-table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>MEMBER</th>
                  <th>MOBILE</th>
                  <th>PLAN</th>
                  <th>FINANCIALS</th>
                  <th>PAYMENT</th>
                  <th>VALID UNTIL</th>
                  <th>DAYS LEFT</th>
                  <th>STREAK</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m) => {
                  const mem = GymStore.getCurrentMembershipForUser(m.id);
                  const days = mem ? getDaysRemaining(mem.end_date) : 0;
                  const status = mem ? getMembershipStatus(mem.end_date) : 'none';
                  const attendance = GymStore.getUserAttendance(m.id);
                  const streak = calculateStreak(attendance);
                  const bal = Number(mem?.balance_amount || 0);

                  return (
                    <tr key={m.id}>
                      <td>
                        <div className="member-cell" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Avatar
                            src={m.photo_url || m.avatar_url}
                            name={m.full_name}
                            size="sm"
                            onClick={() => onSelectMember(m)}
                          />
                          <div style={{ minWidth: 0 }}>
                            <strong
                              style={{ cursor: 'pointer', display: 'block' }}
                              className="member-truncate-name"
                              onClick={() => onSelectMember(m)}
                            >
                              {m.full_name}
                            </strong>
                            <small className="text-muted block font-mono">@{m.username}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="font-mono text-xs">{m.mobile}</span>
                      </td>
                      <td>
                        <strong>{mem?.plan_name_snapshot || 'No Plan'}</strong>
                      </td>
                      <td>
                        {mem ? (
                          <div>
                            <strong className="font-mono">{formatCurrency(mem.final_amount || mem.amount_snapshot)}</strong>
                            {bal > 0 && (
                              <small className="text-orange block font-mono">
                                Bal: {formatCurrency(bal)}
                              </small>
                            )}
                          </div>
                        ) : '—'}
                      </td>
                      <td>
                        {mem ? (
                          <span className={`status-pill pill-${mem.payment_status || 'paid'}`}>
                            {(mem.payment_status || 'PAID').replace('_', ' ').toUpperCase()}
                          </span>
                        ) : '—'}
                      </td>
                      <td>
                        {mem ? formatDate(mem.end_date) : '—'}
                      </td>
                      <td>
                        {mem ? (
                          days < 0 ? (
                            <span className="text-red font-bold">Expired</span>
                          ) : (
                            <strong className={days <= 7 ? 'text-orange' : 'text-green'}>
                              {days} days
                            </strong>
                          )
                        ) : '—'}
                      </td>
                      <td>
                        <span className="font-bold text-orange">🔥 {streak.currentStreak}</span>
                      </td>
                      <td>
                        <div className="table-actions-cell">
                          <button
                            className="btn-table-action"
                            onClick={() => onSelectMember(m)}
                            title="View Member Dossier"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn-table-action"
                            onClick={() => onRenewMember(m)}
                            title="Renew Membership"
                          >
                            <RefreshCw size={14} />
                          </button>
                          <button
                            className="btn-table-action text-green"
                            onClick={() => setMessagingMember(m)}
                            title="MESSAGE"
                          >
                            <MessageCircle size={14} />
                          </button>
                          <a
                            href={`tel:${cleanPhoneForTel(m.mobile)}`}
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
            <p>No members matched your search criteria.</p>
          </div>
        )}
      </div>

      {/* Member Direct Communication Modal */}
      {messagingMember && (
        <AdminMessageModal
          member={messagingMember}
          onClose={() => setMessagingMember(null)}
        />
      )}
    </div>
  );
}
