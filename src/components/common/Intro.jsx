import React, { useEffect, useState } from 'react';
import { Dumbbell } from 'lucide-react';

export default function Intro({ onComplete }) {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    // Respect user reduced-motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onComplete();
      return;
    }

    // Full 2.6s choreographed sequence
    const timerFade = setTimeout(() => {
      setFading(true);
    }, 2400);

    const timerComplete = setTimeout(() => {
      onComplete();
    }, 2900);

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
            FIT <span className="text-green">PLUS</span>
          </h1>
          <p className="intro-subtitle">MOVE WITH PURPOSE</p>
        </div>
      </div>
    </div>
  );
}
