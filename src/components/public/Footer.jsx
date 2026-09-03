import React from 'react';
import { Dumbbell } from 'lucide-react';

export default function Footer({ navigate }) {
  return (
    <footer className="footer-container">
      <div className="footer-inner">
        <div className="footer-brand" onClick={() => navigate('public')}>
          <Dumbbell className="text-green" size={24} />
          <span>FIT <em className="text-green">PLUS</em></span>
        </div>

        <p className="footer-copy">
          Train with purpose. Built for everyday athletes. © {new Date().getFullYear()} Fit Plus. All rights reserved.
        </p>

        <div className="footer-links">
          <button className="footer-admin-link" onClick={() => navigate('admin')}>
            Admin Portal →
          </button>
        </div>
      </div>
    </footer>
  );
}
