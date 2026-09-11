import React, { useState } from 'react';

const SIZE_MAP = {
  xs: { size: 28, fontSize: 11 },
  sm: { size: 36, fontSize: 13 },
  md: { size: 42, fontSize: 14 },
  lg: { size: 56, fontSize: 18 },
  xl: { size: 80, fontSize: 24 },
};

const GRADIENTS = [
  'linear-gradient(135deg, #2563EB, #4F46E5)',
  'linear-gradient(135deg, #0284C7, #2563EB)',
  'linear-gradient(135deg, #7C3AED, #2563EB)',
  'linear-gradient(135deg, #0D9488, #0284C7)',
];

function getInitials(name) {
  if (!name) return 'FP';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function Avatar({
  src,
  name = '',
  size = 'md',
  onClick = null,
  title = '',
  className = '',
  style = {}
}) {
  const [imgError, setImgError] = useState(false);
  const config = SIZE_MAP[size] || SIZE_MAP.md;
  const dimension = config.size;

  const charCode = (name || 'FP').charCodeAt(0) || 0;
  const bgGradient = GRADIENTS[charCode % GRADIENTS.length];

  const hasImage = Boolean(src && !imgError);

  const containerStyle = {
    width: dimension + 'px',
    height: dimension + 'px',
    minWidth: dimension + 'px',
    minHeight: dimension + 'px',
    maxWidth: dimension + 'px',
    maxHeight: dimension + 'px',
    borderRadius: '50%',
    overflow: 'hidden',
    flexShrink: 0,
    aspectRatio: '1 / 1',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    background: bgGradient,
    color: '#ffffff',
    fontWeight: 800,
    fontSize: config.fontSize + 'px',
    userSelect: 'none',
    boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
    border: '1px solid rgba(59, 130, 246, 0.25)',
    cursor: onClick ? 'pointer' : 'default',
    ...style
  };

  return (
    <div
      className={'fitplus-avatar ' + className}
      style={containerStyle}
      onClick={onClick}
      title={title || name || 'Member Avatar'}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick(e); } : undefined}
    >
      {hasImage ? (
        <img
          src={src}
          alt={name || 'Avatar'}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            minWidth: '100%',
            minHeight: '100%',
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            borderRadius: '50%',
            display: 'block',
            pointerEvents: 'none'
          }}
        />
      ) : (
        <span style={{ lineHeight: 1, letterSpacing: '-0.02em' }}>
          {getInitials(name)}
        </span>
      )}
    </div>
  );
}
