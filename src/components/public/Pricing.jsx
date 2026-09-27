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
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 7, 17, 0.92)',
            zIndex: 10000,
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        />

        {/* Bottom Sheet */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '500px',
            maxHeight: '92vh',
            background: 'var(--bg-card, #0E1424)',
            borderRadius: '20px 20px 0 0',
            border: '1px solid var(--border-bright, rgba(59, 130, 246, 0.25))',
            overflowY: 'auto',
            zIndex: 10001,
            padding: '0 0 83px',
            boxShadow: '0 -20px 40px rgba(0, 0, 0, 0.8)',
          }}
        >
          {/* Drag handle */}
          <div
            style={{
              width: 40,
              height: 4,
              background: 'var(--border-bright, rgba(59, 130, 246, 0.35))',
              borderRadius: 2,
              margin: '12px auto 0',
            }}
          />

          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plans"
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: 'var(--bg-surface, #080C16)',
              border: '1px solid var(--border-dim, rgba(59, 130, 246, 0.15))',
              color: 'var(--text-primary, #F0F6FC)',
              fontSize: 20,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
              transition: 'all 0.2s',
            }}
          >
            <X size={18} />
          </button>

          {/* FIT PLUS VIP badge & Header */}
          <div style={{ textAlign: 'center', padding: '20px 20px 0' }}>
            <span
              style={{
                background: 'var(--blue, #3B82F6)',
                color: 'white',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 1,
                padding: '4px 12px',
                borderRadius: 20,
                display: 'inline-block',
              }}
            >
              {gymName} VIP
            </span>
            <h2
              style={{
                fontFamily: "'Barlow Condensed', sans-serif",
                fontSize: 40,
                fontWeight: 900,
                textTransform: 'uppercase',
                margin: '8px 0 4px',
                letterSpacing: -0.5,
                color: 'var(--text-primary, #F0F6FC)',
                lineHeight: 1.1,
              }}
            >
              MEMBERSHIP PLANS
            </h2>
            <p style={{ color: 'var(--text-secondary, #8CA0BA)', fontSize: 14, margin: 0 }}>
              Choose your journey
            </p>
          </div>

          {/* Plans — stacked vertically on mobile, each full width */}
          <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {plans.map((plan, idx) => {
              const isFeatured = Boolean(plan.featured) || plan.duration_months === 3 || plan.name.includes('3 MONTH');
              return (
                <div
                  key={plan.id || idx}
                  style={{
                    background: 'var(--bg-surface, #080C16)',
                    border: `1px solid ${isFeatured ? 'var(--blue, #3B82F6)' : 'var(--border-dim, rgba(59, 130, 246, 0.15))'}`,
                    borderRadius: 16,
                    padding: '20px',
                    position: 'relative',
                    boxShadow: isFeatured ? '0 0 20px rgba(59, 130, 246, 0.2)' : 'none',
                  }}
                >
                  {isFeatured && (
                    <span
                      style={{
                        position: 'absolute',
                        top: -10,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        background: 'var(--blue, #3B82F6)',
                        color: 'white',
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: 1,
                        padding: '3px 10px',
                        borderRadius: 10,
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {plan.tag || 'MOST POPULAR'}
                    </span>
                  )}

                  <p
                    style={{
                      color: 'var(--text-muted, #5B6E8A)',
                      fontSize: 11,
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      margin: '0 0 4px',
                    }}
                  >
                    {plan.tag || 'BEST FOR ATHLETES'}
                  </p>

                  <h3
                    style={{
                      fontFamily: "'Barlow Condensed', sans-serif",
                      fontSize: 28,
                      fontWeight: 900,
                      textTransform: 'uppercase',
                      margin: '0 0 8px',
                      color: 'var(--text-primary, #F0F6FC)',
                    }}
                  >
                    {plan.name}
                  </h3>

                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 16 }}>
                    {Number(plan.amount || 0) === 0 ? (
                      <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--blue, #3B82F6)', lineHeight: 1.4 }}>
                        Custom Pricing
                      </span>
                    ) : (
                      <>
                        <span style={{ color: 'var(--text-secondary, #8CA0BA)', fontSize: 16 }}>{currencySymbol}</span>
                        <span style={{ fontSize: 36, fontWeight: 800, color: 'var(--text-primary, #F0F6FC)', lineHeight: 1 }}>
                          {Number(plan.amount || 0).toLocaleString('en-IN')}
                        </span>
                        <span style={{ color: 'var(--text-secondary, #8CA0BA)', fontSize: 13 }}>
                          /{plan.duration_months || 1} mo{(plan.duration_months || 1) > 1 ? 's' : ''}
                        </span>
                      </>
                    )}
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-dim, rgba(59, 130, 246, 0.15))', paddingTop: 14, marginBottom: 16 }}>
                    {(plan.features || []).map((f, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <Check size={14} color="var(--blue, #3B82F6)" strokeWidth={2.5} style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: 13, color: 'var(--text-secondary, #8CA0BA)' }}>{f}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPlan(plan)}
                    style={{
                      width: '100%',
                      height: 48,
                      background: isFeatured ? 'var(--blue, #3B82F6)' : 'transparent',
                      border: `1px solid ${isFeatured ? 'var(--blue, #3B82F6)' : 'var(--border-bright, rgba(59, 130, 246, 0.35))'}`,
                      color: 'white',
                      borderRadius: 10,
                      fontWeight: 700,
                      fontSize: 14,
                      letterSpacing: 0.5,
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {isFeatured ? 'JOIN NOW' : 'ENQUIRE NOW'}
                  </button>
                </div>
              );
            })}
          </div>

          <p
            style={{
              textAlign: 'center',
              color: 'var(--text-muted, #5B6E8A)',
              fontSize: 12,
              marginTop: '4px',
              padding: '0 16px',
            }}
          >
            🛡 Cancel anytime • No hidden registration fees
          </p>
        </motion.div>

        {selectedPlan && (
          <EnquiryModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
        )}
      </div>
    </AnimatePresence>
  );
}
