import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Star, X } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { GYM_NAME } from '../../config/gym.config.js';
import EnquiryModal from './EnquiryModal.jsx';

export default function Pricing({ isOpen, onClose }) {
  const [plans, setPlans] = useState(() => GymStore.getPlans());
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const currencySymbol = settings.currency || '₹';

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setPlans(GymStore.getPlans());
      setSettings(GymStore.getSettings());
    });
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  const gymName = settings.gym_name || GYM_NAME || 'FIT PLUS';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          backgroundColor: 'rgba(10, 10, 10, 0.95)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.25rem',
          overflowY: 'auto'
        }}
      >
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '1.5rem',
            right: '1.5rem',
            background: 'rgba(255,255,255,0.1)',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            cursor: 'pointer',
            zIndex: 10000,
            transition: 'background 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.2)'}
          onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
          aria-label="Close plans"
        >
          <X size={24} />
        </button>

        {/* Ambient Blue Glow */}
        <div
          style={{
            position: 'absolute',
            top: '10%',
            right: '0',
            width: '500px',
            height: '500px',
            background: 'radial-gradient(circle at 80% 15%, rgba(59, 123, 255, 0.18) 0%, rgba(37, 99, 235, 0.1) 35%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ maxWidth: '960px', width: '100%', margin: '0 auto', position: 'relative', zIndex: 10, marginTop: '2rem' }}>
          {/* Top Header */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.75rem' }}>
              <span
                style={{
                  fontSize: '11px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em',
                  color: '#3B7BFF',
                  fontWeight: 700,
                  padding: '4px 12px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(59, 123, 255, 0.12)',
                  border: '1px solid rgba(59, 123, 255, 0.25)',
                }}
              >
                {gymName} VIP
              </span>
            </div>

            <h2
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontSize: 'clamp(2.5rem, 8vw, 3.8rem)',
                fontWeight: 900,
                lineHeight: 1,
                color: '#ffffff',
                letterSpacing: '0.02em',
                textTransform: 'uppercase',
                margin: '0 0 0.5rem',
                textShadow: '0 2px 16px rgba(255,255,255,0.1)',
              }}
            >
              MEMBERSHIP PLANS
            </h2>
            <p
              style={{
                fontSize: '14px',
                color: '#888888',
                letterSpacing: '0.04em',
                margin: 0,
              }}
            >
              Choose your journey
            </p>
          </div>

          {/* Horizontal scrollable cards container */}
          <div
            style={{
              display: 'flex',
              gap: '1.25rem',
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              paddingBottom: '1rem',
              paddingTop: '1rem',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
              justifyContent: 'flex-start',
            }}
          >
            {plans.map((plan, idx) => {
              const isFeatured = Boolean(plan.featured) || plan.duration_months === 3 || plan.name.includes('3 MONTH');
              return (
                <motion.div
                  key={plan.id || idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.08 }}
                  style={{
                    minWidth: '275px',
                    maxWidth: '300px',
                    flex: '0 0 275px',
                    scrollSnapAlign: 'center',
                    backgroundColor: '#141414',
                    border: isFeatured ? '1.5px solid #3B7BFF' : '1px solid rgba(255, 255, 255, 0.07)',
                    borderRadius: '24px',
                    padding: '1.6rem',
                    position: 'relative',
                    boxShadow: isFeatured
                      ? '0 0 32px -4px rgba(59, 123, 255, 0.45), 0 0 12px -2px rgba(59, 123, 255, 0.35)'
                      : '0 10px 30px rgba(0,0,0,0.5)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  {/* Star Badge for featured */}
                  {isFeatured && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '-12px',
                        right: '18px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        backgroundColor: '#3B7BFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 0 16px rgba(59, 123, 255, 0.8)',
                      }}
                    >
                      <Star size={13} fill="#ffffff" color="#ffffff" />
                    </div>
                  )}

                  <div>
                    {/* Tag Pill */}
                    <div
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        letterSpacing: '0.12em',
                        color: isFeatured ? '#3B7BFF' : '#888888',
                        textTransform: 'uppercase',
                        marginBottom: '0.4rem',
                      }}
                    >
                      {plan.tag || (isFeatured ? 'BEST VALUE' : 'FLEXIBLE')}
                    </div>

                    {/* Plan Name */}
                    <h3
                      style={{
                        fontFamily: "'Barlow Condensed', sans-serif",
                        fontSize: '30px',
                        fontWeight: 900,
                        color: '#ffffff',
                        letterSpacing: '0.02em',
                        margin: '0 0 0.8rem',
                        lineHeight: 1,
                      }}
                    >
                      {plan.name}
                    </h3>

                    {/* Price Row */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        gap: '0.25rem',
                        marginBottom: '1.25rem',
                      }}
                    >
                      {plan.amount > 0 ? (
                        <>
                          <span style={{ fontSize: '18px', color: '#888888', fontWeight: 600 }}>{currencySymbol}</span>
                          <span
                            style={{
                              fontFamily: "'Barlow Condensed', sans-serif",
                              fontSize: '48px',
                              fontWeight: 900,
                              color: '#ffffff',
                              lineHeight: 1,
                              letterSpacing: '0.02em',
                            }}
                          >
                            {Number(plan.amount).toLocaleString('en-IN')}
                          </span>
                          <span style={{ fontSize: '12px', color: '#888888', marginLeft: '0.25rem' }}>
                            /{plan.duration_months} mo{plan.duration_months > 1 ? 's' : ''}
                          </span>
                        </>
                      ) : (
                        <span style={{ fontSize: '24px', fontWeight: 700, color: '#ffffff' }}>Custom</span>
                      )}
                    </div>

                    <div style={{ height: '1px', backgroundColor: 'rgba(255, 255, 255, 0.07)', marginBottom: '1.2rem' }} />

                    {/* Feature Checklist */}
                    <ul
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: '0 0 1.5rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.65rem',
                      }}
                    >
                      {(plan.features || []).map((feat, fIdx) => (
                        <li
                          key={fIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            fontSize: '12.5px',
                            color: '#cccccc',
                          }}
                        >
                          <Check size={14} color="#3B7BFF" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* JOIN NOW Button */}
                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan)}
                    style={{
                      width: '100%',
                      padding: '0.85rem',
                      borderRadius: '14px',
                      backgroundColor: isFeatured ? '#3B7BFF' : 'transparent',
                      border: isFeatured ? 'none' : '1px solid rgba(255, 255, 255, 0.14)',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '13px',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      boxShadow: isFeatured ? '0 0 20px rgba(59, 123, 255, 0.5)' : 'none',
                      transition: 'all 0.2s',
                    }}
                  >
                    JOIN NOW
                  </button>
                </motion.div>
              );
            })}
          </div>
          
          <p
            style={{
              textAlign: 'center',
              color: '#666666',
              fontSize: '12px',
              marginTop: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.4rem',
            }}
          >
            <span>🛡</span> Cancel anytime • No hidden registration fees
          </p>
        </div>

        {selectedPlan && (
          <EnquiryModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
