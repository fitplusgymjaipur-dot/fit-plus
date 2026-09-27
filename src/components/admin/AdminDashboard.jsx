import React from 'react';
import { Users, Activity, Clock3, AlertOctagon, ReceiptText, CalendarCheck, ArrowRight, Phone, MessageCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatCurrency } from '../../lib/invoice';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp';
import Avatar from '../common/Avatar.jsx';

export default function AdminDashboard({ onNavigateTo, onSelectMember, onRenewMember }) {
  const stats = GymStore.getAdminStats();
  const members = GymStore.getMembers();
  const [activeFilter, setActiveFilter] = React.useState('ALL');

  // Expiring in 3 days calculation
  const exp3Members = members.filter(m => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    if (!mem) return false;
    const days = getDaysRemaining(mem.end_date);
    return days >= 0 && days <= 3;
  });

  // Expired members
  const expiredMembersList = members.filter(m => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    if (!mem) return false;
    return getDaysRemaining(mem.end_date) < 0;
  });

  // Expiring soon (<= 7 days)
  const expiring7List = members.filter(m => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    if (!mem) return false;
    const days = getDaysRemaining(mem.end_date);
    return days >= 0 && days <= 7;
  });

  // Pending balance members
  const pendingMembers = members.filter(m => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    return Number(mem?.balance_amount || 0) > 0;
  });

  // Filtered recent members (default to members added in the last 7 days)
  const filteredRecentMembers = React.useMemo(() => {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    let list = members;
    if (activeFilter === 'ACTIVE') {
      list = members.filter(m => {
        const mem = GymStore.getCurrentMembershipForUser(m.id);
        return mem && getMembershipStatus(mem.end_date) === 'active';
      });
    } else if (activeFilter === 'EXPIRING') {
      list = members.filter(m => {
        const mem = GymStore.getCurrentMembershipForUser(m.id);
        if (!mem) return false;
        const days = getDaysRemaining(mem.end_date);
        return days >= 0 && days <= 15;
      });
    } else if (activeFilter === 'PENDING') {
      list = pendingMembers;
    } else {
      // Default ALL: Members added in the last 7 days (with fallback to latest members if none in 7 days)
      const last7Days = members.filter(m => {
        const join = new Date(m.created_at || m.join_date || 0);
        return join >= sevenDaysAgo;
      });
      list = last7Days.length > 0 ? last7Days : members.slice().sort((a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    }
    return list.slice(0, 10);
  }, [members, activeFilter, pendingMembers]);

  const getInitials = (name) => {
    if (!name) return 'FP';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  const getAvatarGradient = (idx) => {
    const gradients = [
      'linear-gradient(135deg, #2563EB, #4F46E5)',
      'linear-gradient(135deg, #0284C7, #2563EB)',
      'linear-gradient(135deg, #7C3AED, #2563EB)',
      'linear-gradient(135deg, #0D9488, #0284C7)',
    ];
    return gradients[idx % gradients.length];
  };

  return (
    <div className="admin-dashboard-container" style={{ margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      {/* Title & Live Floor Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: '20px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em', margin: 0 }}>
          Dashboard Overview
        </h1>
        <span
          style={{
            fontSize: '11px',
            fontWeight: 600,
            padding: '2px 10px',
            borderRadius: '999px',
            backgroundColor: 'rgba(30, 41, 59, 0.8)',
            color: '#94A3B8',
            border: '1px solid rgba(51, 65, 85, 0.6)',
          }}
        >
          Live Gym Floor
        </span>
      </div>

      {/* KPI Metrics Grid */}
      <section className="admin-metrics-desktop-grid">
        {/* Total Members */}
        <div
          onClick={() => onNavigateTo('Members', 'ALL')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(59, 130, 246, 0.18)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#8CA0BA' }}>Total Members</div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#ffffff', margin: '4px 0', lineHeight: 1 }}>{stats.totalMembers}</div>
          <div style={{ fontSize: '10px', color: '#5B6E8A', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#3B82F6', flexShrink: 0 }} />
            <span>Full directory headcount →</span>
          </div>
        </div>

        {/* Active Memberships */}
        <div
          onClick={() => onNavigateTo('Members', 'ACTIVE')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(59, 130, 246, 0.18)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 600, color: '#8CA0BA' }}>Active Memberships</div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#ffffff', margin: '4px 0', lineHeight: 1 }}>{stats.activeMembers}</div>
          <div style={{ fontSize: '10px', color: '#60A5FA', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#3B82F6', flexShrink: 0 }} />
            <span>Valid floor access →</span>
          </div>
        </div>

        {/* Paid Revenue */}
        <div
          onClick={() => onNavigateTo('Invoices')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(59, 130, 246, 0.18)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: '#8CA0BA' }}>
            <span>Paid Revenue</span>
            <ReceiptText size={14} color="#60A5FA" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#ffffff', margin: '4px 0', lineHeight: 1 }}>
            ₹{Number(stats.paidRevenue || 0).toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '10px', color: '#5B6E8A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Confirmed invoices & receipts →
          </div>
        </div>

        {/* Receivables */}
        <div
          onClick={() => onNavigateTo('Pending Payments')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: '#8CA0BA' }}>
            <span>Receivables</span>
            <AlertOctagon size={14} color="#F59E0B" />
          </div>
          <div style={{ fontSize: '24px', fontWeight: 900, color: '#F59E0B', margin: '4px 0', lineHeight: 1 }}>
            ₹{Number(stats.totalBalanceDue || 0).toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '10px', color: '#F59E0B', opacity: 0.9, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {stats.pendingPaymentsCount} member(s) with balance →
          </div>
        </div>

        {/* Today's Check-Ins */}
        <div
          onClick={() => onNavigateTo('Attendance')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(59, 130, 246, 0.18)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: '#8CA0BA' }}>
            <span>Today's Check-Ins</span>
            <CalendarCheck size={14} color="#60A5FA" />
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#ffffff', margin: '4px 0', lineHeight: 1 }}>{stats.todayAttendanceCount}</div>
          <div style={{ fontSize: '10px', color: '#5B6E8A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Attended floor sessions →
          </div>
        </div>

        {/* Expiring Soon */}
        <div
          onClick={() => onNavigateTo('Renewals')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(59, 130, 246, 0.18)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease, border-color 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: '#8CA0BA' }}>
            <span>Expiring Soon</span>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3B82F6' }} />
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#E2E8F0', margin: '4px 0', lineHeight: 1 }}>{stats.expiringSoon}</div>
          <div style={{ fontSize: '10px', color: '#5B6E8A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Renewal targets →
          </div>
        </div>

        {/* Expiring in 3 Days (AMBER CARD) */}
        <div
          onClick={() => onNavigateTo('Members', 'exp3')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700, color: '#F59E0B' }}>
            <span>Expiring in 3 Days</span>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F59E0B', boxShadow: '0 0 6px #F59E0B' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', margin: '4px 0' }}>
            <span style={{ fontSize: '30px', fontWeight: 900, color: '#F59E0B', lineHeight: 1 }}>
              {String(exp3Members.length).padStart(2, '0')}
            </span>
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#F59E0B', textTransform: 'uppercase' }}>
              Urgent
            </span>
          </div>
          <div style={{ fontSize: '10px', color: '#8CA0BA', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Action required →
          </div>
        </div>

        {/* Expired (RED CARD) */}
        <div
          onClick={() => onNavigateTo('Members', 'EXPIRED')}
          style={{
            background: '#0E1424',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '14px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'transform 0.15s ease',
            touchAction: 'manipulation'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700, color: '#EF4444' }}>
            <span>Expired</span>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#EF4444', boxShadow: '0 0 6px #EF4444' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', margin: '4px 0' }}>
            <span style={{ fontSize: '30px', fontWeight: 900, color: '#EF4444', lineHeight: 1 }}>
              {String(expiredMembersList.length).padStart(2, '0')}
            </span>
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase' }}>
              Inactive
            </span>
          </div>
          <div style={{ fontSize: '10px', color: '#8CA0BA', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Immediate follow-up →
          </div>
        </div>
      </section>

      {/* Renewal Queue Banner (from screenshot) */}
      <section style={{ background: '#0E1424', border: '1px solid rgba(59, 130, 246, 0.15)', borderRadius: '14px', padding: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--blue, #3B82F6)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            Renewal Queue
          </span>
          <button
            type="button"
            onClick={() => onNavigateTo('Renewals')}
            style={{ background: 'none', border: 'none', color: 'var(--blue, #3B82F6)', fontSize: '11px', fontWeight: 600, cursor: 'pointer', padding: 0 }}
          >
            All Renewals →
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'rgba(8, 12, 22, 0.8)', padding: '10px 12px', borderRadius: '10px', border: '1px solid rgba(59, 130, 246, 0.08)' }}>
          <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'rgba(16, 185, 129, 0.15)', color: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '13px', fontWeight: 800 }}>
            ✓
          </div>
          <p style={{ fontSize: '12px', color: '#F0F6FC', margin: 0, lineHeight: 1.4 }}>
            <strong>Needs Attention (≤7 Days):</strong>{' '}
            <span style={{ color: '#8CA0BA' }}>
              {expiring7List.length > 0
                ? `${expiring7List.length} membership(s) need renewal attention.`
                : 'All active memberships have > 7 days remaining.'}
            </span>
          </p>
        </div>
      </section>

      {/* Directory Snapshot Section (Recent Members from screenshot) */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--blue, #3B82F6)', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block' }}>
              Directory Snapshot
            </span>
            <h2 style={{ fontSize: '16px', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em', margin: '2px 0 0' }}>
              Recent Members
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTo('Members')}
            style={{ background: 'none', border: 'none', color: 'var(--blue, #3B82F6)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', padding: 0 }}
          >
            <span>View All ({stats.totalMembers})</span>
            <span>→</span>
          </button>
        </div>

        {/* Filter Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none', width: '100%', maxWidth: '100%', minWidth: 0, boxSizing: 'border-box' }}>
          {[
            { id: 'ALL', label: `All (${members.length})` },
            { id: 'ACTIVE', label: 'Active' },
            { id: 'EXPIRING', label: 'Expiring' },
            { id: 'PENDING', label: `Pending Due (${pendingMembers.length})` },
          ].map(chip => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setActiveFilter(chip.id)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                backgroundColor: activeFilter === chip.id ? 'var(--blue, #3B82F6)' : '#0E1424',
                color: activeFilter === chip.id ? '#ffffff' : '#8CA0BA',
                border: activeFilter === chip.id ? 'none' : '1px solid rgba(59, 130, 246, 0.12)',
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Recent Member Cards with Smooth Horizontal Scroll */}
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          gap: '12px',
          overflowX: 'auto',
          touchAction: 'pan-x',
          WebkitOverflowScrolling: 'touch',
          scrollSnapType: 'x mandatory',
          paddingBottom: '8px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}>
          {filteredRecentMembers.map((m, idx) => {
            const mem = GymStore.getCurrentMembershipForUser(m.id);
            const days = mem ? getDaysRemaining(mem.end_date) : 0;
            const status = mem ? getMembershipStatus(mem.end_date) : 'none';
            const isActive = status === 'active';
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
                  minWidth: '275px',
                  maxWidth: '310px',
                  flex: '0 0 auto',
                  scrollSnapAlign: 'start',
                  backgroundColor: '#0E1424',
                  border: '1px solid rgba(59, 130, 246, 0.15)',
                  borderRadius: '16px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.35)',
                }}
              >
                {/* Member Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                    <Avatar
                      src={m.photo_url || m.avatar_url}
                      name={m.full_name}
                      size="md"
                      onClick={() => onSelectMember(m)}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <h3
                        className="member-truncate-name"
                        style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff', margin: 0, letterSpacing: '-0.01em', cursor: 'pointer' }}
                        onClick={() => onSelectMember(m)}
                      >
                        {m.full_name}
                      </h3>
                      <span
                        className="member-truncate-name"
                        style={{ fontSize: '12px', color: '#8CA0BA', fontFamily: 'monospace', display: 'block' }}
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
                      letterSpacing: '0.05em',
                      backgroundColor: isExpired ? 'rgba(239, 68, 68, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                      color: isExpired ? '#EF4444' : '#60A5FA',
                      border: isExpired ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(59, 130, 246, 0.3)',
                    }}
                  >
                    {isExpired ? 'Expired' : 'Active'}
                  </span>
                </div>

                {/* Plan & Validity Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '8px', borderTop: '1px solid rgba(59, 130, 246, 0.08)' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                      Plan
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#F0F6FC' }}>
                      {mem?.plan_name_snapshot || 'Custom Plan'}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                      Validity
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: isExpired ? '#EF4444' : '#10B981' }}>
                      {isExpired ? 'Expired' : `${days} days remaining`}
                    </span>
                  </div>
                </div>

                {/* Action Buttons: Details + WhatsApp */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => onSelectMember(m)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#F0F6FC',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textAlign: 'center',
                    }}
                  >
                    Details
                  </button>
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(16, 185, 129, 0.15)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      color: '#10B981',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    WhatsApp
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
