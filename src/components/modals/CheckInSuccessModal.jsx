import React, { useEffect, useState } from 'react';
import { X, Flame, Sparkles, Award } from 'lucide-react';
import confetti from 'canvas-confetti';
import { generate18MonthJourney } from '../../lib/journey.js';

export default function CheckInSuccessModal({ member, streakCount, startDate, attendanceRecords = [], onClose }) {
  const [fading, setFading] = useState(false);
  const journey = generate18MonthJourney(startDate || member.created_at, attendanceRecords);

  useEffect(() => {
    // 1. Subtle celebration particles
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.55 },
        colors: ['#a6ff43', '#ffffff', '#ff9924'],
        disableForReducedMotion: true
      });
    } catch (err) {
      console.log('Confetti trigger', err);
    }

    // 2. Auto-fade out at 4.5s, unmount/close at 5.0s
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 4500);

    const closeTimer = setTimeout(() => {
      onClose();
    }, 5000);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(closeTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      className={`modal-overlay checkin-celebrate-overlay ${fading ? 'celebrate-fading' : ''}`}
      onClick={onClose}
    >
      <div className="celebrate-modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="celebrate-close-btn" onClick={onClose} title="Dismiss">
          <X size={18} />
        </button>

        {/* Ambient Glow */}
        <div className="celebrate-glow-disc" />

        <div className="celebrate-content-wrap">
          {/* Member Identity */}
          <div className="celebrate-identity animate-rise-1">
            <span className="celebrate-eyebrow">ATTENDANCE LOGGED</span>
            <h3 className="celebrate-member-name">{member.full_name?.toUpperCase()}</h3>
            <span className="celebrate-username">@{member.username}</span>
          </div>

          {/* Core Central Message */}
          <div className="celebrate-headline-wrap animate-rise-2">
            <h1 className="celebrate-headline">
              YOU COMPLETED<br />
              <span className="text-green">ANOTHER DAY.</span>
            </h1>
          </div>

          {/* Animated Streak Metric */}
          <div className="celebrate-streak-strip animate-rise-3">
            <Flame className="text-orange streak-flame-pulse" size={32} />
            <strong className="celebrate-streak-count">🔥 DAY {streakCount} STREAK</strong>
          </div>

          {/* Progress Indicator */}
          <div className="celebrate-progress-box animate-rise-4">
            <div className="celebrate-progress-bar-bg">
              <div
                className="celebrate-progress-bar-fill"
                style={{ width: `${journey.overallProgressPercent}%` }}
              />
            </div>

            <div className="celebrate-champion-countdown">
              <Sparkles size={16} className="text-orange flex-shrink-0" />
              <span>
                {journey.isChampion ? (
                  <strong>You are an official Fit Plus Champion!</strong>
                ) : (
                  <>
                    Only <strong>{journey.daysToChampion} days</strong> left to become a{' '}
                    <strong className="text-green">Fit Plus Champion</strong>.
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
