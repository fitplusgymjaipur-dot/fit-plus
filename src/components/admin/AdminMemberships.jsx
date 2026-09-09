import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';

export default function AdminMemberships({ onSelectMember }) {
  const memberships = GymStore.getAllMembershipsWithDetails();
  const allMembers = GymStore.getMembers();
  const [filterPlan, setFilterPlan] = useState('ALL');
  const [filterPayment, setFilterPayment] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = memberships.filter((m) => {
    if (filterPlan !== 'ALL' && !m.plan_name_snapshot?.toUpperCase().includes(filterPlan)) return false;
    if (filterPayment !== 'ALL' && m.payment_status !== filterPayment) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = m.member_name?.toLowerCase().includes(q);
      const matchUser = m.member_username?.toLowerCase().includes(q);
      const matchMobile = m.member_mobile?.includes(q);
      if (!matchName && !matchUser && !matchMobile) return false;
    }
    return true;
  });

  const handleDetailsClick = (m) => {
    if (onSelectMember) {
      const target = allMembers.find((mem) => mem.id === m.user_id || mem.id === m.member_id) || {
        id: m.user_id || m.member_id,
        full_name: m.member_name,
        username: m.member_username,
        mobile: m.member_mobile,
      };
      onSelectMember(target);
    }
  };

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Memberships" count={filtered.length} />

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
            placeholder="Search member, username or phone..."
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

      {/* Filter Pills - Plan */}
      <div style={{ display: 'flex', gap: 8, padding: '0 16px 10px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {['ALL', '1 MONTH', '3 MONTHS', '6 MONTHS', '12 MONTHS', 'CUSTOM'].map((p) => {
          const isActive = filterPlan === p;
          return (
            <button
              key={p}
              onClick={() => setFilterPlan(p)}
              style={{
                flexShrink: 0,
                height: 32,
                padding: '0 12px',
                borderRadius: 20,
                background: isActive ? '#3B82F6' : '#0E1424',
                border: `1px solid ${isActive ? '#3B82F6' : 'rgba(59,130,246,0.18)'}`,
                color: isActive ? 'white' : '#8CA0BA',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {p}
            </button>
          );
        })}
      </div>

      {/* Cards List */}
      <div style={{ padding: '0 16px' }}>
        {filtered.length > 0 ? (
          filtered.map((m) => {
            const daysLeft = getDaysRemaining(m.end_date);
            const status = getMembershipStatus(m.end_date);
            const cleanMobile = (m.member_mobile || '').replace(/\D/g, '');
            const initials = (m.member_name || 'Member')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div key={m.id} className="section-card">
                {/* Top row: avatar + name + status */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      flexShrink: 0,
                      background: '#1e3a5f',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                      fontWeight: 700,
                      color: '#3B82F6',
                    }}
                  >
                    {initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: '#F0F6FC',
                      }}
                    >
                      {m.member_name}
                    </div>
                    <div style={{ fontSize: 11, color: '#5B6E8A', marginTop: 2 }}>
                      @{m.member_username}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 6,
                      letterSpacing: 0.5,
                      background: status === 'active' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                      color: status === 'active' ? '#10B981' : '#EF4444',
                    }}
                  >
                    {status.toUpperCase()}
                  </span>
                </div>

                {/* Info grid: 2 columns */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                  <div>
                    <span className="field-label">Plan</span>
                    <span className="field-value">{m.plan_name_snapshot}</span>
                  </div>
                  <div>
                    <span className="field-label">Validity</span>
                    <span className="field-value" style={{ color: daysLeft < 7 ? '#F59E0B' : '#F0F6FC' }}>
                      {daysLeft < 0 ? 'Expired' : `${daysLeft} days left`}
                    </span>
                  </div>
                  <div>
                    <span className="field-label">Started</span>
                    <span className="field-value">{formatDate(m.start_date)}</span>
                  </div>
                  <div>
                    <span className="field-label">Expires</span>
                    <span className="field-value">{formatDate(m.end_date)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="action-btn btn-ghost"
                    style={{ flex: 1, height: 40 }}
                    onClick={() => handleDetailsClick(m)}
                  >
                    Details
                  </button>
                  <a
                    href={`https://wa.me/91${cleanMobile}`}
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
            icon="📋"
            title="No Memberships Found"
            subtitle="No membership records match the current filter or search criteria."
          />
        )}
      </div>
    </div>
  );
}
