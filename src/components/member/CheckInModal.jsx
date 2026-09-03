import React, { useState } from 'react';
import { X, Flame, AlertTriangle } from 'lucide-react';

export default function CheckInModal({ currentUsername, onConfirm, onClose }) {
  const [inputUsername, setInputUsername] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputUsername.trim().toLowerCase() !== currentUsername.toLowerCase()) {
      setError('Entered username does not match your active account.');
      return;
    }
    onConfirm(inputUsername.trim());
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="text-center">
          <div className="checkin-flame-circle">
            <Flame className="text-orange" size={32} />
          </div>
          <span className="eyebrow">DAILY ATTENDANCE</span>
          <h2 className="modal-title">Confirm Check-In</h2>
        </div>

        <div className="checkin-warning-box">
          <AlertTriangle size={18} className="text-orange flex-shrink-0" />
          <p>
            Please make sure your information is correct. Incorrect information may affect your streak.
          </p>
        </div>

        {error && <div className="form-error-alert">{error}</div>}

        <form onSubmit={handleSubmit} className="checkin-form">
          <div className="form-group">
            <label>Confirm Your Username</label>
            <input
              type="text"
              placeholder={`Re-enter '${currentUsername}'`}
              value={inputUsername}
              onChange={(e) => setInputUsername(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="modal-actions-row">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Confirm Check-In
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
