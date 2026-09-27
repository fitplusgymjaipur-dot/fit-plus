import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Check, ArrowRight } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import EnquiryModal from './EnquiryModal.jsx';

export default function InlinePlans({ onOpenPlans }) {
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

  const visiblePlans = (plans || [])
    .filter((p) => p.is_active !== false)
    .sort((a, b) => (a.price || 0) - (b.price || 0))
    .slice(0, 6);

  if (visiblePlans.length === 0) return null;

  return (
    <section
      id="memberships"
      style={{
        padding: '3.5rem 0 3rem',
        backgroundColor: '#040711',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div style={{ padding: '0 1.25rem', marginBottom: '1.5rem', textAlign: 'center' }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          {/* Centered FIT PLUS VIP Pill (Screenshot 1) */}
          <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: '0.6rem' }}>
            <span
              style={{
                backgroundColor: 'rgba(59, 130, 246, 0.12)',
                border: '1px solid rgba(59, 130, 246, 0.3)',
                color: '#60A5FA',
                fontSize: '10.5px',
                fontWeight: 800,
                padding: '4px 12px',
                borderRadius: '999px',
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
              }}
            >
              FIT PLUS VIP
            </span>
          </div>

          <h2
            style={{
              fontFamily: "'Barlow Condensed', sans-serif",
              fontSize: 'clamp(2rem, 7vw, 2.6rem)',
              fontWeight: 900,
              color: '#ffffff',
              textTransform: 'uppercase',
              lineHeight: 1,
              letterSpacing: '0.02em',
              margin: '0 0 0.4rem',
            }}
          >
            MEMBERSHIP PLANS
          </h2>
          <p
            style={{
              fontSize: '13px',
              color: '#8CA0BA',
              fontWeight: 500,
              letterSpacing: '0.02em',
              margin: 0,
            }}
          >
            Choose your journey
          </p>
        </motion.div>
      </div>

      <div
        style={{
          overflowX: 'auto',
          display: 'flex',
          gap: '1rem',
          paddingLeft: '1.25rem',
          paddingRight: '1.25rem',
          paddingBottom: '1rem',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {visiblePlans.map((plan, i) => {
          const isPopular = plan.is_popular || plan.popular || i === 1;
          const planTag = isPopular
            ? 'MOST POPULAR'
            : (plan.tag || 'BEST FOR EVERYDAY ATHLETES');

          return (
            <motion.div
              key={plan.id || i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              style={{
                minWidth: '240px',
                maxWidth: '280px',
                borderRadius: '20px',
                backgroundColor: '#0E1424',
                border: isPopular
                  ? '1.5px solid #3B82F6'
                  : '1px solid rgba(59, 130, 246, 0.14)',
                padding: '1.5rem',
                display: 'flex',
                flexDirection: 'column',
                flexShrink: 0,
                position: 'relative',
                overflow: 'hidden',
                boxShadow: isPopular
                  ? '0 0 30px rgba(59, 130, 246, 0.22), 0 10px 25px rgba(0,0,0,0.5)'
                  : '0 4px 20px rgba(0,0,0,0.4)',
              }}
            >
              {/* Card Top Category Tag */}
              <div
                style={{
                  fontSize: '9.5px',
                  fontWeight: 800,
                  color: isPopular ? '#60A5FA' : '#8CA0BA',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  marginBottom: '0.6rem',
                }}
              >
                {planTag}
              </div>

              {/* Plan Name */}
              <div
                style={{
                  fontFamily: "'Barlow Condensed', sans-serif",
                  fontSize: '22px',
                  fontWeight: 900,
                  color: '#ffffff',
                  textTransform: 'uppercase',
                  letterSpacing: '0.02em',
                  marginBottom: '0.5rem',
                  lineHeight: 1.1,
                }}
              >
                {plan.name}
              </div>

              {/* Price Row */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '0.85rem' }}>
                {Number(plan.amount || 0) === 0 ? (
                  <span style={{ fontSize: '20px', fontWeight: 800, color: '#60A5FA', letterSpacing: '0.02em', lineHeight: 1.4 }}>
                    Custom Pricing
                  </span>
                ) : (
                  <>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#ffffff' }}>{currencySymbol}</span>
                    <span style={{ fontSize: '28px', fontWeight: 900, color: '#ffffff', lineHeight: 1 }}>
                      {Number(plan.amount).toLocaleString('en-IN')}
                    </span>
                    <span style={{ fontSize: '12px', color: '#8CA0BA', fontWeight: 500 }}>
                      /{plan.duration_months || 1} mo{(plan.duration_months || 1) > 1 ? 's' : ''}
                    </span>
                  </>
                )}
              </div>

              {/* Divider Line (Screenshot 1) */}
              <div
                style={{
                  height: '1px',
                  backgroundColor: 'rgba(59, 130, 246, 0.12)',
                  marginBottom: '1rem',
                }}
              />

              {/* Features List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1.5rem', flex: 1 }}>
                {(plan.features && plan.features.length > 0 ? plan.features : [
                  'Full gym access',
                  'Trainer floor support',
                  'Locker facility included'
                ]).slice(0, 4).map((feat, fi) => (
                  <div
                    key={fi}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      fontSize: '12px',
                      color: '#CBD5E1',
                      fontWeight: 500,
                    }}
                  >
                    <Check size={14} color="#3B82F6" strokeWidth={2.5} />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              {/* JOIN NOW / ENQUIRE NOW Button */}
              <button
                type="button"
                onClick={() => setSelectedPlan(plan)}
                style={{
                  width: '100%',
                  padding: '0.85rem 1rem',
                  minHeight: '46px',
                  borderRadius: '12px',
                  backgroundColor: isPopular ? '#3B82F6' : 'rgba(59, 130, 246, 0.1)',
                  color: isPopular ? '#ffffff' : '#CBD5E1',
                  border: isPopular ? 'none' : '1px solid rgba(59, 130, 246, 0.25)',
                  fontSize: '13px',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  boxShadow: isPopular ? '0 4px 15px rgba(59, 130, 246, 0.4)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                {isPopular ? 'JOIN NOW' : 'ENQUIRE NOW'}
              </button>
            </motion.div>
          );
        })}
      </div>

      {selectedPlan && (
        <EnquiryModal plan={selectedPlan} onClose={() => setSelectedPlan(null)} />
      )}
    </section>
  );
}
