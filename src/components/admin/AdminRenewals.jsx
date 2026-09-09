import React, { useState } from 'react';
import { GymStore } from '../../lib/storage.js';
import { getDaysRemaining } from '../../lib/dates.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';

export default function AdminRenewals({ onRenewMember }) {
  const members = GymStore.getMembers();

  // Process all members and filter only those within 15 days of expiry OR already expired
  const renewalsList = members
    .map((member) => {
      const mem = GymStore.getCurrentMembershipForUser(member.id);
      const daysLeft = mem ? getDaysRemaining(mem.end_date) : -999;
      const isExpired = !mem || daysLeft < 0;
      return {
        member,
        membership: mem,
        name: member.full_name,
        username: member.username,
        mobile: member.mobile,
        plan: mem?.plan_name_snapshot || 'Standard Plan',
        endDate: mem?.end_date,
        daysLeft,
        isExpired,
      };
    })
    .filter((item) => item.daysLeft <= 15) // Only within 15 days OR expired
    .sort((a, b) => {
      // Expired first (most recently expired to oldest, or negative daysLeft ascending)
      if (a.isExpired && !b.isExpired) return -1;
      if (!a.isExpired && b.isExpired) return 1;
      return a.daysLeft - b.daysLeft; // 0, 1, 2, ...
    });

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Renewals" count={renewalsList.length} />

      <div style={{ padding: '0 16px' }}>
        {renewalsList.length > 0 ? (
          renewalsList.map((m) => {
            const isExpired = m.isExpired;
            const daysLeft = m.daysLeft;
            const cleanMobile = (m.mobile || '').replace(/\D/g, '');
            const initials = (m.name || 'Member')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            const waMessage = encodeURIComponent(
              `Hi ${m.name}, your FIT PLUS membership has ${
                isExpired ? 'expired' : `only ${daysLeft} day(s) remaining`
              }. Please renew to continue your fitness journey. Reply to this message or visit us at Sector 14, Jaipur.`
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
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      flexShrink: 0,
                      background: isExpired ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                      fontWeight: 700,
                      color: isExpired ? '#EF4444' : '#F59E0B',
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
                      {m.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#5B6E8A', marginTop: 2 }}>
                      {m.plan} · {isExpired ? (daysLeft === -999 ? 'Expired' : `Expired ${Math.abs(daysLeft)}d ago`) : `${daysLeft}d remaining`}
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
                  <a
                    href={`https://wa.me/91${cleanMobile}?text=${waMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn btn-whatsapp"
                    style={{ width: '100%', height: 44 }}
                  >
                    📲 Send Renewal WhatsApp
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
