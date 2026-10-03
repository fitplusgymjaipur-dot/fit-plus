import React, { useState, useEffect } from 'react';
import { Search, Filter, Phone, MessageCircle, RefreshCw, Eye, Trash2, Loader2 } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { cleanPhoneForTel } from '../../lib/phone.js';
import { formatDate, getDaysLeft, getDaysRemaining, getMembershipStatus, getPlanLabel, getPlanTag } from '../../lib/dates';
import { formatCurrency } from '../../lib/invoice';
import { calculateStreak } from '../../lib/streak';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp';
import AdminMessageModal from './AdminMessageModal';
import Avatar from '../common/Avatar.jsx';

export default function AdminMembers({ onSelectMember, onRenewMember, initialFilter = 'ALL' }) {
  const [membersList, setMembersList] = useState(() => GymStore.getMembers());
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialFilter); // ALL, ACTIVE, EXPIRING, EXPIRED, exp3, expired
  const [sortBy, setSortBy] = useState('name'); // name, expiry, days
  const [messagingMember, setMessagingMember] = useState(null);
  const [deletingMember, setDeletingMember] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setMembersList([...GymStore.getMembers()]);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const handleDeleteMember = async () => {
    if (!deletingMember) return;
    try {
      setIsDeleting(true);
      await GymStore.deleteMember(deletingMember.id);
      setToastMessage(`${deletingMember.full_name} has been deleted`);
      setDeletingMember(null);
    } catch (err) {
      alert(err.message || 'Failed to delete member');
    } finally {
      setIsDeleting(false);
    }
  };

  React.useEffect(() => {
    if (initialFilter) {
      const normalized = initialFilter.toLowerCase() === 'expired' ? 'EXPIRED' : initialFilter;
      setStatusFilter(normalized);
    }
  }, [initialFilter]);

  // Filter & Search
  const filteredMembers = membersList.filter((m) => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    const target = mem || m;
    const days = target ? getDaysLeft(target) : -1;
    const status = target ? getMembershipStatus(target.expiryDate || target.end_date) : 'none';

    // Status filter
    if (statusFilter === 'ACTIVE' && status !== 'active') return false;
    if (statusFilter === 'EXPIRING' && status !== 'expiring_soon') return false;
    if (statusFilter === 'EXPIRED' && status !== 'expired') return false;
    if (statusFilter === 'exp3' && !(days >= 0 && days <= 3)) return false;
    if (statusFilter === 'expired' && days > 0) return false;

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
          <strong>{filteredMembers.length}</strong> of {membersList.length} Members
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
              const target = mem || m;
              const days = target ? getDaysLeft(target) : 0;
              const isExpired = days <= 0;

              const whatsAppUrl = buildRenewalWhatsAppUrl({
                memberName: m.full_name,
                memberMobile: m.mobile,
                planName: getPlanLabel(target),
                finalAmount: target?.final_amount || target?.amount_snapshot || target?.finalAmount || 0,
                expiryDate: target?.end_date || target?.expiryDate || ''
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
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#F0F6FC' }}>{getPlanLabel(target)}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', display: 'block' }}>Validity</span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: isExpired ? '#EF4444' : '#10B981' }}>
                      {isExpired ? 'Expired' : `${days} days left`}
                    </span>
                  </div>
                </div>

                <div className="member-row" style={{ paddingTop: '6px' }}>
                  <div className="member-actions" style={{ width: '100%', justifyContent: 'space-between', gap: '6px' }}>
                    {/* Action 1: Eye Icon -> Details */}
                    <button
                      type="button"
                      onClick={() => onSelectMember(m)}
                      title="View Member Details & Invoices"
                      style={{
                        flex: 1,
                        padding: '6px 8px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        color: '#F0F6FC',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        minWidth: 0,
                      }}
                    >
                      <Eye size={13} color="#60A5FA" />
                      <span>Details</span>
                    </button>

                    {/* Action 2: Call Icon -> Direct tel */}
                    <a
                      href={`tel:${cleanPhoneForTel(m.mobile)}`}
                      title={`Call ${m.full_name}`}
                      style={{
                        padding: '6px 9px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(59, 130, 246, 0.12)',
                        border: '1px solid rgba(59, 130, 246, 0.25)',
                        color: '#60A5FA',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '3px',
                        flexShrink: 0,
                      }}
                    >
                      <Phone size={13} />
                      <span>Call</span>
                    </a>

                    {/* Action 3: Message Icon -> Composer */}
                    <button
                      type="button"
                      onClick={() => setMessagingMember(m)}
                      title={`Message ${m.full_name}`}
                      style={{
                        padding: '6px 9px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(16, 185, 129, 0.12)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        color: '#10B981',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '3px',
                        flexShrink: 0,
                      }}
                    >
                      <MessageCircle size={13} />
                      <span>Msg</span>
                    </button>

                    {/* Renew Button */}
                    <button
                      type="button"
                      onClick={() => onRenewMember(m)}
                      title="Renew Membership"
                      style={{
                        minWidth: '32px',
                        width: '32px',
                        height: '32px',
                        padding: 0,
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
                        flexShrink: 0,
                      }}
                    >
                      <RefreshCw size={13} />
                    </button>

                    {/* Delete Button (FIX 4 & FIX 8) */}
                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => setDeletingMember(m)}
                      title={`Delete ${m.full_name}`}
                    >
                      <Trash2 size={13} color="#EF4444" />
                    </button>
                  </div>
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
                  const target = mem || m;
                  const days = target ? getDaysLeft(target) : 0;
                  const status = target ? getMembershipStatus(target.expiryDate || target.end_date) : 'none';
                  const attendance = GymStore.getUserAttendance(m.id);
                  const streak = calculateStreak(attendance);
                  const bal = Number(target?.balance_amount || target?.balanceAmount || 0);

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
                        <strong>{getPlanLabel(target)}</strong>
                      </td>
                      <td>
                        {target ? (
                          <div>
                            <strong className="font-mono">{formatCurrency(target.final_amount || target.amount_snapshot || target.finalAmount || 0)}</strong>
                            {bal > 0 && (
                              <small className="text-orange block font-mono">
                                Bal: {formatCurrency(bal)}
                              </small>
                            )}
                          </div>
                        ) : '—'}
                      </td>
                      <td>
                        {target ? (
                          <span className={`status-pill pill-${target.payment_status || target.paymentStatus || 'paid'}`}>
                            {(target.payment_status || target.paymentStatus || 'PAID').replace('_', ' ').toUpperCase()}
                          </span>
                        ) : '—'}
                      </td>
                      <td>
                        {target ? formatDate(target.end_date || target.expiryDate) : '—'}
                      </td>
                      <td>
                        {target ? (
                          days <= 0 ? (
                            <span className="text-red font-bold">Expired</span>
                          ) : (
                            <strong className={days <= 7 ? 'text-orange' : 'text-green'}>
                              {days} days left
                            </strong>
                          )
                        ) : '—'}
                      </td>
                      <td>
                        <span className="font-bold text-orange">🔥 {streak.currentStreak}</span>
                      </td>
                      <td>
                        <div className="table-actions-cell member-actions">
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
                          <button
                            className="btn-table-action delete-btn"
                            style={{ color: '#EF4444' }}
                            onClick={() => setDeletingMember(m)}
                            title={`Delete ${m.full_name}`}
                          >
                            <Trash2 size={14} color="#EF4444" />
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

      {/* Delete Confirmation Modal (FIX 8) */}
      {deletingMember && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            backgroundColor: 'rgba(4, 7, 17, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            backdropFilter: 'blur(6px)',
          }}
          onClick={!isDeleting ? () => setDeletingMember(null) : undefined}
        >
          <div
            className="modal-card"
            style={{
              backgroundColor: '#0E1424',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              borderRadius: '16px',
              padding: '24px',
              maxWidth: '440px',
              width: '100%',
              boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Trash2 size={22} color="#EF4444" />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                Delete {deletingMember.full_name}?
              </h3>
            </div>

            <p style={{ color: '#CBD5E1', fontSize: '14px', lineHeight: 1.5, margin: '0 0 20px' }}>
              This will permanently delete this member and all their data including attendance history, payments, and invoices. This action cannot be undone.
            </p>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn-ghost"
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  color: '#F0F6FC',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                }}
                onClick={() => setDeletingMember(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  backgroundColor: '#EF4444',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                onClick={handleDeleteMember}
                disabled={isDeleting}
              >
                {isDeleting && <Loader2 size={14} className="animate-spin" />}
                <span>{isDeleting ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: '#10B981',
            color: '#ffffff',
            padding: '12px 20px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
            fontSize: '14px',
            fontWeight: 700,
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
