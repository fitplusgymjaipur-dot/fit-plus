import React, { useRef, useState, useEffect } from 'react';

/**
 * Card3D: Interactive 3D tilt card component with tactile touch & click reset.
 * Auto-resets smoothly after 3.5s or mouse leave so card never gets stuck tilted.
 */
export default function Card3D({ children, className = '', maxTilt = 10, ...props }) {
  const cardRef = useRef(null);
  const [style, setStyle] = useState({});
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const resetTimerRef = useRef(null);

  const resetCard = () => {
    setStyle({
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
      transition: 'transform 0.6s cubic-bezier(0.23, 1, 0.32, 1)'
    });
    setGlare(g => ({ ...g, opacity: 0 }));
  };

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);

    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -maxTilt;
    const rotateY = ((x - centerX) / centerX) * maxTilt;

    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`,
      transition: 'transform 0.1s ease-out'
    });

    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.15
    });
  };

  const handleClick = () => {
    // Tactile click bump
    setStyle(prev => ({
      ...prev,
      transform: (prev.transform || '').replace(/scale3d\([^)]+\)/, 'scale3d(0.98, 0.98, 0.98)'),
      transition: 'transform 0.15s ease'
    }));

    // Auto-reset smoothly after 3.5 seconds
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = setTimeout(() => {
      resetCard();
    }, 3500);
  };

  const handleMouseLeave = () => {
    resetCard();
  };

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`card-3d-wrapper ${className}`}
      style={{
        ...style,
        position: 'relative',
        transformStyle: 'preserve-3d',
        willChange: 'transform'
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      {...props}
    >
      {children}
      <div
        className="card-3d-glare"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          borderRadius: 'inherit',
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(59, 130, 246, 0.25) 0%, transparent 65%)`,
          opacity: glare.opacity,
          transition: 'opacity 0.4s ease'
        }}
      />
    </div>
  );
}
