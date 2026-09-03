import React, { useState } from 'react';
import { Flame, Check, ShieldCheck, Calendar } from 'lucide-react';
import { isSunday, formatDate } from '../../lib/dates';
import CheckInModal from './CheckInModal';

export default function DailyStreak({ streakData, profile, onCheckInSuccess }) {
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const todayIsSunday = isSunday(new Date());

  const {
    currentStreak = 0,
    longestStreak = 0,
    checkedInToday = false,
    lastCheckInDate = null
  } = streakData || {};

  const handleConfirmCheckIn = (username) => {
    onCheckInSuccess(username);
    setShowCheckInModal(false);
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
        <strong>🔥 {currentStreak}</strong>
        <span className="streak-label">DAY STREAK</span>
      </div>

      <p className="streak-status-text">
        {checkedInToday
          ? 'Great work today — session logged. See you tomorrow!'
          : todayIsSunday
          ? 'Sunday is a rest day. Recovery is part of training.'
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
