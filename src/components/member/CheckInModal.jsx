import React, { useState, useEffect } from 'react';
import { X, Flame, AlertTriangle, Loader2, Key, Lock, ShieldAlert } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';

export default function CheckInModal({ currentUsername, userId, onConfirm, onClose }) {
  const [code, setCode] = useState('');
  const [inputUsername, setInputUsername] = useState(currentUsername || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [checkingLockout, setCheckingLockout] = useState(true);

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

  useEffect(() => {
    let isMounted = true;
    if (userId) {
      GymStore.getAttendanceLockoutStatus(userId).then((status) => {
        if (!isMounted) return;
        setCheckingLockout(false);
        if (status?.isLocked) {
          setLocked(true);
          setError('Maximum attempts reached for today. Please contact front desk.');
        }
      }).catch(() => {
        if (isMounted) setCheckingLockout(false);
      });
    } else {
      setCheckingLockout(false);
    }
    return () => {
      isMounted = false;
    };
  }, [userId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || locked) return;

    const cleanCode = code.trim();
    if (!/^\d{5}$/.test(cleanCode)) {
      setError('Please enter the 5-digit attendance code (e.g. 12345).');
      return;
    }

    if (inputUsername.trim().toLowerCase() !== currentUsername.toLowerCase()) {
      setError(`Entered username does not match. Please enter '${currentUsername}'.`);
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await onConfirm(inputUsername.trim(), cleanCode);
      if (res === false) {
        setLoading(false);
      }
    } catch (err) {
      const msg = err.message || 'Check-in verification failed.';
      if (msg.toLowerCase().includes('maximum attempts') || msg.toLowerCase().includes('locked')) {
        setLocked(true);
        setError('Maximum attempts reached for today. Please contact front desk.');
      } else {
        setError(msg);
      }
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '420px', width: '92%' }}>
        <button type="button" className="modal-close-btn" onClick={handleClose} title="Close (Esc)">
          <X size={20} />
        </button>

        <div className="text-center">
          <div className="checkin-flame-circle" style={{ background: locked ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 153, 36, 0.12)' }}>
            {locked ? (
              <Lock className="text-red-500" size={32} style={{ color: '#EF4444' }} />
            ) : (
              <Flame className="text-orange" size={32} />
            )}
          </div>
          <span className="eyebrow">{locked ? 'ACCESS LOCKED' : 'DAILY ATTENDANCE'}</span>
          <h2 className="modal-title">{locked ? 'Check-In Locked' : 'Daily Floor Verification'}</h2>
        </div>

        {locked ? (
          <div style={{
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            borderRadius: '10px',
            padding: '14px',
            color: '#F87171',
            fontSize: '13px',
            lineHeight: 1.5,
            marginTop: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <ShieldAlert size={22} style={{ flexShrink: 0, color: '#EF4444' }} />
            <div>
              <strong>Maximum attempts reached for today.</strong>
              <div style={{ fontSize: '12px', marginTop: '2px', opacity: 0.9 }}>
                Please contact the Fit Plus front desk to record your attendance.
              </div>
            </div>
          </div>
        ) : (
          <div className="checkin-warning-box">
            <Key size={18} className="text-orange flex-shrink-0" style={{ color: '#F59E0B' }} />
            <p>
              Enter today's 5-digit attendance code from the gym floor. You have 3 attempts before today's access locks.
            </p>
          </div>
        )}

        {error && !locked && (
          <div className="form-error-alert mb-3" style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#EF4444', borderRadius: '8px', padding: '10px 12px', fontSize: '12px', fontWeight: 600 }}>
            {error}
          </div>
        )}

        {!locked && (
          <form onSubmit={handleSubmit} className="checkin-form">
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#93C5FD', marginBottom: '6px' }}>
                5-Digit Attendance Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={5}
                placeholder="• • • • •"
                value={code}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 5);
                  setCode(val);
                  if (error) setError('');
                }}
                required
                autoFocus
                disabled={loading || checkingLockout}
                style={{
                  width: '100%',
                  height: '48px',
                  fontSize: '22px',
                  fontWeight: 800,
                  letterSpacing: '8px',
                  textAlign: 'center',
                  background: '#0E1424',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '10px',
                  color: '#ffffff',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '11px', color: '#8CA0BA', marginBottom: '4px' }}>
                Account Username
              </label>
              <input
                type="text"
                placeholder={currentUsername}
                value={inputUsername}
                onChange={(e) => setInputUsername(e.target.value)}
                required
                disabled={loading || checkingLockout}
                style={{
                  width: '100%',
                  height: '38px',
                  fontSize: '13px',
                  background: '#080C16',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  color: '#CBD5E1',
                  padding: '0 10px',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div className="modal-actions-row mt-4" style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn-ghost" onClick={handleClose} style={{ flex: 1 }}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={loading || checkingLockout}
                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <Flame size={16} />
                    <span>Verify & Check In</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {locked && (
          <div style={{ marginTop: '20px' }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={handleClose}
              style={{ width: '100%', height: '42px', borderRadius: '8px', background: 'rgba(255, 255, 255, 0.05)' }}
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
