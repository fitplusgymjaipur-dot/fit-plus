import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Check } from 'lucide-react';
import { GymStore, formatTime24to12, hasAdminSession } from '../../lib/storage.js';
import { GYM_NAME, GYM_TAGLINE } from '../../config/gym.config.js';

export default function Hero({ navigate, onOpenPlans }) {
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const [todayHours, setTodayHours] = useState(() => GymStore.getTodayOperatingHours());
  const [pendingImage, setPendingImage] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const fileInputRef = useRef(null);
  // Only the logged-in owner may change the homepage badge photo
  const canEditBadge = hasAdminSession();

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setSettings(GymStore.getSettings());
      setTodayHours(GymStore.getTodayOperatingHours());
    });
    return unsubscribe;
  }, []);

  const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  const getTodayDowIndex = () => {
    try {
      const dow = new Date().getDay();
      return dow === 0 ? 6 : dow - 1;
    } catch {
      return 0;
    }
  };

  const todayDow = getTodayDowIndex();
  const [selectedDay, setSelectedDay] = useState(todayDow);

  // Compute week dates for current week
  const now = new Date();
  const currentDow = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (currentDow === 0 ? 6 : currentDow - 1));
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.getDate();
  });

  const weeklyHours = settings.weekly_hours || {};
  const activeDayKey = DAY_KEYS[selectedDay];
  const activeDaySchedule = weeklyHours[activeDayKey] || {};
  const isSelectedDayClosed = Boolean(activeDaySchedule.closed);
  const morningText = `${formatTime24to12(activeDaySchedule.morning?.open || activeDaySchedule.morning?.start || '06:00')} – ${formatTime24to12(activeDaySchedule.morning?.close || activeDaySchedule.morning?.end || '10:00')}`;
  const eveningText = `${formatTime24to12(activeDaySchedule.evening?.open || activeDaySchedule.evening?.start || '17:30')} – ${formatTime24to12(activeDaySchedule.evening?.close || activeDaySchedule.evening?.end || '22:30')}`;

  const gymName = settings.gym_name || GYM_NAME || 'FIT PLUS';
  const gymTagline = settings.tagline || GYM_TAGLINE || 'Forging Elite Strength & Performance';
  const badgeImage = settings.hero_badge_image || settings.badge_image || settings.hero_circle_image;

  const handleBadgeFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Photo is too large (max 5MB). Please select a smaller file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setPendingImage(event.target?.result);
      setShowConfirmModal(true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirmBadgeImage = async () => {
    if (!pendingImage) return;
    try {
      await GymStore.updateSettings({ hero_badge_image: pendingImage });
      setSettings((prev) => ({ ...prev, hero_badge_image: pendingImage }));
      setShowConfirmModal(false);
      setPendingImage(null);
    } catch (err) {
      console.error('Error saving hero badge photo:', err);
      GymStore.updateSettings({ hero_badge_image: pendingImage });
      setShowConfirmModal(false);
      setPendingImage(null);
    }
  };

  const handleCancelBadgeImage = () => {
    setShowConfirmModal(false);
    setPendingImage(null);
  };

  const scrollToMemberships = () => {
    if (typeof onOpenPlans === 'function') {
      onOpenPlans();
    } else {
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
    }
  };

  return (
    <section
      id="home"
      style={{
        minHeight: '100vh',
        backgroundColor: '#040711',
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
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.22) 0%, rgba(37, 99, 235, 0.15) 45%, transparent 70%)',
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
          background: 'radial-gradient(circle, rgba(59, 130, 246, 0.18) 0%, transparent 70%)',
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
            color: '#8CA0BA',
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
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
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
        {/* Radar Ring — outer dashed rotating */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '200px',
            height: '200px',
            borderRadius: '50%',
            border: '1.5px dashed rgba(59, 130, 246, 0.3)',
            animation: 'radarSpin 20s linear infinite',
            pointerEvents: 'none',
          }}
        >
          {/* Glowing dot on outer ring */}
          <div
            style={{
              position: 'absolute',
              top: '-4px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#3B82F6',
              boxShadow: '0 0 12px rgba(59, 130, 246, 0.8)',
            }}
          />
        </div>

        {/* Radar Ring — inner solid pulsing */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            width: '174px',
            height: '174px',
            borderRadius: '50%',
            border: '1px solid rgba(59, 130, 246, 0.15)',
            animation: 'radarPulse 3s ease-in-out infinite',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'relative',
            width: '148px',
            height: '148px',
            borderRadius: '50%',
            border: '1.5px solid rgba(59, 130, 246, 0.35)',
            background: 'linear-gradient(145deg, rgba(14, 20, 36, 0.95), rgba(4, 7, 17, 0.85))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            boxShadow: '0 0 45px rgba(59, 130, 246, 0.16)',
            transition: 'all 0.2s ease',
          }}
        >
          {badgeImage ? (
            <div
              className="circle-image-container"
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                overflow: 'hidden',
                position: 'relative',
              }}
            >
              <img
                src={badgeImage}
                alt={gymName}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  borderRadius: '50%',
                  display: 'block',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  boxShadow: 'inset 0 0 16px rgba(0,0,0,0.55)',
                  pointerEvents: 'none',
                }}
              />
            </div>
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                borderRadius: '50%',
                border: '1px dashed rgba(59, 130, 246, 0.35)',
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
                  color: '#3B82F6',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  lineHeight: 1.2,
                }}
              >
                TODAY
              </span>
            </div>
          )}

          {canEditBadge && <>
          {/* Hidden File Input for uploading to circular badge */}
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleBadgeFileSelect}
          />

          {/* Upload / Camera Action Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            title={badgeImage ? 'Change badge photo' : 'Upload badge photo'}
            aria-label="Upload circle badge photo"
            style={{
              position: 'absolute',
              bottom: '4px',
              right: '4px',
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              backgroundColor: '#0E1424',
              border: '1.5px solid #3B82F6',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 15,
              boxShadow: '0 2px 8px rgba(0,0,0,0.6)',
              transition: 'transform 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.15)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1.0)')}
          >
            <Camera size={13} color="#3B82F6" />
          </button>
          </>}

          {/* Blue Glowing Dot top-right */}
          <div
            style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: '#3B82F6',
              filter: 'blur(2px)',
              boxShadow: '0 0 10px #3B82F6',
              pointerEvents: 'none',
            }}
          />
        </div>
      </motion.div>

      {/* Confirmation Modal: Once confirmed (OK clicked), photo auto-fits inside the circle */}
      <AnimatePresence>
        {showConfirmModal && pendingImage && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.85)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: '1rem',
            }}
            onClick={handleCancelBadgeImage}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: '#0E1424',
                border: '1px solid rgba(59, 130, 246, 0.12)',
                borderRadius: '20px',
                padding: '1.75rem',
                maxWidth: '340px',
                width: '100%',
                textAlign: 'center',
                boxShadow: '0 25px 60px rgba(0,0,0,0.9)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <h3
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  fontSize: '1.5rem',
                  fontWeight: 800,
                  color: '#ffffff',
                  textTransform: 'uppercase',
                  letterSpacing: '0.02em',
                  marginBottom: '0.4rem',
                }}
              >
                Confirm Badge Photo
              </h3>
              <p
                style={{
                  fontSize: '12px',
                  color: '#8CA0BA',
                  marginBottom: '1.25rem',
                  lineHeight: 1.4,
                }}
              >
                Photo auto-fits inside the fixed 148px circle badge without overflowing.
              </p>

              {/* Exact Preview of the fixed 148px circle with overflow:hidden and border-radius:50% */}
              <div
                className="circle-image-container"
                style={{
                  width: '148px',
                  height: '148px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  border: '2px solid #3B82F6',
                  boxShadow: '0 0 30px rgba(59, 130, 246, 0.3)',
                  marginBottom: '1.5rem',
                  backgroundColor: '#040711',
                  position: 'relative',
                  flexShrink: 0,
                }}
              >
                <img
                  src={pendingImage}
                  alt="Badge Preview"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: 'center',
                    borderRadius: '50%',
                    display: 'block',
                  }}
                />
              </div>

              {/* Action Buttons: Cancel and OK */}
              <div style={{ display: 'flex', gap: '0.75rem', width: '100%' }}>
                <button
                  type="button"
                  onClick={handleCancelBadgeImage}
                  style={{
                    flex: 1,
                    minHeight: '44px',
                    borderRadius: '10px',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    backgroundColor: 'transparent',
                    color: '#8CA0BA',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBadgeImage}
                  style={{
                    flex: 1,
                    minHeight: '44px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#3B82F6',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    boxShadow: '0 4px 15px rgba(59, 130, 246, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Check size={16} />
                  OK
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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
        {/* OPEN TODAY Status Pill — Single Accent: Blue #3B82F6 */}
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
            backgroundColor: todayHours.isClosed ? 'rgba(239,68,68,0.08)' : 'rgba(59, 130, 246, 0.08)',
            backdropFilter: 'blur(16px)',
            border: `1px solid ${todayHours.isClosed ? 'rgba(239,68,68,0.3)' : 'rgba(59, 130, 246, 0.25)'}`,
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
                  backgroundColor: '#3B82F6',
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
                backgroundColor: todayHours.isClosed ? '#EF4444' : '#3B82F6',
                boxShadow: `0 0 8px ${todayHours.isClosed ? '#EF4444' : '#3B82F6'}`,
              }}
            />
          </span>
          <span
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: todayHours.isClosed ? '#EF4444' : '#3B82F6',
              textTransform: 'uppercase',
            }}
          >
            {todayHours.isClosed ? `${todayHours.dayName} — CLOSED` : 'OPEN TODAY'}
          </span>
        </motion.div>

        {/* JOIN NOW CTA — Single Accent: Blue #3B82F6 */}
        <motion.button
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={scrollToMemberships}
          data-testid="hero-start-now-btn"
          style={{
            width: '100%',
            padding: '1rem 1.5rem',
            borderRadius: '16px',
            backgroundColor: '#3B82F6',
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
            boxShadow: '0 10px 30px -5px rgba(59, 130, 246, 0.5), 0 0 20px 2px rgba(59, 130, 246, 0.25)',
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
            color: '#5B6E8A',
            fontSize: '13px',
            fontWeight: 500,
            cursor: 'pointer',
            padding: '4px',
            letterSpacing: '0.02em',
            transition: 'color 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#5B6E8A')}
        >
          Already a member? <span style={{ color: '#3B82F6', fontWeight: 600 }}>Login</span>
        </button>

        {/* OPERATING HOURS & SCHEDULE (Positioned strictly below Already a member? Login) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65 }}
          style={{
            width: '100%',
            backgroundColor: 'rgba(14, 20, 36, 0.92)',
            border: '1px solid rgba(59, 130, 246, 0.18)',
            borderRadius: '18px',
            padding: '14px 12px',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.45)',
            textAlign: 'left',
          }}
        >
          {/* Schedule Header with Live badge */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '14px' }}>🕒</span>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: '14px', fontWeight: 800, letterSpacing: '0.04em', color: '#ffffff', textTransform: 'uppercase' }}>
                HOURS & TIMINGS
              </span>
            </div>
            <span style={{ fontSize: '9.5px', color: '#60A5FA', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '2px 8px', borderRadius: '999px', backgroundColor: 'rgba(59, 130, 246, 0.12)', border: '1px solid rgba(59, 130, 246, 0.25)' }}>
              STAFFED SLOTS
            </span>
          </div>

          {/* 7-Day Selector Buttons: MON to SUN */}
          <div style={{ display: 'flex', gap: '4px', marginBottom: '10px' }}>
            {DAYS.map((day, idx) => {
              const isToday = idx === todayDow;
              const isSelected = idx === selectedDay;
              const isSun = idx === 6;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(idx)}
                  style={{
                    flex: 1,
                    backgroundColor: isSelected ? '#3B82F6' : 'rgba(255, 255, 255, 0.04)',
                    border: isSelected ? '1px solid #3B82F6' : isToday ? '1px solid rgba(59, 130, 246, 0.6)' : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: '8px',
                    padding: '5px 1px',
                    cursor: 'pointer',
                    color: isSun && !isSelected ? '#EF4444' : isSelected ? '#ffffff' : '#9CA3AF',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '1px',
                    boxShadow: isSelected ? '0 0 10px rgba(59, 130, 246, 0.5)' : 'none',
                    transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontSize: '8.5px', fontWeight: 800, letterSpacing: '0.03em' }}>{day}</span>
                  <span style={{ fontSize: '10.5px', fontWeight: 800, color: isSelected ? '#ffffff' : '#E5E7EB' }}>
                    {weekDates[idx]}
                  </span>
                  {isToday && (
                    <span style={{ width: '3px', height: '3px', borderRadius: '50%', backgroundColor: isSelected ? '#ffffff' : '#3B82F6', marginTop: '1px' }} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Timing Cards for Selected Day */}
          {isSelectedDayClosed ? (
            <div style={{ padding: '8px 10px', borderRadius: '10px', backgroundColor: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '16px' }}>🚫</span>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#EF4444', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                  {DAYS[selectedDay]} — REST DAY (CLOSED)
                </span>
                <span style={{ fontSize: '9.5px', color: '#8CA0BA' }}>Floor closed for rest and deep recovery.</span>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <div style={{ padding: '6px 8px', borderRadius: '10px', backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(59, 130, 246, 0.15)', borderLeft: '3px solid #3B82F6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '1px' }}>
                  <span style={{ fontSize: '11px' }}>🌅</span>
                  <span style={{ fontSize: '8.5px', fontWeight: 800, color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Morning</span>
                </div>
                <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap' }}>
                  {morningText}
                </div>
              </div>
              <div style={{ padding: '6px 8px', borderRadius: '10px', backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(59, 130, 246, 0.15)', borderLeft: '3px solid #3B82F6' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '1px' }}>
                  <span style={{ fontSize: '11px' }}>🌙</span>
                  <span style={{ fontSize: '8.5px', fontWeight: 800, color: '#8CA0BA', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Evening</span>
                </div>
                <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap' }}>
                  {eveningText}
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Feature Cards — Horizontal Scroll Strip */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
          style={{
            width: 'calc(100% + 2.5rem)',
            marginLeft: '-1.25rem',
            marginRight: '-1.25rem',
            overflowX: 'auto',
            display: 'flex',
            gap: '0.65rem',
            paddingLeft: '1.25rem',
            paddingRight: '1.25rem',
            paddingBottom: '0.5rem',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {[
            { icon: '🔄', title: 'A SMOOTHER', subtitle: 'ROUTINE', desc: 'Streamlined check-ins' },
            { icon: '🕐', title: 'HOURS THAT', subtitle: 'WORK', desc: 'Morning & evening slots' },
            { icon: '💪', title: 'BUILT FOR', subtitle: 'RESULTS', desc: 'Track your progress' },
          ].map((card, i) => (
            <div
              key={i}
              style={{
                minWidth: '140px',
                padding: '0.9rem 1rem',
                borderRadius: '14px',
                backgroundColor: 'rgba(14, 20, 36, 0.85)',
                border: '1px solid rgba(59, 130, 246, 0.12)',
                backdropFilter: 'blur(12px)',
                flexShrink: 0,
                textAlign: 'left',
              }}
            >
              <div style={{ fontSize: '18px', marginBottom: '0.5rem' }}>{card.icon}</div>
              <div style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontSize: '13px',
                fontWeight: 800,
                color: '#ffffff',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                lineHeight: 1.15,
              }}>
                {card.title}<br />
                <span style={{ color: '#3B82F6' }}>{card.subtitle}</span>
              </div>
              <div style={{ fontSize: '10px', color: '#8CA0BA', marginTop: '0.35rem', fontWeight: 500 }}>
                {card.desc}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
