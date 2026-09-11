import React from 'react';

/**
 * Card3D: Clean flat card component with smooth subtle transition,
 * zero 3D tilt or gesture capturing to ensure 100% smooth scrolling.
 */
export default function Card3D({ children, className = '', ...props }) {
  return (
    <div
      className={`card-clean-wrapper ${className}`}
      style={{
        position: 'relative',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
      }}
      {...props}
    >
      {children}
    </div>
  );
}

