import React from 'react';
import { X, Flame, ArrowRight } from 'lucide-react';

export default function MissedDayModal({ missedDayNumber, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card missed-day-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="text-center">
          <div className="missed-day-icon-circle">
            <Flame className="text-orange" size={32} />
          </div>
          <span className="eyebrow text-orange">STREAK RESET NOTICE</span>
          <h2 className="modal-title">
            {Number(missedDayNumber) === 1 ? 'You missed 1 day.' : `You missed ${missedDayNumber || 1} days.`}
          </h2>
        </div>

        <p className="missed-day-message">
          {Number(missedDayNumber) === 1
            ? 'Don’t let one missed day become a pattern. Reset your rhythm, lock in your discipline, and come back stronger today.'
            : `You missed ${missedDayNumber} days in a row. Time to get back on track, reset your discipline, and restart your streak today!`}
        </p>

        <div className="modal-actions-single">
          <button className="btn-primary w-full" onClick={onClose}>
            I’m Ready Today <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
