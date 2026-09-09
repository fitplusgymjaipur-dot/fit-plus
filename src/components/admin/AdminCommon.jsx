import React from 'react';

export function PageHeader({ title, count, action }) {
  return (
    <div style={{ padding: '16px 16px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <div
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: '26px',
              fontWeight: 900,
              textTransform: 'uppercase',
              letterSpacing: '-0.5px',
              color: '#F0F6FC',
              lineHeight: 1.1,
            }}
          >
            {title}
          </div>
          {count !== undefined && (
            <div style={{ fontSize: '12px', color: '#5B6E8A', marginTop: '3px' }}>
              {count} {count === 1 ? 'record' : 'records'}
            </div>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 32px',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '48px', marginBottom: '16px' }}>{icon}</div>
      <div style={{ fontSize: '17px', fontWeight: 700, marginBottom: '8px', color: '#F0F6FC' }}>
        {title}
      </div>
      <div style={{ fontSize: '13px', color: '#5B6E8A', maxWidth: '300px', lineHeight: 1.4 }}>
        {subtitle}
      </div>
    </div>
  );
}

export function SettingsField({ label, value, onChange, type = 'text', placeholder, disabled = false }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label
        style={{
          display: 'block',
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '0.8px',
          textTransform: 'uppercase',
          color: '#5B6E8A',
          marginBottom: '6px',
        }}
      >
        {label}
      </label>
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        style={{
          width: '100%',
          height: '46px',
          background: '#0E1424',
          border: '1px solid rgba(59,130,246,0.2)',
          borderRadius: '10px',
          color: '#F0F6FC',
          fontSize: '14px',
          padding: '0 14px',
          boxSizing: 'border-box',
          outline: 'none',
          transition: 'border-color 0.2s ease',
        }}
        onFocus={(e) => (e.target.style.borderColor = '#3B82F6')}
        onBlur={(e) => (e.target.style.borderColor = 'rgba(59,130,246,0.2)')}
      />
    </div>
  );
}
