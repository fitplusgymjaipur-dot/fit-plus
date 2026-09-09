import React from 'react';
import { Dumbbell } from 'lucide-react';
import { GYM_NAME, GYM_TAGLINE_UPPER } from '../../config/gym.config.js';

export default function Intro({ onComplete }) {
  const [fading, setFading] = React.useState(false);

  React.useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return;
    }
    const timerFade = setTimeout(() => setFading(true), 2000);
    const timerComplete = setTimeout(() => onComplete(), 2500);
    return () => {
      clearTimeout(timerFade);
      clearTimeout(timerComplete);
    };
  }, [onComplete]);

  return (
    <div className={`intro-overlay ${fading ? 'intro-fading' : ''}`}>
      <button className="intro-skip" onClick={onComplete}>
        Skip Intro
      </button>

      <div className="intro-stage">
        {/* 3D Dumbbells Animation */}
        <div className="intro-weights">
          <div className="intro-weight weight-left">
            <Dumbbell className="intro-icon" />
          </div>
          <div className="intro-weight weight-right">
            <Dumbbell className="intro-icon" />
          </div>
        </div>

        {/* Shockwave Rings */}
        <div className="intro-shockwave" />
        <div className="intro-shockwave-secondary" />

        {/* Branding Reveal */}
        <div className="intro-brand">
          <h1 className="intro-title">
            {GYM_NAME.split(' ').map((word, i) =>
              i === GYM_NAME.split(' ').length - 1
                ? <span key={i} style={{ color: 'var(--blue)' }}>{word}</span>
                : <span key={i}>{word} </span>
            )}
          </h1>
          <p className="intro-subtitle">{GYM_TAGLINE_UPPER}</p>
        </div>
      </div>
    </div>
  );
}
