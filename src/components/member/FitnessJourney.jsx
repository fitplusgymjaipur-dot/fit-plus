import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, Check, Sparkles, Clock, Target } from 'lucide-react';
import { generate18MonthJourney } from '../../lib/journey.js';

export default function FitnessJourney({ startDate, attendanceRecords = [] }) {
  const journey = generate18MonthJourney(startDate, attendanceRecords);

  useEffect(() => {
    if (journey.isChampion) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#3B7BFF', '#ffffff', '#60A5FA']
        });
      } catch (e) {
        console.log('Confetti trigger', e);
      }
    }
  }, [journey.isChampion]);

  return (
    <article className="member-card fitness-journey-card">
      <div className="journey-head-row">
        <div>
          <span className="eyebrow">FITNESS JOURNEY</span>
          <h2 className="journey-title">
            18 months of <i className="text-green">becoming.</i>
          </h2>
          <p className="journey-subtitle">
            Started on <strong>{journey.startDateFormatted}</strong> · Cumulative momentum is preserved across renewals and daily rest days.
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

      {/* Continuous Overall Progress Bar */}
      <div className="journey-continuous-progress">
        <div className="flex justify-between items-center text-xs mb-1.5 font-mono">
          <span className="text-white font-bold tracking-wider">
            DAY {journey.daysCompleted} COMPLETED
          </span>
          <span className="text-orange font-bold font-mono tracking-wider">
            {journey.daysToChampion} DAYS LEFT TO CHAMPION
          </span>
          <strong className="text-green font-mono font-bold">{journey.overallProgressPercent}% COMPLETE</strong>
        </div>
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
