import React from 'react';

export default function BottomTabBar({ activeTab = 'home', onTabChange }) {
  return (
    <nav
      className="md:hidden"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: 150,
        height: '83px',
        backgroundColor: 'rgba(10, 10, 10, 0.88)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.07)',
        boxShadow: '0 -10px 25px rgba(0, 0, 0, 0.5)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* 4 Tabs Container */}
      <div
        style={{
          width: '100%',
          paddingTop: '8px',
          paddingLeft: '8px',
          paddingRight: '8px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          alignItems: 'center',
        }}
      >
        {/* TAB 1: HOME */}
        <button
          type="button"
          onClick={() => onTabChange && onTabChange('home')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: 0,
          }}
        >
          {activeTab === 'home' && (
            <div
              style={{
                position: 'absolute',
                top: '-4px',
                width: '38px',
                height: '38px',
                backgroundColor: 'rgba(59, 123, 255, 0.25)',
                borderRadius: '50%',
                filter: 'blur(8px)',
                pointerEvents: 'none',
              }}
            />
          )}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px' }}>
            <svg
              style={{
                width: '24px',
                height: '24px',
                color: activeTab === 'home' ? '#3B7BFF' : '#555555',
                filter: activeTab === 'home' ? 'drop-shadow(0 0 8px rgba(59,123,255,0.6))' : 'none',
              }}
              viewBox="0 0 24 24"
              fill={activeTab === 'home' ? 'currentColor' : 'none'}
              stroke={activeTab === 'home' ? 'none' : 'currentColor'}
              strokeWidth={activeTab === 'home' ? 0 : 1.8}
            >
              <path d="M11.47 3.84a.75.75 0 011.06 0l8.69 8.69a.75.75 0 101.06-1.06l-8.689-8.69a2.25 2.25 0 00-3.182 0l-8.69 8.69a.75.75 0 001.061 1.06l8.69-8.69z" />
              <path d="M12 5.432l8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 01-.75-.75v-4.5a.75.75 0 00-.75-.75h-3a.75.75 0 00-.75.75V21a.75.75 0 01-.75.75H5.625a1.875 1.875 0 01-1.875-1.875v-6.198a2.29 2.29 0 00.091-.086L12 5.432z" />
            </svg>
          </div>
          <span
            style={{
              fontSize: '10px',
              fontWeight: activeTab === 'home' ? 700 : 500,
              color: activeTab === 'home' ? '#3B7BFF' : '#555555',
              letterSpacing: '-0.01em',
              marginTop: '4px',
            }}
          >
            Home
          </span>
        </button>

        {/* TAB 2: PLANS */}
        <button
          type="button"
          onClick={() => onTabChange && onTabChange('plans')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: 0,
          }}
        >
          {activeTab === 'plans' && (
            <div
              style={{
                position: 'absolute',
                top: '-4px',
                width: '38px',
                height: '38px',
                backgroundColor: 'rgba(59, 123, 255, 0.25)',
                borderRadius: '50%',
                filter: 'blur(8px)',
                pointerEvents: 'none',
              }}
            />
          )}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px' }}>
            <svg
              style={{
                width: '24px',
                height: '24px',
                color: activeTab === 'plans' ? '#3B7BFF' : '#555555',
                filter: activeTab === 'plans' ? 'drop-shadow(0 0 8px rgba(59,123,255,0.6))' : 'none',
              }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
              <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
              <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
            </svg>
          </div>
          <span
            style={{
              fontSize: '10px',
              fontWeight: activeTab === 'plans' ? 700 : 500,
              color: activeTab === 'plans' ? '#3B7BFF' : '#555555',
              letterSpacing: '-0.01em',
              marginTop: '4px',
            }}
          >
            Plans
          </span>
        </button>

        {/* TAB 3: CHECK-IN */}
        <button
          type="button"
          onClick={() => onTabChange && onTabChange('checkin')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: 0,
            transform: 'translateY(-2px)',
          }}
        >
          {activeTab === 'checkin' && (
            <div
              style={{
                position: 'absolute',
                top: '-4px',
                width: '38px',
                height: '38px',
                backgroundColor: 'rgba(59, 123, 255, 0.25)',
                borderRadius: '50%',
                filter: 'blur(8px)',
                pointerEvents: 'none',
              }}
            />
          )}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px' }}>
            <svg
              style={{
                width: '24px',
                height: '24px',
                color: activeTab === 'checkin' ? '#3B7BFF' : '#555555',
                filter: activeTab === 'checkin' ? 'drop-shadow(0 0 8px rgba(59,123,255,0.6))' : 'none',
              }}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <span
            style={{
              fontSize: '10px',
              fontWeight: activeTab === 'checkin' ? 700 : 500,
              color: activeTab === 'checkin' ? '#3B7BFF' : '#555555',
              letterSpacing: '-0.01em',
              marginTop: '4px',
            }}
          >
            Check-in
          </span>
        </button>

        {/* TAB 4: PROFILE */}
        <button
          type="button"
          onClick={() => onTabChange && onTabChange('profile')}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            padding: 0,
          }}
        >
          {activeTab === 'profile' && (
            <div
              style={{
                position: 'absolute',
                top: '-4px',
                width: '38px',
                height: '38px',
                backgroundColor: 'rgba(59, 123, 255, 0.25)',
                borderRadius: '50%',
                filter: 'blur(8px)',
                pointerEvents: 'none',
              }}
            />
          )}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '28px', height: '28px' }}>
            <svg
              style={{
                width: '24px',
                height: '24px',
                color: activeTab === 'profile' ? '#3B7BFF' : '#555555',
                filter: activeTab === 'profile' ? 'drop-shadow(0 0 8px rgba(59,123,255,0.6))' : 'none',
              }}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <span
            style={{
              fontSize: '10px',
              fontWeight: activeTab === 'profile' ? 700 : 500,
              color: activeTab === 'profile' ? '#3B7BFF' : '#555555',
              letterSpacing: '-0.01em',
              marginTop: '4px',
            }}
          >
            Profile
          </span>
        </button>
      </div>

      {/* iPhone Safe Area Home Indicator Bar (Screen 6 Mockup) */}
      <div
        style={{
          width: '100%',
          height: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingBottom: '6px',
          pointerEvents: 'none',
        }}
      >
        <div style={{ width: '134px', height: '4px', backgroundColor: 'rgba(255, 255, 255, 0.25)', borderRadius: '999px' }} />
      </div>
    </nav>
  );
}
