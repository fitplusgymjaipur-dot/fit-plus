import React from 'react';
import { Award, Lock, Sparkles } from 'lucide-react';
import { generate18MonthJourney } from '../../lib/journey';

const BADGE_DEFINITIONS = [
  { id: 'bronze', name: 'Bronze', reqMonths: 3, icon: '🥉', desc: '3 Months Committed' },
  { id: 'silver', name: 'Silver', reqMonths: 6, icon: '🥈', desc: '6 Months Unbroken' },
  { id: 'gold', name: 'Gold', reqMonths: 12, icon: '🥇', desc: '1 Year Veteran' },
  { id: 'champion', name: 'Champion', reqMonths: 18, icon: '👑', desc: '18 Months Elite' }
];

export default function BadgesGrid({ startDate }) {
  const journey = generate18MonthJourney(startDate);

  return (
    <article className="member-card badges-card">
      <div className="card-top-row">
        <span className="eyebrow">MILESTONE BADGES</span>
        <span className="text-muted text-xs">{journey.monthsCompleted} of 18 months reached</span>
      </div>
      <h3 className="section-subheading">Your Progression Badges</h3>

      <div className="badges-grid">
        {BADGE_DEFINITIONS.map((badge) => {
          const isUnlocked = journey.badges[badge.id];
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
                {isUnlocked ? 'UNLOCKED' : `${badge.reqMonths}M REQ`}
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}
