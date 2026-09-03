import React from 'react';
import { Users, Activity, Clock3, AlertOctagon, ReceiptText, CalendarCheck, ArrowRight, Phone, MessageCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatCurrency } from '../../lib/invoice';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates';
import { buildRenewalWhatsAppUrl } from '../../lib/whatsapp';

export default function AdminDashboard({ onNavigateTo, onSelectMember, onRenewMember }) {
  const stats = GymStore.getAdminStats();
  const members = GymStore.getMembers();

  // Expiring soon members list
  const expiringSoonList = members.filter(m => {
    const mem = GymStore.getCurrentMembershipForUser(m.id);
    if (!mem) return false;
    const days = getDaysRemaining(mem.end_date);
    return days >= 0 && days <= 7;
  });

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">EXECUTIVE OVERVIEW</span>
          <h1 className="admin-page-title">Gym Operations Dashboard</h1>
        </div>
        <div className="admin-live-indicator">
          <span className="live-dot" />
          <span>Live Data Feed</span>
        </div>
      </div>

      {/* Metrics Row: 100% real calculations, 0 if empty! */}
      <div className="admin-metrics-grid">
        <article className="metric-card">
          <div className="metric-icon-wrap">
            <Users size={20} className="text-green" />
          </div>
          <span className="metric-label">Total Registered Members</span>
          <strong className="metric-value">{stats.totalMembers}</strong>
          <small className="metric-sub">Full directory headcount</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon-wrap">
            <Activity size={20} className="text-green" />
          </div>
          <span className="metric-label">Active Memberships</span>
          <strong className="metric-value">{stats.activeMembers}</strong>
          <small className="metric-sub">Valid floor access today</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon-wrap">
            <Clock3 size={20} className="text-orange" />
          </div>
          <span className="metric-label">Expiring Soon (≤ 7 Days)</span>
          <strong className="metric-value text-orange">{stats.expiringSoon}</strong>
          <small className="metric-sub">Actionable renewal targets</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon-wrap">
            <AlertOctagon size={20} className="text-red" />
          </div>
          <span className="metric-label">Expired Memberships</span>
          <strong className="metric-value">{stats.expiredMembers}</strong>
          <small className="metric-sub">Past validity threshold</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon-wrap">
            <ReceiptText size={20} className="text-green" />
          </div>
          <span className="metric-label">Confirmed Paid Revenue</span>
          <strong className="metric-value">{formatCurrency(stats.paidRevenue)}</strong>
          <small className="metric-sub">Strictly confirmed payments</small>
        </article>

        <article className="metric-card cursor-pointer" onClick={() => onNavigateTo('Pending Payments')}>
          <div className="metric-icon-wrap">
            <AlertOctagon size={20} className="text-orange" />
          </div>
          <span className="metric-label">Pending Receivables</span>
          <strong className="metric-value text-orange">{formatCurrency(stats.totalBalanceDue)}</strong>
          <small className="metric-sub">{stats.pendingPaymentsCount} member(s) with balance due</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon-wrap">
            <CalendarCheck size={20} className="text-green" />
          </div>
          <span className="metric-label">Today's Check-Ins</span>
          <strong className="metric-value">{stats.todayAttendanceCount}</strong>
          <small className="metric-sub">Attended floor sessions</small>
        </article>
      </div>

      {/* Grid: Recent Members & Urgent Renewals */}
      <div className="admin-two-col-grid mt-6">
        {/* Recent Members */}
        <article className="admin-panel-card">
          <div className="card-header-bar">
            <div>
              <span className="eyebrow">DIRECTORY SNAPSHOT</span>
              <h3 className="card-title">Recent Members</h3>
            </div>
            <button className="btn-link-sm" onClick={() => onNavigateTo('Members')}>
              View All Members ({stats.totalMembers}) →
            </button>
          </div>

          {stats.recentMembers.length > 0 ? (
            <div className="admin-table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>MEMBER</th>
                    <th>PLAN</th>
                    <th>DAYS REMAINING</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentMembers.map((m) => {
                    const mem = GymStore.getCurrentMembershipForUser(m.id);
                    const days = mem ? getDaysRemaining(mem.end_date) : 0;
                    const status = mem ? getMembershipStatus(mem.end_date) : 'none';

                    return (
                      <tr key={m.id}>
                        <td>
                          <strong>{m.full_name}</strong>
                          <small className="text-muted block">@{m.username}</small>
                        </td>
                        <td>{mem?.plan_name_snapshot || 'None'}</td>
                        <td>
                          {mem ? (
                            days < 0 ? (
                              <span className="text-red font-bold">Expired</span>
                            ) : (
                              <strong>{days} days</strong>
                            )
                          ) : '—'}
                        </td>
                        <td>
                          <span className={`status-pill pill-${status}`}>
                            {status.toUpperCase()}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn-link-sm"
                            onClick={() => onSelectMember(m)}
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-panel-state">
              <p>No members registered yet. Click <strong>Add New Member</strong> to begin.</p>
            </div>
          )}
        </article>

        {/* Urgent Renewals */}
        <article className="admin-panel-card renewal-urgent-card">
          <div className="card-header-bar">
            <div>
              <span className="eyebrow text-orange">RENEWAL QUEUE</span>
              <h3 className="card-title">Needs Attention (≤ 7 Days)</h3>
            </div>
            <button className="btn-link-sm" onClick={() => onNavigateTo('Renewals')}>
              All Renewals →
            </button>
          </div>

          {expiringSoonList.length > 0 ? (
            <div className="urgent-renewals-list">
              {expiringSoonList.slice(0, 4).map((m) => {
                const mem = GymStore.getCurrentMembershipForUser(m.id);
                const days = getDaysRemaining(mem.end_date);

                return (
                  <div key={m.id} className="urgent-renewal-item">
                    <div>
                      <strong>{m.full_name}</strong>
                      <span className="text-xs text-muted block">
                        {mem.plan_name_snapshot} · <span className="text-orange font-bold">{days} days left</span>
                      </span>
                    </div>

                    <div className="urgent-action-btns">
                      <a
                        href={buildRenewalWhatsAppUrl({
                          memberName: m.full_name,
                          memberMobile: m.mobile,
                          planName: mem.plan_name_snapshot,
                          finalAmount: mem.final_amount || mem.amount_snapshot,
                          expiryDate: mem.end_date
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-ghost-icon"
                        title="Send Renewal WhatsApp"
                      >
                        <MessageCircle size={15} />
                      </a>
                      <button
                        className="btn-primary-sm"
                        onClick={() => onRenewMember(m)}
                      >
                        Renew
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty-panel-state">
              <span className="text-green text-lg">✓</span>
              <p className="mt-1">All active memberships have more than 7 days remaining.</p>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
