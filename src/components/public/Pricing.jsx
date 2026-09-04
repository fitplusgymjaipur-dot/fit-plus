import React, { useState, useEffect } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import Card3D from '../common/Card3D.jsx';
import EnquiryModal from './EnquiryModal.jsx';

export default function Pricing() {
  const [plans, setPlans] = useState(() => GymStore.getPlans());
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [currencySymbol, setCurrencySymbol] = useState(() => GymStore.getSettings().currency || '₹');

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setPlans(GymStore.getPlans());
      setCurrencySymbol(GymStore.getSettings().currency || '₹');
    });
    return unsubscribe;
  }, []);

  return (
    <section className="pricing-section" id="memberships">
      <div className="pricing-header">
        <span className="eyebrow">MEMBERSHIP ARCHITECTURE</span>
        <h2 className="section-title">
          Choose your <i className="text-green">commitment.</i>
        </h2>
        <p className="pricing-subtitle">
          Transparent pricing. No hidden registration fees. Every membership includes complete training floor access.
        </p>
      </div>

      <div className="pricing-grid">
        {plans.map((plan, idx) => {
          const isFeatured = Boolean(plan.featured) || plan.duration_months === 3 || plan.name.includes('3 MONTH');
          return (
            <Card3D key={plan.id || idx} maxTilt={8} className="pricing-card-3d">
              <article className={`pricing-card ${isFeatured ? 'pricing-card-featured' : ''}`}>
                <div className="plan-tag">
                  {plan.tag || (isFeatured ? 'MOST POPULAR' : 'Best for everyday athletes')}
                </div>

                <h3 className="plan-name">{plan.name}</h3>

                <div className="plan-price-block">
                  {plan.amount > 0 ? (
                    <>
                      <span className="plan-currency">{currencySymbol}</span>
                      <strong className="plan-amount">{Number(plan.amount).toLocaleString('en-IN')}</strong>
                      <span className="plan-period">/ {plan.duration_months} Month{plan.duration_months > 1 ? 's' : ''}</span>
                    </>
                  ) : (
                    <strong className="plan-amount-custom">Custom Pricing</strong>
                  )}
                </div>

                <p className="plan-description">
                  {plan.description || (plan.amount > 0
                    ? `Ideal for consistent momentum over ${plan.duration_months * 30} days.`
                    : 'Tailored specifically around your timeline, conditioning targets, and schedule.')}
                </p>

                <hr className="plan-divider" />

                <ul className="plan-features">
                  {(plan.features || []).map((feat, fIdx) => (
                    <li key={fIdx}>
                      <Check size={16} className="plan-check-icon" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  className={isFeatured ? 'btn-primary w-full' : 'btn-ghost w-full'}
                  onClick={() => setSelectedPlan(plan)}
                >
                  Enquire Now <ArrowRight size={16} />
                </button>
              </article>
            </Card3D>
          );
        })}
      </div>

      {selectedPlan && (
        <EnquiryModal
          plan={selectedPlan}
          onClose={() => setSelectedPlan(null)}
        />
      )}
    </section>
  );
}
