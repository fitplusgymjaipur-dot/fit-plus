import React, { useState } from 'react';
import { GymStore } from '../../lib/storage.js';
import { toISODateString, formatDate } from '../../lib/dates.js';
import { isGymDayClosed } from '../../lib/streak.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';

export default function AdminAttendance() {
  const [activeFilter, setActiveFilter] = useState('Today'); // 'Today', 'This Week', 'This Month'
  const allAttendance = GymStore.getAllAttendanceWithDetails();
  const settings = GymStore.getSettings();
  const today = new Date();
  const todayStr = toISODateString(today);
  const isClosedToday = isGymDayClosed(today, settings);

  // Compute start of week (last 7 days) and start of month
  const sevenDaysAgo = new Date(today.getTime() - 7 * 86400000);
  const thirtyDaysAgo = new Date(today.getTime() - 30 * 86400000);

  const filtered = allAttendance.filter((att) => {
    const attDate = new Date(att.check_in_time || att.check_in_date);
    if (activeFilter === 'Today') {
      return att.check_in_date === todayStr;
    }
    if (activeFilter === 'This Week') {
      return attDate >= sevenDaysAgo;
    }
    if (activeFilter === 'This Month') {
      return attDate >= thirtyDaysAgo;
    }
    return true;
  });

  const formatDateTime = (dateStr, timeStr) => {
    try {
      const d = timeStr ? new Date(timeStr) : new Date(dateStr);
      const datePart = formatDate(dateStr || d);
      const timePart = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return `${datePart}, ${timePart}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Attendance" count={filtered.length} />

      {isClosedToday && (
        <div style={{
          margin: '0 16px 14px',
          padding: '12px 16px',
          borderRadius: 12,
          backgroundColor: 'rgba(245, 158, 11, 0.12)',
          border: '1px solid rgba(245, 158, 11, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: '#F59E0B',
          fontSize: 13,
          fontWeight: 600,
        }}>
          <span>💪</span>
          <span>Gym is closed today — enjoy your rest day! Attendance cannot be logged on closed days.</span>
        </div>
      )}

      {/* Filter Pills */}
      <div style={{ display: 'flex', gap: 8, padding: '0 16px 14px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {['Today', 'This Week', 'This Month'].map((f) => {
          const isActive = activeFilter === f;
          return (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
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
              {f}
            </button>
          );
        })}
      </div>

      {/* Cards List (Zero tables) */}
      <div style={{ padding: '0 16px' }}>
        {filtered.length > 0 ? (
          filtered.map((entry) => {
            const initials = (entry.member_name || 'Member')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            const streak = entry.streak ?? entry.day_streak ?? (GymStore.getMemberStreak ? GymStore.getMemberStreak(entry.user_id) : 1);

            return (
              <div key={entry.id} className="section-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      flexShrink: 0,
                      background: 'rgba(59,130,246,0.15)',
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
                      {entry.member_name}
                    </div>
                    <div style={{ fontSize: 11, color: '#5B6E8A', marginTop: 2 }}>
                      Check-in: {formatDateTime(entry.check_in_date, entry.check_in_time)}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: '#F59E0B',
                        marginTop: 4,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        fontWeight: 600,
                      }}
                    >
                      🔥 Day Streak: {streak}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="🏃"
            title="No Check-Ins"
            subtitle={`No attendance records found for ${activeFilter.toLowerCase()}.`}
          />
        )}
      </div>
    </div>
  );
}
