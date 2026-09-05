import React, { useState, useEffect } from 'react';
import { X, Flame, AlertTriangle, Loader2 } from 'lucide-react';

export default function CheckInModal({ currentUsername, onConfirm, onClose }) {
  const [inputUsername, setInputUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    setLoading(false);
    setError('');
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // Prevent duplicate clicks

    if (inputUsername.trim().toLowerCase() !== currentUsername.toLowerCase()) {
      setError(`Entered username does not match. Please enter '${currentUsername}'.`);
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await onConfirm(inputUsername.trim());
      if (res === false) {
        setLoading(false);
      }
      // onClose is handled after success animation triggers
    } catch (err) {
      setError(err.message || 'Check-in verification failed.');
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close-btn" onClick={handleClose} title="Close (Esc)">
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
            Confirm your username to record today's session. Attendance builds your continuous streak towards Fit Plus Champion.
          </p>
        </div>

        {error && <div className="form-error-alert mb-3">{error}</div>}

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
              disabled={loading}
            />
          </div>

          <div className="modal-actions-row mt-4">
            <button type="button" className="btn-ghost" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin mr-2" />
                  <span>Verifying & Checking In...</span>
                </>
              ) : (
                <>
                  <Flame size={16} />
                  <span>Confirm Check-In</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
