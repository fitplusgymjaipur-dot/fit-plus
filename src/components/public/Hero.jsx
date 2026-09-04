import React, { useState, useEffect } from 'react';
import { ArrowRight, Flame } from 'lucide-react';
import Card3D from '../common/Card3D';
import { GymStore } from '../../lib/storage.js';

export default function Hero({ navigate }) {
  const [todayHours, setTodayHours] = useState(() => GymStore.getTodayOperatingHours());

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setTodayHours(GymStore.getTodayOperatingHours());
    });
    return unsubscribe;
  }, []);

  const scrollToMemberships = () => {
    const el = document.getElementById('memberships');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero-section" id="home">
      <div className="hero-content">
        <div className="hero-copy">
          <span className="eyebrow">EST. FOR EVERYDAY ATHLETES</span>
          <h1 className="hero-heading">
            BUILD A BODY<br />
            <i className="text-green">THAT SHOWS UP.</i>
          </h1>
          <p className="hero-subtext">
            A considered training space for strength, momentum, and the habits that change everything.
            Disciplined floor, personal guidance, and streak-driven member evolution.
          </p>
          
          <div className="hero-cta-group">
            <button className="btn-primary" onClick={scrollToMemberships}>
              View Memberships <ArrowRight size={18} />
            </button>
            <button className="btn-ghost" onClick={() => navigate('login')}>
              Member Login
            </button>
          </div>

          <div className="hero-badge">
            {todayHours.isClosed ? (
              <>
                <span
                  className="live-dot"
                  style={{ background: '#ff4444', boxShadow: '0 0 10px rgba(255, 68, 68, 0.6)' }}
                />
                <span className="text-red-300 font-semibold">
                  {todayHours.dayName.toUpperCase()} — CLOSED / HOLIDAY
                </span>
              </>
            ) : (
              <>
                <span className="live-dot" />
                <span>
                  OPENS TODAY · {todayHours.morningText} | {todayHours.eveningText}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="hero-visual">
          <Card3D maxTilt={7} className="hero-card-tilt">
            <div className="hero-image-frame">
              <img
                src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=85"
                alt="Fit Plus Gym Floor"
                className="hero-main-img"
              />
              <div className="hero-float-card">
                <div className="float-icon-wrap">
                  <Flame className="text-orange" size={20} />
                </div>
                <div>
                  <strong>Find Your Rhythm</strong>
                  <small>Built one focused day at a time</small>
                </div>
              </div>
            </div>
          </Card3D>
        </div>
      </div>
    </section>
  );
}
