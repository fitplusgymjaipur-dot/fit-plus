import React, { useEffect } from 'react';
import { X, Sparkles, Award, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

const MILESTONE_CONFIGS = {
  bronze: {
    title: 'BRONZE MEDAL',
    medalEmoji: '🥉',
    duration: '3 MONTHS',
    nextText: 'Keep going to unlock the next milestone: SILVER → 6 MONTHS',
    glowColor: '#cd7f32'
  },
  silver: {
    title: 'SILVER MEDAL',
    medalEmoji: '🥈',
    duration: '6 MONTHS',
    nextText: 'Next goal: GOLD MEDAL → 12 MONTHS',
    glowColor: '#c0c0c0'
  },
  gold: {
    title: 'GOLD MEDAL',
    medalEmoji: '🥇',
    duration: '12 MONTHS',
    nextText: 'Ultimate goal ahead: CHAMPION → 18 MONTHS',
    glowColor: '#ffd700'
  },
  champion: {
    title: 'FIT PLUS CHAMPION',
    medalEmoji: '👑',
    duration: '18 MONTHS',
    nextText: 'You reached the summit of everyday athletic dedication.',
    glowColor: '#a6ff43'
  }
};

export default function MilestoneCelebrationModal({ milestoneId, onClose }) {
  const config = MILESTONE_CONFIGS[milestoneId] || MILESTONE_CONFIGS.bronze;

  useEffect(() => {
    try {
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#a6ff43', '#ffffff', '#ffd700', '#ff9924']
      });
    } catch (e) {
      console.log('Confetti trigger', e);
    }
  }, []);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card milestone-celebrate-card" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="text-center">
          <div className="milestone-emoji-disc animate-pop">
            <span>{config.medalEmoji}</span>
          </div>

          <span className="eyebrow text-green">MILESTONE UNLOCKED</span>
          <h1 className="milestone-celebrate-heading">
            CONGRATULATIONS!<br />
            <span>YOU MADE IT.</span>
          </h1>

          <p className="milestone-achieved-text">
            You earned the <strong className="text-green">{config.title}</strong> for {config.duration} of disciplined consistency.
          </p>

          <div className="milestone-next-goal-box">
            <Sparkles size={16} className="text-orange flex-shrink-0" />
            <span>{config.nextText}</span>
          </div>

          <button className="btn-primary w-full mt-4" onClick={onClose}>
            Continue Training <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
