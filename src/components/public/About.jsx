import React from 'react';
import { GYM_NAME, GYM_PHILOSOPHY_LABEL, ABOUT_DESCRIPTION } from '../../config/gym.config.js';

export default function About() {
  return (
    <section className="about-section" id="about">
      <div className="about-container">
        <span className="eyebrow">{GYM_PHILOSOPHY_LABEL}</span>
        <h2 className="section-title">
          Purposeful training.<br />
          <i className="text-green">Better living.</i>
        </h2>

        <p className="about-description">
          {ABOUT_DESCRIPTION}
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
              <strong>Dedicated Morning &amp; Evening Sessions</strong>
              <p>Train on your terms with structured morning and evening windows accommodating your daily routine.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
