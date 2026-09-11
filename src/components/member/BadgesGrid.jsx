import React from 'react';
import { Award, Lock, Sparkles } from 'lucide-react';
import { generate18MonthJourney } from '../../lib/journey';

const BADGE_DEFINITIONS = [
  { id: 'bronze', name: 'Bronze', reqMonths: 3, icon: '🥉', desc: '3 Months Committed' },
  { id: 'silver', name: 'Silver', reqMonths: 6, icon: '🥈', desc: '6 Months Unbroken' },
  { id: 'gold', name: 'Gold', reqMonths: 12, icon: '🥇', desc: '1 Year Veteran' },
  { id: 'champion', name: 'Champion', reqMonths: 18, icon: '👑', desc: '18 Months Elite' }
];

export default function BadgesGrid({ startDate, attendanceRecords = [] }) {
  const journey = generate18MonthJourney(startDate, attendanceRecords);

  return (
    <article className="member-card badges-card">
      <div className="card-top-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
        <span className="eyebrow" style={{ margin: 0 }}>MILESTONE BADGES</span>
        <span className="text-muted text-xs font-mono" style={{ whiteSpace: 'nowrap', fontWeight: 600, color: '#8CA0BA' }}>
          {journey.monthsCompleted ?? 0} of 18 months reached
        </span>
      </div>
      <h3 className="section-subheading">Your Progression Badges</h3>

      <div className="badges-grid">
        {BADGE_DEFINITIONS.map((badge) => {
          const isUnlocked = journey.badges[badge.id];
          const milestone = journey.milestonesList.find(m => m.id === badge.id);
          const daysLeft = milestone ? milestone.daysRemaining : Math.max(0, (badge.reqMonths * 30) - journey.daysCompleted);

          return (
            <div
              key={badge.id}
              className={`badge-item ${isUnlocked ? 'badge-unlocked' : 'badge-locked'}`}
            >
              <div className="badge-icon-wrapper">
                <span className="badge-emoji">{badge.icon}</span>
                {!isUnlocked && (
                  <div className="badge-lock-overlay">
                    <Lock size={12} />
                  </div>
                )}
              </div>
              <strong className="badge-name">{badge.name}</strong>
              <small className="badge-desc">{badge.desc}</small>
              <div className={`badge-status-chip ${isUnlocked ? 'chip-active' : 'chip-locked'}`}>
                {isUnlocked ? '✓ UNLOCKED' : `${daysLeft}d left`}
              </div>
              {!isUnlocked && (
                <div style={{ fontSize: '9.5px', color: '#8CA0BA', marginTop: '4px', textAlign: 'center', fontWeight: 600, letterSpacing: '0.02em' }}>
                  {journey.daysCompleted > 0 ? `Day ${journey.daysCompleted} done` : `Req ${milestone?.reqDays || badge.reqMonths * 30}d`}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}
