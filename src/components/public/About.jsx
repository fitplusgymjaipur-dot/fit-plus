import React from 'react';

export default function About() {
  return (
    <section className="about-section" id="about">
      <div className="about-container">
        <span className="eyebrow">THE FIT PLUS PHILOSOPHY</span>
        <h2 className="section-title">
          Purposeful training.<br />
          <i className="text-green">Better living.</i>
        </h2>
        
        <p className="about-description">
          Fit Plus is a focused, welcoming fitness space engineered for people who want to train well and stay consistent.
          Our training floor is intentionally equipped for serious strength progression, cardiovascular stamina, and
          sustainable fitness habits. No gimmicks, no chaotic overcrowding — just pure, disciplined momentum.
        </p>

        <div className="about-features-grid">
          <div className="about-feature-item">
            <span className="feature-marker">✦</span>
            <div>
              <strong>Premium Heavy-Iron Floor</strong>
              <p>Calibrated free weights, power cages, and ergonomic isolation machines.</p>
            </div>
          </div>

          <div className="about-feature-item">
            <span className="feature-marker">✦</span>
            <div>
              <strong>Attentive Floor Guidance</strong>
              <p>Qualified trainers present to assist form, technique, and routine design.</p>
            </div>
          </div>

          <div className="about-feature-item">
            <span className="feature-marker">✦</span>
            <div>
              <strong>Dedicated Morning & Evening Sessions</strong>
              <p>Train on your terms with structured morning and evening windows accommodating your daily routine.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
