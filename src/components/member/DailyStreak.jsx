import React, { useState } from 'react';
import { Flame, Check, ShieldCheck, Calendar, Zap } from 'lucide-react';
import { isSunday, formatDate } from '../../lib/dates.js';
import CheckInModal from './CheckInModal.jsx';

export default function DailyStreak({ streakData, profile, onCheckInSuccess }) {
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
        {checkedInToday
          ? 'Great work today — session logged. See you tomorrow!'
          : todayIsSunday
          ? 'Sunday is a rest day. Recovery is part of training.'
          : currentStreak === 0
          ? 'Check in to start Day 1 of your athletic journey.'
          : 'Show up today. Your future self is counting on it.'}
      </p>

      <div className="streak-action-wrap">
        <button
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
