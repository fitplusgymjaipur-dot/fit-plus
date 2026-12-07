import React from 'react';
import { 
  Users, Activity, Clock3, AlertOctagon, ReceiptText, CalendarCheck, 
  ArrowRight, Phone, MessageCircle, PauseCircle, Key, X, Check, 
  CheckCircle, ShieldCheck, AlertCircle, Loader2 
} from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatCurrency } from '../../lib/invoice';
import { formatDate, getDaysRemaining, getMembershipStatus, getPlanTag } from '../../lib/dates';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp';
import Avatar from '../common/Avatar.jsx';
import { STATUS_TAGS } from '../../lib/statusTags.js';

export default function AdminDashboard({ onNavigateTo, onSelectMember, onRenewMember }) {
  const [, setUpdateTick] = React.useState(0);
  const [showPauseModal, setShowPauseModal] = React.useState(false);
  const [showCodeModal, setShowCodeModal] = React.useState(false);
  const [tempAttendanceCode, setTempAttendanceCode] = React.useState('');
  const [codeError, setCodeError] = React.useState('');
  const [actionLoading, setActionLoading] = React.useState(false);

  React.useEffect(() => {
    const unsub = GymStore.subscribe(() => {
      setUpdateTick(t => t + 1);
    });
    return unsub;
  }, []);

  const stats = GymStore.getAdminStats();
  const members = GymStore.getMembers();
  const settings = GymStore.getSettings() || {};
  const pauseRequests = GymStore.getPauseRequests() || [];
  const pendingPauseRequests = pauseRequests.filter(r => r.status === 'pending');
  const dailyCodeObj = GymStore.getDailyAttendanceCode();
  const [activeFilter, setActiveFilter] = React.useState('NEW');

  const reminderThreshold = stats.reminderThreshold || 7;

  // Expiring within the reminder window (not yet expired)
  const expiring7List = members.filter(m => GymStore.memberMatchesFilter(m.id, 'EXPIRING'));

  // Pending balance members
  const pendingMembers = members.filter(m => GymStore.memberMatchesFilter(m.id, 'PENDING'));

  // Members who joined in the last 7 days (newest first)
  const newMembers7Days = React.useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return members
      .filter(m => {
        const joined = new Date(m.created_at || m.join_date || 0).getTime();
        return !isNaN(joined) && joined >= sevenDaysAgo;
      })
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }, [members]);

  const filteredRecentMembers = React.useMemo(() => {
    if (activeFilter === 'NEW') return newMembers7Days;
    return members
      .filter(m => GymStore.memberMatchesFilter(m.id, activeFilter))
      .sort((a, b) => GymStore.getMemberStatus(a.id).days - GymStore.getMemberStatus(b.id).days)
      .slice(0, 20);
  }, [members, activeFilter, newMembers7Days]);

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

  const handleApprovePauseRequest = async (req) => {
    setActionLoading(true);
    try {
      const mem = GymStore.getCurrentMembershipForUser(req.memberId);
      if (req.type === 'resume') {
        if (mem) await GymStore.resumeMembership(mem.id);
      } else {
        const days = Number(req.daysRequested) || 30;
        if (mem) await GymStore.pauseMembership(mem.id, days);
      }
      await GymStore.updatePauseRequestStatus(req.id, 'approved');
    } catch (err) {
      alert(err.message || 'Failed to process pause request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDismissPauseRequest = async (req) => {
    setActionLoading(true);
    try {
      await GymStore.updatePauseRequestStatus(req.id, 'dismissed');
    } catch (err) {
      alert(err.message || 'Failed to dismiss request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveAttendanceCode = async (e) => {
    if (e) e.preventDefault();
    const cleanCode = tempAttendanceCode.trim();
    if (!/^\d{5}$/.test(cleanCode)) {
      setCodeError('Please enter exactly 5 digits (0-9).');
      return;
    }
    setActionLoading(true);
    try {
      await GymStore.setDailyAttendanceCode(cleanCode);
      setShowCodeModal(false);
      setCodeError('');
    } catch (err) {
      setCodeError(err.message || 'Failed to set code.');
    } finally {
      setActionLoading(false);
    }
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
          onClick={() => onNavigateTo('Members', 'EXPIRING')}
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
            <span>Expiring Soon (≤{reminderThreshold}d)</span>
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
              {stats.expiring3Days}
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
              {stats.expiredMembers}
            </span>
            <span style={{ fontSize: '10px', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase' }}>
              Inactive
            </span>
          </div>
          <div style={{ fontSize: '10px', color: '#8CA0BA', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            Immediate follow-up →
          </div>
        </div>

        {/* Pause Requests Card (Conditional on membershipPauseEnabled) */}
        {settings.membershipPauseEnabled && (
          <div
            onClick={() => setShowPauseModal(true)}
            style={{
              background: '#0E1424',
              border: pendingPauseRequests.length > 0 ? '1px solid rgba(168, 85, 247, 0.45)' : '1px solid rgba(59, 130, 246, 0.18)',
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: '#C084FC' }}>
              <span>Pause Requests</span>
              <PauseCircle size={14} color="#C084FC" />
            </div>
            <div style={{ fontSize: '30px', fontWeight: 800, color: '#ffffff', margin: '4px 0', lineHeight: 1 }}>
              {pendingPauseRequests.length}
            </div>
            <div style={{ fontSize: '10px', color: '#C084FC', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {pendingPauseRequests.length > 0 ? `${pendingPauseRequests.length} pending · Tap to review →` : 'All clear · Tap to view →'}
            </div>
          </div>
        )}

        {/* Today's Attendance Code Card */}
        <div
          onClick={() => {
            setTempAttendanceCode(dailyCodeObj?.code || '');
            setCodeError('');
            setShowCodeModal(true);
          }}
          style={{
            background: '#0E1424',
            border: dailyCodeObj?.code ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid rgba(245, 158, 11, 0.35)',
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: dailyCodeObj?.code ? '#34D399' : '#FBBF24' }}>
            <span>Today's Code</span>
            <Key size={14} color={dailyCodeObj?.code ? '#34D399' : '#FBBF24'} />
          </div>
          <div style={{ fontSize: dailyCodeObj?.code ? '26px' : '16px', fontWeight: 800, color: '#ffffff', margin: '4px 0', lineHeight: 1.1, letterSpacing: dailyCodeObj?.code ? '2px' : 'normal' }}>
            {dailyCodeObj?.code ? dailyCodeObj.code : 'No code set'}
          </div>
          <div style={{ fontSize: '10px', color: dailyCodeObj?.code ? '#10B981' : '#F59E0B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {dailyCodeObj?.code ? `${stats.todayAttendanceCount} floor check-in(s) · Tap to edit` : 'Tap to set 5-digit code →'}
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
            <strong>Needs Attention (≤{reminderThreshold} Days):</strong>{' '}
            <span style={{ color: '#8CA0BA' }}>
              {expiring7List.length > 0
                ? `${expiring7List.length} membership(s) expiring soon`
                : `No membership expires in the next ${reminderThreshold} days`}
              {stats.expiredMembers > 0 ? ` · ${stats.expiredMembers} already expired.` : '.'}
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
              {activeFilter === 'NEW' ? 'Recent Members' : activeFilter === 'EXPIRED' ? 'Expired Members' : activeFilter === 'EXPIRING' ? 'Expiring Soon' : 'Pending Dues'}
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
            { id: 'NEW', label: `New · 7 Days (${newMembers7Days.length})` },
            { id: 'EXPIRING', label: `Expiring (${stats.expiringSoon})` },
            { id: 'EXPIRED', label: `Expired (${stats.expiredMembers})` },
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
          {filteredRecentMembers.length === 0 && (
            <div style={{ width: '100%', padding: '18px 14px', borderRadius: '14px', border: '1px dashed rgba(59, 130, 246, 0.2)', color: '#8CA0BA', fontSize: '12px', textAlign: 'center' }}>
              {activeFilter === 'NEW' ? 'No new members joined in the last 7 days.' : 'No members in this list.'}
            </div>
          )}
          {filteredRecentMembers.map((m, idx) => {
            const { mem, days, status } = GymStore.getMemberStatus(m.id);
            const isExpired = status === 'expired';
            const tag = STATUS_TAGS[status] || STATUS_TAGS.none;
            const reminder = GymStore.getReminderInfo(m);
            const quote = GymStore.getRenewalQuote(mem);

            const whatsAppUrl = buildRenewalWhatsAppUrl({
              memberName: m.full_name,
              memberMobile: m.mobile,
              planName: quote.planName,
              finalAmount: quote.amount,
              expiryDate: mem?.end_date || '',
              isExpired
            });

            return (
              <article
                key={m.id}
                className="dash-member-card"
                style={{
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
                      flexShrink: 0,
                      backgroundColor: tag.bg,
                      color: tag.color,
                      border: `1px solid ${tag.border}`,
                    }}
                  >
                    {tag.label}
                  </span>
                </div>

                {/* Plan & Validity Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '8px', borderTop: '1px solid rgba(59, 130, 246, 0.08)' }}>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                      Plan
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#F0F6FC' }}>
                      {getPlanTag(mem)}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '10px', color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                      Validity
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: tag.color }}>
                      {!mem ? '—' : isExpired ? `Expired · ${formatDate(mem.end_date)}` : status === 'paused' ? 'Paused' : `${days} day${days === 1 ? '' : 's'} left`}
                    </span>
                  </div>
                </div>

                {reminder.messaged && (
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#34D399', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <CheckCircle size={12} /> Messaged on {formatDate(reminder.at)}
                  </div>
                )}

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
                    onClick={() => GymStore.markMemberMessaged(m.id, isExpired ? 'expired' : 'renewal')}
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
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {reminder.messaged ? 'Message Again' : 'WhatsApp'}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* PAUSE REQUESTS MODAL */}
      {showPauseModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          boxSizing: 'border-box'
        }}>
          <div style={{
            background: '#0B1120',
            border: '1px solid rgba(168, 85, 247, 0.3)',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '520px',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
          }}>
            {/* Modal Header */}
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#0E1628'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <PauseCircle size={18} color="#C084FC" />
                  Membership Pause Requests
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '11px', color: '#8CA0BA' }}>
                  {pendingPauseRequests.length} pending review
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPauseModal(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94A3B8',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body / Request List */}
            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {pendingPauseRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 16px', color: '#8CA0BA' }}>
                  <CheckCircle size={36} color="#10B981" style={{ margin: '0 auto 12px', display: 'block', opacity: 0.8 }} />
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>No pending pause requests</div>
                  <p style={{ fontSize: '12px', margin: '4px 0 0', color: '#64748B' }}>
                    All member requests have been reviewed and acted upon.
                  </p>
                </div>
              ) : (
                pendingPauseRequests.map((req) => (
                  <div
                    key={req.id}
                    style={{
                      background: '#0E1424',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '12px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
                          {req.memberName || 'Member'}
                        </div>
                        <div style={{ fontSize: '12px', color: '#8CA0BA', marginTop: '2px' }}>
                          {req.memberPhone}
                        </div>
                      </div>
                      <span style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: req.type === 'resume' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(168, 85, 247, 0.15)',
                        color: req.type === 'resume' ? '#34D399' : '#C084FC',
                        border: `1px solid ${req.type === 'resume' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(168, 85, 247, 0.3)'}`
                      }}>
                        {req.type === 'resume' ? 'Early Resume' : `Pause: ${req.daysRequested} Days`}
                      </span>
                    </div>

                    {req.reason && (
                      <div style={{
                        fontSize: '12px',
                        color: '#CBD5E1',
                        background: 'rgba(0, 0, 0, 0.3)',
                        padding: '8px 10px',
                        borderRadius: '6px',
                        borderLeft: '3px solid #A855F7'
                      }}>
                        "{req.reason}"
                      </div>
                    )}

                    <div style={{ fontSize: '10px', color: '#64748B' }}>
                      Requested: {formatDate(req.requestedAt)}
                    </div>

                    <div style={{ display: 'flex', gap: '8px', paddingTop: '4px' }}>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleApprovePauseRequest(req)}
                        style={{
                          flex: 2,
                          padding: '9px 12px',
                          borderRadius: '8px',
                          background: req.type === 'resume' ? '#10B981' : '#8B5CF6',
                          color: '#ffffff',
                          border: 'none',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          opacity: actionLoading ? 0.6 : 1
                        }}
                      >
                        {actionLoading ? <Loader2 size={13} className="spin" /> : <Check size={13} />}
                        {req.type === 'resume' ? 'Resume Membership' : 'Pause Membership'}
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleDismissPauseRequest(req)}
                        style={{
                          flex: 1,
                          padding: '9px 12px',
                          borderRadius: '8px',
                          background: 'rgba(239, 68, 68, 0.12)',
                          color: '#EF4444',
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          opacity: actionLoading ? 0.6 : 1
                        }}
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ATTENDANCE CODE MODAL */}
      {showCodeModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          boxSizing: 'border-box'
        }}>
          <div style={{
            background: '#0B1120',
            border: '1px solid rgba(59, 130, 246, 0.3)',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '420px',
            padding: '24px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'rgba(59, 130, 246, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#60A5FA'
                }}>
                  <Key size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                    Today's Attendance Code
                  </h3>
                  <div style={{ fontSize: '11px', color: '#8CA0BA' }}>
                    Valid for floor entry today only
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94A3B8',
                  cursor: 'pointer'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveAttendanceCode} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ margin: 0, fontSize: '12px', color: '#94A3B8', lineHeight: 1.5 }}>
                Enter a 5-digit daily security code. Members will enter this code on their dashboard to record attendance.
              </p>

              <div>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={5}
                  autoFocus
                  placeholder="e.g. 58392"
                  value={tempAttendanceCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 5);
                    setTempAttendanceCode(val);
                    if (codeError) setCodeError('');
                  }}
                  style={{
                    width: '100%',
                    height: '52px',
                    fontSize: '24px',
                    fontWeight: 800,
                    letterSpacing: '8px',
                    textAlign: 'center',
                    background: '#0E1424',
                    border: codeError ? '1px solid #EF4444' : '1px solid rgba(59, 130, 246, 0.3)',
                    borderRadius: '10px',
                    color: '#ffffff',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
                {codeError && (
                  <div style={{ fontSize: '11px', color: '#EF4444', marginTop: '6px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                    <AlertCircle size={12} /> {codeError}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => setShowCodeModal(false)}
                  style={{
                    flex: 1,
                    height: '42px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#94A3B8',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  style={{
                    flex: 2,
                    height: '42px',
                    borderRadius: '10px',
                    background: '#3B82F6',
                    color: '#ffffff',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    opacity: actionLoading ? 0.6 : 1
                  }}
                >
                  {actionLoading ? <Loader2 size={15} className="spin" /> : <Check size={15} />}
                  Save Today's Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
