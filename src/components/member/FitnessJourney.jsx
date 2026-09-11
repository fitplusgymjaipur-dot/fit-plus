import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, Check, Sparkles, Clock, Target } from 'lucide-react';
import { generate18MonthJourney } from '../../lib/journey.js';

export default function FitnessJourney({ startDate, attendanceRecords = [], isExpired = false, username = '', onRenew = null }) {
  const journey = generate18MonthJourney(startDate, attendanceRecords);

  useEffect(() => {
    if (journey.isChampion) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#3B82F6', '#ffffff', '#60A5FA']
        });
      } catch (e) {
        console.log('Confetti trigger', e);
      }
    }
  }, [journey.isChampion]);

  return (
    <article className="member-card fitness-journey-card">
      {/* Expired Membership Pause Prompt */}
      {isExpired && (
        <div style={{
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          border: '1px solid rgba(239, 68, 68, 0.35)',
          borderRadius: '12px',
          padding: '12px 14px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
        }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              JOURNEY ON PAUSE
            </div>
            <div style={{ fontSize: '12px', color: '#F0F6FC', marginTop: '2px', lineHeight: 1.4 }}>
              Hey <strong style={{ color: '#60A5FA' }}>@{username || 'athlete'}</strong>, renew your membership to continue your champion progress journey.
            </div>
          </div>
          {onRenew && (
            <button
              type="button"
              onClick={onRenew}
              style={{
                flexShrink: 0,
                padding: '7px 14px',
                borderRadius: '8px',
                backgroundColor: '#3B82F6',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Renew
            </button>
          )}
        </div>
      )}

      <div className="journey-head-row">
        <div>
          <span className="eyebrow">FITNESS JOURNEY</span>
          <h2 className="journey-title">
            18 months of <i className="text-green">becoming.</i>
          </h2>
          <p className="journey-subtitle">
            Started on <strong>{journey.startDateFormatted}</strong> · Verified check-in momentum is preserved across renewals and rest days.
          </p>
        </div>

        {journey.isChampion ? (
          <div className="champion-badge-ribbon">
            <Sparkles size={16} className="text-orange" />
            <span>FIT PLUS CHAMPION</span>
          </div>
        ) : (
          <div className="champion-countdown-ribbon">
            <Clock size={15} className="text-orange" />
            <span><strong>{journey.daysToChampion} DAYS LEFT TO BECOME CHAMPION</strong></span>
          </div>
        )}
      </div>

      {/* 3-Box Structured Stat Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '8px',
        marginBottom: '12px',
      }}>
        <div style={{
          backgroundColor: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(59, 130, 246, 0.18)',
          borderRadius: '12px',
          padding: '10px 8px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff', fontFamily: 'monospace', lineHeight: 1.1 }}>
            {journey.daysCompleted}
          </div>
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: '3px' }}>
            Day Completed
          </div>
        </div>

        <div style={{
          backgroundColor: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(245, 158, 11, 0.25)',
          borderRadius: '12px',
          padding: '10px 8px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#F59E0B', fontFamily: 'monospace', lineHeight: 1.1 }}>
            {journey.daysToChampion}
          </div>
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: '3px' }}>
            Days Left
          </div>
        </div>

        <div style={{
          backgroundColor: 'rgba(255, 255, 255, 0.03)',
          border: '1px solid rgba(16, 185, 129, 0.25)',
          borderRadius: '12px',
          padding: '10px 8px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '18px', fontWeight: 800, color: '#10B981', fontFamily: 'monospace', lineHeight: 1.1 }}>
            {journey.overallProgressPercentFormatted || `${journey.overallProgressPercent}%`}
          </div>
          <div style={{ fontSize: '10px', fontWeight: 700, color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: '3px' }}>
            Complete
          </div>
        </div>
      </div>

      {/* Continuous Overall Progress Bar */}
      <div className="journey-continuous-progress">
        <div className="journey-track-outer">
          <div
            className="journey-track-fill"
            style={{ width: `${journey.overallProgressPercent}%` }}
          />
        </div>
      </div>

      {/* Exact Date Milestone Target Markers */}
      <div className="milestones-date-row">
        {journey.milestonesList.map((m) => (
          <div
            key={m.id}
            className={`milestone-target-card ${m.isUnlocked ? 'target-unlocked' : 'target-locked'}`}
          >
            <div className="flex items-center justify-between">
              <span className="milestone-target-name">{m.name}</span>
              {m.isUnlocked ? (
                <span className="milestone-achieved-pill">
                  <Check size={10} /> EARNED
                </span>
              ) : (
                <span className="milestone-remaining-pill">
                  {m.daysRemaining}d left
                </span>
              )}
            </div>
            <strong className="milestone-target-date">{m.targetDateFormatted}</strong>
            <span className="text-xs text-muted block mt-0.5">{m.reqMonths} Months</span>
          </div>
        ))}
      </div>

      {/* 18-Month Timeline Track */}
      <div className="journey-timeline-scroll mt-3">
        <div className="journey-months-track">
          {journey.months.map((m) => {
            const isCompleted = m.status === 'completed';
            const isCurrent = m.status === 'current';
            const isUpcoming = m.status === 'upcoming';

            return (
              <div
                key={m.index}
                className={`journey-month-pill status-${m.status} ${m.milestone ? 'has-milestone' : ''}`}
                title={m.milestone ? `${m.fullLabel} (${m.milestone} on ${m.milestoneDateFormatted})` : `${m.fullLabel} (ends ${m.targetDateFormatted})`}
              >
                {/* Visual fill indicator */}
                <div
                  className="journey-month-fill-indicator"
                  style={{ height: `${m.fillPercent}%` }}
                />

                <span className="month-code">{m.monthName}</span>
                <span className="month-year">'{String(m.year).slice(-2)}</span>

                {isCurrent && (
                  <span className="current-now-tag">NOW</span>
                )}
                {isCompleted && (
                  <span className="completed-check-tag">
                    <Check size={10} />
                  </span>
                )}

                {m.milestone && (
                  <div className={`milestone-dot dot-${m.milestone.toLowerCase()}`}>
                    <small>{m.milestone}</small>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
