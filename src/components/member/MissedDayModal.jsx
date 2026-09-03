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
          <h2 className="modal-title">You missed Day {missedDayNumber || 1}.</h2>
        </div>

        <p className="missed-day-message">
          Don’t let one missed day become a pattern.<br />
          Reset your rhythm, lock in your discipline, and <strong>come back stronger today.</strong>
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
