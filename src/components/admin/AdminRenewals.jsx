import React, { useState, useEffect } from 'react';
import { GymStore } from '../../lib/storage.js';
import { formatDate } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { cleanPhoneForWhatsApp } from '../../lib/phone.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';
import Avatar from '../common/Avatar.jsx';

export default function AdminRenewals({ onRenewMember }) {
  const [, setTick] = useState(0);
  useEffect(() => GymStore.subscribe(() => setTick((t) => t + 1)), []);

  const members = GymStore.getMembers();

  // Members expiring within 15 days OR already expired (paused members excluded)
  const renewalsList = members
    .map((member) => {
      const { mem, days, status } = GymStore.getMemberStatus(member.id);
      const quote = GymStore.getRenewalQuote(mem);
      return {
        member,
        membership: mem,
        name: member.full_name,
        username: member.username,
        mobile: member.mobile,
        plan: quote.planName,
        amount: quote.amount,
        endDate: mem?.end_date,
        daysLeft: days,
        rawDaysAgo: mem?.end_date ? Math.max(0, Math.round((Date.now() - new Date(String(mem.end_date).slice(0, 10) + 'T00:00:00').getTime()) / 86400000)) : 0,
        isExpired: status === 'expired',
        status,
        reminder: GymStore.getReminderInfo(member),
      };
    })
    .filter((item) => item.membership && item.status !== 'paused' && (item.isExpired || item.daysLeft <= 15))
    .sort((a, b) => {
      if (a.isExpired && !b.isExpired) return -1;
      if (!a.isExpired && b.isExpired) return 1;
      if (a.isExpired && b.isExpired) return a.rawDaysAgo - b.rawDaysAgo; // most recently expired first
      return a.daysLeft - b.daysLeft;
    });

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Renewals" count={renewalsList.length} />

      <div className="admin-cards-grid" style={{ padding: '0 16px' }}>
        {renewalsList.length > 0 ? (
          renewalsList.map((m) => {
            const isExpired = m.isExpired;
            const daysLeft = m.daysLeft;

            const gymAddress = GymStore.getSettings()?.address || '';
            const waMessage = encodeURIComponent(
              `Hi ${m.name}, your FIT PLUS membership ${
                isExpired ? `expired on ${formatDate(m.endDate)}` : `has only ${daysLeft} day(s) remaining (expires ${formatDate(m.endDate)})`
              }.\n\nRenewal Plan: ${m.plan}\nRenewal Amount: ${formatCurrency(m.amount)}\n\nPlease renew to continue your fitness journey.${gymAddress ? ` Visit us at ${gymAddress}.` : ''}`
            );

            return (
              <div
                key={m.member.id}
                className="section-card"
                style={{
                  borderColor: isExpired ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.3)',
                }}
              >
                {/* Header: avatar + name + expiry subtitle + badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <Avatar
                    src={m.member.photo_url || m.member.avatar_url}
                    name={m.name}
                    size="sm"
                  />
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
                      {m.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#5B6E8A', marginTop: 2 }}>
                      {m.plan} · {formatCurrency(m.amount)} · {isExpired ? (m.rawDaysAgo > 0 ? `Expired ${m.rawDaysAgo}d ago` : 'Expired today') : `${daysLeft}d remaining`}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: isExpired ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                      color: isExpired ? '#EF4444' : '#F59E0B',
                      letterSpacing: 0.5,
                    }}
                  >
                    {isExpired ? 'EXPIRED' : `T-${daysLeft}`}
                  </span>
                </div>

                {/* Vertical Stacked Full-Width Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {m.reminder.messaged && (
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#34D399', textAlign: 'center' }}>
                      ✓ Already messaged on {formatDate(m.reminder.at)}
                    </div>
                  )}
                  <a
                    href={`https://wa.me/${cleanPhoneForWhatsApp(m.mobile)}?text=${waMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn btn-whatsapp"
                    style={{ width: '100%', height: 44 }}
                    onClick={() => GymStore.markMemberMessaged(m.member.id, isExpired ? 'expired' : 'renewal')}
                  >
                    {m.reminder.messaged ? '📲 Message Again' : '📲 Send Renewal WhatsApp'}
                  </a>
                  <button
                    className="action-btn btn-ghost"
                    style={{ width: '100%', height: 40 }}
                    onClick={() => onRenewMember && onRenewMember(m.member)}
                  >
                    ✓ Mark as Renewed
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="🎉"
            title="All Clear"
            subtitle="No renewals due in the next 15 days"
          />
        )}
      </div>
    </div>
  );
}
