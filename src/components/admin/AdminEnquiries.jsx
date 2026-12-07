import React, { useState, useEffect } from 'react';
import { GymStore } from '../../lib/storage.js';
import { formatDate } from '../../lib/dates.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';

export default function AdminEnquiries({ onConvertToMember }) {
  const [enquiries, setEnquiries] = useState(() => GymStore.getEnquiries());
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    GymStore.fetchEnquiries().then((res) => {
      if (res) setEnquiries([...res]);
    });
    const unsub = GymStore.subscribe(() => {
      setEnquiries([...GymStore.getEnquiries()]);
    });
    return unsub;
  }, []);

  const reload = () => {
    setEnquiries([...GymStore.getEnquiries()]);
  };

  const handleStatusChange = (id, newStatus) => {
    GymStore.updateEnquiryStatus(id, newStatus);
    reload();
  };

  const filtered = enquiries.filter((e) => {
    if (statusFilter !== 'ALL' && e.status !== statusFilter.toLowerCase()) return false;
    return true;
  });

  const STATUS_STYLE = {
    new: { bg: 'rgba(59,130,246,0.15)', color: '#3B82F6', label: 'NEW' },
    contacted: { bg: 'rgba(245,158,11,0.15)', color: '#F59E0B', label: 'CONTACTED' },
    converted: { bg: 'rgba(16,185,129,0.15)', color: '#10B981', label: 'CONVERTED' },
    rejected: { bg: 'rgba(239,68,68,0.15)', color: '#EF4444', label: 'REJECTED' },
  };

  const formatDateTime = (val) => {
    if (!val) return 'Recently';
    try {
      const d = new Date(val);
      return `${formatDate(d)}, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      return formatDate(val);
    }
  };

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Enquiries" count={filtered.length} />

      {/* Status Filter Pills */}
      <div style={{ display: 'flex', gap: 8, padding: '0 16px 14px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {['ALL', 'NEW', 'CONTACTED', 'CONVERTED', 'REJECTED'].map((st) => {
          const isActive = statusFilter === st;
          return (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              style={{
                flexShrink: 0,
                height: 34,
                padding: '0 14px',
                borderRadius: 20,
                background: isActive ? '#3B82F6' : '#0E1424',
                border: `1px solid ${isActive ? '#3B82F6' : 'rgba(59,130,246,0.2)'}`,
                color: isActive ? 'white' : '#8CA0BA',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {st}
            </button>
          );
        })}
      </div>

      {/* Cards List */}
      <div style={{ padding: '0 16px' }}>
        {filtered.length > 0 ? (
          filtered.map((enq) => {
            const s = STATUS_STYLE[enq.status] || STATUS_STYLE.new;
            const cleanPhone = (enq.phone || enq.mobile || '').replace(/\D/g, '');
            const waMsg = encodeURIComponent(
              `Hi ${enq.name}, thank you for your interest in FIT PLUS Gym. We'd love to help you start your fitness journey. Are you available for a quick visit to our gym${GymStore.getSettings()?.address ? ` at ${GymStore.getSettings().address}` : ''}?`
            );

            return (
              <div key={enq.id} className="section-card">
                {/* Header: Name + Phone + Date + Status Badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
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
                      {enq.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#8CA0BA', marginTop: 2 }}>
                      {enq.phone || enq.mobile}
                    </div>
                    {(enq.plan_name || enq.interest) && (
                      <div style={{ fontSize: 11, color: '#3B82F6', marginTop: 2, fontWeight: 600 }}>
                        Interested in: {enq.plan_name || enq.interest}
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: '#5B6E8A', marginTop: 3 }}>
                      {formatDateTime(enq.created_at || enq.createdAt)}
                    </div>
                  </div>

                  {/* Status Dropdown / Badge */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <span
                      style={{
                        flexShrink: 0,
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: s.bg,
                        color: s.color,
                        letterSpacing: 0.5,
                      }}
                    >
                      {s.label}
                    </span>
                    <select
                      value={enq.status}
                      onChange={(e) => handleStatusChange(enq.id, e.target.value)}
                      style={{
                        background: '#080C16',
                        border: '1px solid rgba(59,130,246,0.2)',
                        color: '#8CA0BA',
                        fontSize: '10px',
                        borderRadius: '4px',
                        padding: '2px 4px',
                        outline: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <option value="new">Set: New</option>
                      <option value="contacted">Set: Contacted</option>
                      <option value="converted">Set: Converted</option>
                      <option value="rejected">Set: Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Actions: Call, WhatsApp, Convert */}
                <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                  <a
                    href={`tel:${cleanPhone}`}
                    className="action-btn btn-ghost"
                    style={{ flex: 1, height: 40 }}
                  >
                    📞 Call
                  </a>
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${waMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn btn-whatsapp"
                    style={{ flex: 1, height: 40 }}
                  >
                    WhatsApp
                  </a>
                  {enq.status !== 'converted' && (
                    <button
                      className="action-btn btn-primary"
                      style={{ flex: 1, height: 40 }}
                      onClick={() => onConvertToMember && onConvertToMember(enq)}
                    >
                      Convert
                    </button>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="📭"
            title="No Enquiries Yet"
            subtitle="New leads will appear here"
          />
        )}
      </div>
    </div>
  );
}
