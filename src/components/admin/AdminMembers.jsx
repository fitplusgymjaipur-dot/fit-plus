import React, { useState } from 'react';
import { Search, Filter, Phone, MessageCircle, RefreshCw, Eye } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates';
import { formatCurrency } from '../../lib/invoice';
import { calculateStreak } from '../../lib/streak';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp';
import AdminMessageModal from './AdminMessageModal';

export default function AdminMembers({ onSelectMember, onRenewMember }) {
  const members = GymStore.getMembers();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, ACTIVE, EXPIRING, EXPIRED
  const [sortBy, setSortBy] = useState('name'); // name, expiry, days
  const [messagingMember, setMessagingMember] = useState(null);

  // Filter & Search
  const filteredMembers = members.filter((m) => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    const days = mem ? getDaysRemaining(mem.end_date) : -1;
    const status = mem ? getMembershipStatus(mem.end_date) : 'none';

    // Status filter
    if (statusFilter === 'ACTIVE' && status !== 'active') return false;
    if (statusFilter === 'EXPIRING' && status !== 'expiring_soon') return false;
    if (statusFilter === 'EXPIRED' && status !== 'expired') return false;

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
          {['ALL', 'ACTIVE', 'EXPIRING', 'EXPIRED'].map((st) => (
            <button
              key={st}
              className={`filter-pill ${statusFilter === st ? 'filter-pill-active' : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="admin-panel-card mt-4">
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
                        <div className="member-cell flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-surface-border text-xs flex items-center justify-center font-bold overflow-hidden flex-shrink-0">
                            {m.avatar_url ? (
                              <img src={m.avatar_url} alt={m.full_name} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />
                            ) : (
                              m.full_name?.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <strong>{m.full_name}</strong>
                            <small className="text-muted block">@{m.username}</small>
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
                            href={`tel:${m.mobile}`}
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
