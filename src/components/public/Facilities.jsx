import React from 'react';
import { Dumbbell, Activity, UserRound, Lock, Clock3, ShieldCheck, ChevronRight } from 'lucide-react';
import Card3D from '../common/Card3D';

const facilities = [
  {
    icon: Dumbbell,
    title: 'Strength Built Here',
    description: 'A comprehensive free-weight, barbell, and resistance training floor designed for serious progressive overload.'
  },
  {
    icon: Activity,
    title: 'Cardio Elevated',
    description: 'High-grade commercial treadmills, rowers, and air bikes arranged with ample space to breathe and push hard.'
  },
  {
    icon: UserRound,
    title: 'Coaching That Listens',
    description: 'Structured personal guidance calibrated around your starting baseline, mobility, and long-term targets.'
  },
  {
    icon: Lock,
    title: 'A Smoother Routine',
    description: 'Private secure lockers, clean changing facilities, and an environment that genuinely respects your daily schedule.'
  },
  {
    icon: Clock3,
    title: 'Hours That Work For You',
    description: 'Open Monday through Saturday from 5:30 AM to 10:30 PM, accommodating early risers and late workers alike.'
  },
  {
    icon: ShieldCheck,
    title: 'Progress Protected',
    description: 'Integrated member streak tracking, rest-day safety protocols, and 18-month milestone achievements.'
  }
];

export default function Facilities() {
  return (
    <section className="facilities-section" id="facilities">
      <div className="section-header">
        <div>
          <span className="eyebrow">DESIGNED TO MOVE</span>
          <h2 className="section-title">
            Everything you need.<br />
            <i className="text-green">Nothing you don’t.</i>
          </h2>
        </div>
      </div>

      <div className="facilities-grid">
        {facilities.map((fac, idx) => {
          const Icon = fac.icon;
          return (
            <Card3D key={idx} maxTilt={8} className="facility-card-3d">
              <article className="facility-card">
                <div className="facility-icon-wrap">
                  <Icon size={28} className="text-green" />
                </div>
                <h3 className="facility-title">{fac.title}</h3>
                <p className="facility-text">{fac.description}</p>
                <div className="facility-footer">
                  <span className="facility-arrow">
                    <ChevronRight size={18} />
                  </span>
                </div>
              </article>
            </Card3D>
          );
        })}
      </div>
    </section>
  );
}
