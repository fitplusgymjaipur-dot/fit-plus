import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { GymStore, formatTime24to12 } from '../../lib/storage.js';

export default function ScheduleDisplay() {
  const [schedule, setSchedule] = useState({
    isOpen: true,
    morning: '',
    evening: '',
    statusText: 'Loading...'
  });

  useEffect(() => {
    // Determine today's schedule
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = days[new Date().getDay()];
    
    const settings = GymStore.getSettings();
    const hours = settings.weekly_hours?.[today];
    
    if (!hours || hours.closed) {
      setSchedule({
        isOpen: false,
        statusText: `CLOSED TODAY (${today.toUpperCase()})`
      });
    } else {
      const mStart = hours.morning?.open || hours.morning?.start || '05:00';
      const mEnd = hours.morning?.close || hours.morning?.end || '10:00';
      const eStart = hours.evening?.open || hours.evening?.start || '16:30';
      const eEnd = hours.evening?.close || hours.evening?.end || '22:30';
      
      setSchedule({
        isOpen: true,
        statusText: `OPEN TODAY (${today.toUpperCase()})`,
        morning: `${formatTime24to12(mStart)} – ${formatTime24to12(mEnd)}`,
        evening: `${formatTime24to12(eStart)} – ${formatTime24to12(eEnd)}`
      });
    }
  }, []);

  return (
    <div style={{
      background: 'rgba(59, 123, 255, 0.05)',
      border: '1px solid rgba(59, 123, 255, 0.1)',
      borderRadius: '12px',
      padding: '1rem',
      marginBottom: '1.5rem',
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#3B82F6', fontWeight: 'bold' }}>
        <Clock size={18} />
        <span>{schedule.statusText}</span>
      </div>
      
      {schedule.isOpen ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#888', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Morning Session</div>
            <div style={{ fontSize: '0.9rem', color: '#fff', fontWeight: '600' }}>{schedule.morning}</div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#888', marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Evening Session</div>
            <div style={{ fontSize: '0.9rem', color: '#fff', fontWeight: '600' }}>{schedule.evening}</div>
          </div>
        </div>
      ) : (
        <div style={{ fontSize: '0.9rem', color: '#EF4444' }}>
          The gym is closed today. Take a rest day!
        </div>
      )}
    </div>
  );
}
