import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GymStore } from '../../lib/storage.js';
import { GYM_NAME } from '../../config/gym.config.js';
import ScheduleDisplay from '../common/ScheduleDisplay.jsx';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

function getTodayIndex() {
  try {
    const dow = new Date().getDay(); // 0=Sun, 1=Mon ...
    return dow === 0 ? 6 : dow - 1;
  } catch {
    return 0;
  }
}

function formatTime24to12(t) {
  if (!t) return '';
  const [hStr, mStr] = t.split(':');
  const h = parseInt(hStr, 10);
  const m = mStr || '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}

export default function OperatingHours() {
  const todayIdx = getTodayIndex();
  const [selectedDay, setSelectedDay] = useState(todayIdx);
  const [settings, setSettings] = useState(() => GymStore.getSettings());

  useEffect(() => {
    const unsub = GymStore.subscribe(() => setSettings(GymStore.getSettings()));
    return unsub;
  }, []);

  const gymName = settings.gym_name || GYM_NAME || 'FIT PLUS';
  const weekly = settings.weekly_hours || {};
  const dayKey = DAY_KEYS[selectedDay];
  const daySchedule = weekly[dayKey] || {};
  const isClosed = Boolean(daySchedule.closed);

  const morningOpen = formatTime24to12(daySchedule.morning?.open || daySchedule.morning?.start || '06:00');
  const morningClose = formatTime24to12(daySchedule.morning?.close || daySchedule.morning?.end || '10:00');
  const eveningOpen = formatTime24to12(daySchedule.evening?.open || daySchedule.evening?.start || '17:30');
  const eveningClose = formatTime24to12(daySchedule.evening?.close || daySchedule.evening?.end || '22:30');
  const morningEnabled = daySchedule.morning?.enabled !== false;
  const eveningEnabled = daySchedule.evening?.enabled !== false;

  // Calculate week dates (Mon–Sun)
  const now = new Date();
  const dow = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dow === 0 ? 6 : dow - 1));
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.getDate();
  });

  return (
    <section
      id="hours"
      style={{
        backgroundColor: '#040711',
        position: 'relative',
        padding: '5rem 1.25rem 6rem',
        overflow: 'hidden',
      }}
    >
      {/* Ambient Blue Gradient Mesh */}
      <div
        style={{
          position: 'absolute',
          top: '-4rem',
          right: '-4rem',
          width: '320px',
          height: '320px',
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.22) 0%, rgba(37, 99, 235, 0.15) 45%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.04,
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.5) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          pointerEvents: 'none',
        }}
      />

      <div style={{ maxWidth: '520px', margin: '0 auto', position: 'relative', zIndex: 10 }}>
        {/* Top App Bar kicker */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                color: '#3B82F6',
                letterSpacing: '0.04em',
                fontSize: '22px',
                fontWeight: 900,
                textTransform: 'uppercase',
              }}
            >
              {gymName}
            </span>
            <span style={{ color: 'rgba(255, 255, 255, 0.2)', fontSize: '13px' }}>/</span>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#8CA0BA', fontWeight: 600 }}>
              Schedule
            </span>
          </div>

          {/* Live Realtime Pulse Dot — Blue #3B82F6 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              backgroundColor: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              padding: '4px 10px',
              borderRadius: '999px',
              backdropFilter: 'blur(10px)',
            }}
          >
            <span style={{ position: 'relative', display: 'flex', width: '8px', height: '8px' }}>
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  backgroundColor: '#3B82F6',
                  opacity: 0.75,
                  animation: 'ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite',
                }}
              />
              <span
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  borderRadius: '50%',
                  width: '8px',
                  height: '8px',
                  backgroundColor: '#3B82F6',
                  boxShadow: '0 0 10px #3B82F6',
                }}
              />
            </span>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#3B82F6', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Live
            </span>
          </div>
        </div>

        {/* Page Header */}
        <div style={{ marginBottom: '1.75rem' }}>
          <h2
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: 'clamp(2.6rem, 8vw, 3.6rem)',
              fontWeight: 900,
              lineHeight: 0.95,
              color: '#ffffff',
              letterSpacing: '0.02em',
              textTransform: 'uppercase',
              margin: '0 0 0.4rem',
            }}
          >
            OPERATING HOURS
          </h2>
          <p style={{ fontSize: '13px', color: '#8CA0BA', margin: 0 }}>
            State of the art 24/7 VIP access &amp; daily staffed slots
          </p>
        </div>

        {/* Dynamic Schedule Display Widget */}
        <ScheduleDisplay />

        {/* Week Strip */}
        <div style={{ marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
            <span style={{ fontSize: '11px', color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.12em', fontWeight: 600 }}>
              Select Day
            </span>
            <span style={{ fontSize: '11px', color: '#3B82F6', fontWeight: 600, letterSpacing: '0.05em' }}>
              THIS WEEK
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.4rem' }}>
            {DAYS.map((day, idx) => {
              const isToday = idx === todayIdx;
              const isSelected = idx === selectedDay;
              const isSun = idx === 6;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(idx)}
                  style={{
                    flex: 1,
                    backgroundColor: isSelected ? '#3B82F6' : 'rgba(255, 255, 255, 0.04)',
                    border: isSelected
                      ? '1px solid #3B82F6'
                      : isToday
                      ? '1.5px solid rgba(59, 130, 246, 0.6)'
                      : '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: '12px',
                    padding: '0.45rem 0.1rem',
                    cursor: 'pointer',
                    color: isSun && !isSelected ? '#EF4444' : isSelected ? '#ffffff' : '#9CA3AF',
                    minHeight: '56px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '2px',
                    boxShadow: isSelected ? '0 0 16px -2px rgba(59, 130, 246, 0.55)' : 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  {isToday && isSelected && (
                    <span style={{ fontSize: '7px', letterSpacing: '0.08em', color: 'rgba(255,255,255,0.85)', textTransform: 'uppercase', fontWeight: 800 }}>
                      TODAY
                    </span>
                  )}
                  <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.04em' }}>{day}</span>
                  <span style={{ fontSize: '12px', fontWeight: 800, color: isSelected ? '#ffffff' : '#E5E7EB' }}>
                    {weekDates[idx]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Slot Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {isClosed ? (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.04)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderLeft: '4px solid #EF4444',
                borderRadius: '16px',
                padding: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  flexShrink: 0,
                }}
              >
                🚫
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                  <span style={{ color: '#ffffff', fontWeight: 800, fontSize: '14px' }}>{DAYS[selectedDay]}</span>
                  <span
                    style={{
                      backgroundColor: '#EF4444',
                      color: '#ffffff',
                      fontSize: '9px',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      letterSpacing: '0.08em',
                    }}
                  >
                    WEEKLY OFF
                  </span>
                </div>
                <div style={{ color: '#8CA0BA', fontSize: '12px', textDecoration: 'line-through' }}>
                  CLOSED / HOLIDAY
                </div>
              </div>
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#EF4444',
                  fontSize: '12px',
                  fontWeight: 800,
                }}
              >
                ✕
              </div>
            </div>
          ) : (
            <>
              {/* Morning Slot Card */}
              {morningEnabled && (
                <div
                  style={{
                    backgroundColor: '#0E1424',
                    border: '1px solid rgba(59, 130, 246, 0.12)',
                    borderLeft: '4px solid #3B82F6',
                    borderRadius: '16px',
                    padding: '1.15rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px',
                      flexShrink: 0,
                    }}
                  >
                    ☀️
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#8CA0BA', fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        MORNING SLOT
                      </span>
                      <span
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 0.06)',
                          color: '#8CA0BA',
                          fontSize: '9px',
                          padding: '1px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        Staffed
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: "'Barlow Condensed', sans-serif",
                        color: '#ffffff',
                        fontSize: '24px',
                        fontWeight: 900,
                        letterSpacing: '0.02em',
                        lineHeight: 1,
                      }}
                    >
                      {morningOpen} – {morningClose}
                    </div>
                  </div>
                  <div
                    style={{
                      backgroundColor: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#3B82F6' }} />
                    <span style={{ color: '#3B82F6', fontSize: '10px', fontWeight: 800, letterSpacing: '0.06em' }}>OPEN</span>
                  </div>
                </div>
              )}

              {/* Evening Slot Card */}
              {eveningEnabled && (
                <div
                  style={{
                    backgroundColor: '#0E1424',
                    border: '1px solid rgba(59, 130, 246, 0.12)',
                    borderLeft: '4px solid #3B82F6',
                    borderRadius: '16px',
                    padding: '1.15rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(59, 130, 246, 0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px',
                      flexShrink: 0,
                    }}
                  >
                    🌙
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#8CA0BA', fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                        EVENING SLOT
                      </span>
                      <span
                        style={{
                          backgroundColor: 'rgba(59, 130, 246, 0.15)',
                          color: '#3B82F6',
                          fontSize: '9px',
                          padding: '1px 6px',
                          borderRadius: '4px',
                        }}
                      >
                        Peak Hours
                      </span>
                    </div>
                    <div
                      style={{
                        fontFamily: "'Barlow Condensed', sans-serif",
                        color: '#ffffff',
                        fontSize: '24px',
                        fontWeight: 900,
                        letterSpacing: '0.02em',
                        lineHeight: 1,
                      }}
                    >
                      {eveningOpen} – {eveningClose}
                    </div>
                  </div>
                  <div
                    style={{
                      backgroundColor: 'rgba(59, 130, 246, 0.12)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#3B82F6' }} />
                    <span style={{ color: '#3B82F6', fontSize: '10px', fontWeight: 800, letterSpacing: '0.06em' }}>OPEN</span>
                  </div>
                </div>
              )}

              {/* Sunday / Holiday Strip — only when Sunday is selected */}
              {selectedDay === 6 && (
              <div
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.03)',
                  border: '1px solid rgba(239, 68, 68, 0.12)',
                  borderLeft: '4px solid rgba(239, 68, 68, 0.35)',
                  borderRadius: '16px',
                  padding: '1rem 1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                }}
              >
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '15px',
                    flexShrink: 0,
                  }}
                >
                  🚫
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.15rem' }}>
                    <span style={{ color: '#EF4444', fontWeight: 800, fontSize: '12px' }}>SUNDAY</span>
                    <span
                      style={{
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                        color: '#EF4444',
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '1px 5px',
                        borderRadius: '4px',
                        letterSpacing: '0.08em',
                      }}
                    >
                      WEEKLY OFF
                    </span>
                  </div>
                  <div style={{ color: '#8CA0BA', fontSize: '11.5px', textDecoration: 'line-through' }}>
                    CLOSED / HOLIDAY
                  </div>
                </div>
                <div
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#EF4444',
                    fontSize: '10px',
                    fontWeight: 800,
                  }}
                >
                  ✕
                </div>
              </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
