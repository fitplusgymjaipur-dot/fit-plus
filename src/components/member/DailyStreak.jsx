import React, { useState } from 'react';
import { Flame, Check, ShieldCheck, Calendar, Zap } from 'lucide-react';
import { isSunday, formatDate } from '../../lib/dates.js';
import CheckInModal from './CheckInModal.jsx';

export default function DailyStreak({ streakData, profile, onCheckInSuccess, isExpired = false }) {
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const todayIsSunday = isSunday(new Date());

  const {
    currentStreak = 0,
    longestStreak = 0,
    checkedInToday = false,
    lastCheckInDate = null,
    dayNumber = 1,
    nextRequiredDay = 1
  } = streakData || {};

  const handleConfirmCheckIn = async (username) => {
    if (isExpired) {
      alert('Membership has expired. Renewal required to check in.');
      return;
    }
    const res = await onCheckInSuccess(username);
    if (res !== false) {
      setShowCheckInModal(false);
    }
  };

  return (
    <article className="member-card daily-streak-card">
      <div className="streak-top-row">
        <span className="eyebrow">DAILY ATTENDANCE</span>
        <div className="streak-flame-badge">
          <Flame className="text-orange" size={22} />
        </div>
      </div>

      <div className="streak-hero-number">
        {checkedInToday ? (
          <>
            <strong>🔥 DAY {dayNumber || Math.max(1, currentStreak)}</strong>
            <span className="streak-label">
              {currentStreak > 1 ? `${currentStreak} DAYS STREAK COMPLETED` : 'DAY 1 COMPLETED'}
            </span>
          </>
        ) : (
          <>
            <strong>🔥 {currentStreak > 0 ? `${currentStreak} DAYS` : 'DAY 0'}</strong>
            <span className="streak-label">
              {currentStreak === 0 ? 'READY FOR DAY 1' : `NEXT: DAY ${nextRequiredDay}`}
            </span>
          </>
        )}
      </div>

      <p className="streak-status-text">
        {isExpired
          ? 'Membership expired. Your historic journey and badges remain safely preserved.'
          : checkedInToday
          ? 'Great work today — session logged. See you tomorrow!'
          : todayIsSunday
          ? 'Sunday is a rest day. Recovery is part of training.'
          : currentStreak === 0
          ? 'Check in to start Day 1 of your athletic journey.'
          : 'Show up today. Your future self is counting on it.'}
      </p>

      {/* Check-In Honesty Notice */}
      <div className="checkin-honesty-notice">
        <ShieldCheck size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#60A5FA' }} />
        <p className="checkin-honesty-text">
          <span className="checkin-honesty-highlight">Be honest</span> — check in only if you are actually at the gym. Your check-in directly affects your fitness journey and progress.
        </p>
      </div>

      <div className="streak-action-wrap">
        {isExpired ? (
          <button
            type="button"
            className="btn-checkin btn-checkin-expired"
            disabled={true}
            title="Membership has expired. Renewal required to check in."
          >
            Membership Expired — Renewal Required
          </button>
        ) : (
          <button
            type="button"
            className={`btn-checkin ${checkedInToday ? 'btn-checkin-completed' : 'btn-primary'}`}
            onClick={() => setShowCheckInModal(true)}
            disabled={checkedInToday}
          >
            {checkedInToday ? (
              <>
                <Check size={18} /> Checked In Today
              </>
            ) : (
              <>
                <Flame size={18} /> Check In Today
              </>
            )}
          </button>
        )}
      </div>

      <div className="streak-footer-details">
        <div className="streak-safe-notice">
          <ShieldCheck size={14} className="text-green" />
          <span>Sunday is a rest day. Your streak is safe.</span>
        </div>

        <div className="streak-meta-row">
          <span>Longest: <strong>{longestStreak} days</strong></span>
          {lastCheckInDate && (
            <span>Last visit: <strong>{formatDate(lastCheckInDate)}</strong></span>
          )}
        </div>
      </div>

      {showCheckInModal && (
        <CheckInModal
          currentUsername={profile.username}
          onConfirm={handleConfirmCheckIn}
          onClose={() => setShowCheckInModal(false)}
        />
      )}
    </article>
  );
}
