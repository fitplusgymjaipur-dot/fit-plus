import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GymStore } from '../../lib/storage.js';
import { GYM_NAME, GYM_TAGLINE } from '../../config/gym.config.js';

export default function Hero({ navigate }) {
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const [todayHours, setTodayHours] = useState(() => GymStore.getTodayOperatingHours());

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
      setTodayHours(GymStore.getTodayOperatingHours());
    });
    return unsubscribe;
  }, []);

  const gymName = settings.gym_name || GYM_NAME || 'FIT PLUS';
  const gymTagline = settings.tagline || GYM_TAGLINE || 'Forging Elite Strength & Performance';

  const scrollToMemberships = () => {
    const el = document.getElementById('memberships');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else if (navigate) {
      navigate('public');
      setTimeout(() => {
        const target = document.getElementById('memberships');
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  return (
    <section
      id="home"
      style={{
        minHeight: '100vh',
        backgroundColor: '#0A0A0A',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '5.5rem 1.25rem 6rem',
        textAlign: 'center',
      }}
    >
      {/* Ambient Animated Blue Gradient Mesh */}
      <div
        style={{
          position: 'absolute',
          top: '-6rem',
          right: '-6rem',
          width: '380px',
          height: '380px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59, 123, 255, 0.22) 0%, rgba(37, 99, 235, 0.15) 45%, transparent 70%)',
          filter: 'blur(75px)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '3rem',
          right: '-2.5rem',
          width: '220px',
          height: '220px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(59, 123, 255, 0.18) 0%, transparent 70%)',
          filter: 'blur(60px)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle Athletic Dot Grid Overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.04,
          backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
          backgroundSize: '18px 18px',
          pointerEvents: 'none',
        }}
      />

      {/* TOP CENTER: Gym Name & Tagline */}
      <div style={{ position: 'relative', zIndex: 10, marginTop: '1rem', width: '100%', maxWidth: '500px' }}>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          style={{
            fontFamily: "'Barlow Condensed', sans-serif",
            fontSize: 'clamp(4rem, 16vw, 6.8rem)',
            fontWeight: 900,
            lineHeight: 0.9,
            color: '#ffffff',
            letterSpacing: '0.01em',
            textShadow: '0 4px 24px rgba(255, 255, 255, 0.12)',
            textTransform: 'uppercase',
            margin: 0,
          }}
        >
          {gymName}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          style={{
            fontSize: '13px',
            fontWeight: 500,
            color: '#888888',
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            marginTop: '0.75rem',
            marginBottom: '1.5rem',
          }}
        >
          {gymTagline}
        </motion.p>
      </div>

      {/* CENTER BADGE: Clickable "Start Your Journey Today" Badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={scrollToMemberships}
        role="button"
        tabIndex={0}
        aria-label="Start Your Journey Today — View Membership Plans"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            scrollToMemberships();
          }
        }}
        style={{
          position: 'relative',
          zIndex: 10,
          margin: 'auto 0',
          padding: '1.5rem 0',
          cursor: 'pointer',
          outline: 'none',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '148px',
            height: '148px',
            borderRadius: '50%',
            border: '1px solid rgba(59, 123, 255, 0.25)',
            background: 'linear-gradient(145deg, rgba(20, 20, 20, 0.95), rgba(10, 10, 10, 0.85))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '12px',
            backdropFilter: 'blur(8px)',
            boxShadow: '0 0 45px rgba(59, 123, 255, 0.16)',
            transition: 'all 0.2s ease',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              border: '1px dashed rgba(59, 123, 255, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '6px',
            }}
          >
            <span
              style={{
                fontSize: '9.5px',
                letterSpacing: '0.14em',
                color: '#9CA3AF',
                textTransform: 'uppercase',
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              Start Your
            </span>
            <span
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontSize: '24px',
                fontWeight: 900,
                letterSpacing: '0.04em',
                color: '#ffffff',
                textTransform: 'uppercase',
                lineHeight: 1,
                margin: '2px 0',
              }}
            >
              JOURNEY
            </span>
            <span
              style={{
                fontSize: '11px',
                color: '#3B7BFF',
                fontWeight: 800,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                lineHeight: 1.2,
              }}
            >
              TODAY
            </span>
          </div>
          {/* Blue Glowing Dot top-right */}
          <div
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              backgroundColor: '#3B7BFF',
              filter: 'blur(2px)',
              boxShadow: '0 0 10px #3B7BFF',
            }}
          />
        </div>
      </motion.div>

      {/* LOWER SECTION: Status Pill, Timing Chips & Action CTA */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          maxWidth: '360px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        {/* OPEN TODAY Status Pill — Single Accent: Blue #3B7BFF */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.45rem 1.1rem',
            borderRadius: '999px',
            backgroundColor: todayHours.isClosed ? 'rgba(239,68,68,0.08)' : 'rgba(59, 123, 255, 0.08)',
            backdropFilter: 'blur(16px)',
            border: `1px solid ${todayHours.isClosed ? 'rgba(239,68,68,0.3)' : 'rgba(59, 123, 255, 0.25)'}`,
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          }}
        >
          <span style={{ position: 'relative', display: 'flex', width: '10px', height: '10px' }}>
            {!todayHours.isClosed && (
              <span
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  backgroundColor: '#3B7BFF',
                  opacity: 0.75,
                  animation: 'ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite',
                }}
              />
            )}
            <span
              style={{
                position: 'relative',
                display: 'inline-flex',
                borderRadius: '50%',
                width: '10px',
                height: '10px',
                backgroundColor: todayHours.isClosed ? '#EF4444' : '#3B7BFF',
                boxShadow: `0 0 8px ${todayHours.isClosed ? '#EF4444' : '#3B7BFF'}`,
              }}
            />
          </span>
          <span
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: todayHours.isClosed ? '#EF4444' : '#3B7BFF',
              textTransform: 'uppercase',
            }}
          >
            {todayHours.isClosed ? `${todayHours.dayName} — CLOSED` : 'OPEN TODAY'}
          </span>
        </motion.div>

        {/* Timing Chips: Side-by-Side */}
        {!todayHours.isClosed && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55 }}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.65rem',
              width: '100%',
            }}
          >
            {/* Morning Chip */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '0.75rem 0.85rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderLeft: '3px solid #3B7BFF',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                <span style={{ fontSize: '14px', lineHeight: 1 }}>🌅</span>
                <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.7)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Morning
                </span>
              </div>
              <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)', whiteSpace: 'nowrap' }}>
                {todayHours.morningText || '6:00 AM – 10:00 AM'}
              </div>
            </div>

            {/* Evening Chip */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '0.75rem 0.85rem',
                borderRadius: '12px',
                backgroundColor: 'rgba(255, 255, 255, 0.04)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderLeft: '3px solid #3B7BFF',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                <span style={{ fontSize: '14px', lineHeight: 1 }}>🌙</span>
                <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.7)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Evening
                </span>
              </div>
              <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.95)', whiteSpace: 'nowrap' }}>
                {todayHours.eveningText || '5:30 PM – 10:30 PM'}
              </div>
            </div>
          </motion.div>
        )}

        {/* JOIN NOW CTA — Single Accent: Blue #3B7BFF */}
        <motion.button
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={scrollToMemberships}
          style={{
            width: '100%',
            padding: '1rem 1.5rem',
            borderRadius: '16px',
            backgroundColor: '#3B7BFF',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '15px',
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: '0 10px 30px -5px rgba(59, 123, 255, 0.5), 0 0 20px 2px rgba(59, 123, 255, 0.25)',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            minHeight: '52px',
          }}
        >
          <span>JOIN NOW</span>
          <svg
            style={{ width: '16px', height: '16px', strokeWidth: 2.5 }}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </motion.button>

        {/* Member Login Link */}
        <button
          type="button"
          onClick={() => navigate('login')}
          style={{
            background: 'none',
            border: 'none',
            color: '#666666',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            padding: '4px',
            letterSpacing: '0.02em',
            transition: 'color 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#666666')}
        >
          Already a member? <span style={{ color: '#3B7BFF', fontWeight: 600 }}>Login</span>
        </button>
      </div>
    </section>
  );
}
