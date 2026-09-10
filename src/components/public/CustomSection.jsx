import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import Card3D from '../common/Card3D.jsx';

export default function CustomSection({ section }) {
  if (!section || section.is_active === false) return null;

  const handleButtonClick = (e) => {
    const url = section.button_url || '#memberships';
    if (url.startsWith('#')) {
      e.preventDefault();
      const el = document.getElementById(url.replace('#', ''));
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const hasImage = Boolean(section.image_url);

  return (
    <section className="custom-section-container py-16 px-4 md:px-8 border-t border-line/40 relative overflow-hidden">
      {/* Subtle ambient glow */}
      <div
        className="absolute top-1/2 -left-32 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, #3B82F6 0%, transparent 70%)' }}
      />

      <div className="max-w-6xl mx-auto">
        <div className={`grid grid-cols-1 ${hasImage ? 'lg:grid-cols-12' : ''} gap-10 items-center`}>
          {/* Content Column */}
          <div className={hasImage ? 'lg:col-span-7' : 'max-w-3xl'}>
            <div className="flex items-center gap-2 mb-3">
              <span className="eyebrow text-green tracking-widest font-black uppercase text-xs flex items-center gap-1.5">
                <Sparkles size={13} className="text-green" />
                {section.badge || 'FEATURED'}
              </span>
            </div>

            <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight mb-3">
              {section.title}
            </h2>

            {section.subtitle && (
              <p className="text-base text-orange font-semibold mb-4 tracking-wide">
                {section.subtitle}
              </p>
            )}

            <div className="text-sm md:text-base text-muted leading-relaxed space-y-3 mb-6">
              {section.content?.split('\n').map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {section.secondary_text && (
              <div
                className="p-4 rounded-lg border border-line mb-6"
                style={{ background: 'rgba(255, 255, 255, 0.02)' }}
              >
                <p className="text-xs md:text-sm text-white/90 italic">
                  "{section.secondary_text}"
                </p>
              </div>
            )}

            {section.button_text && (
              <div className="pt-2">
                <a
                  href={section.button_url || '#memberships'}
                  onClick={handleButtonClick}
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <span>{section.button_text}</span>
                  <ArrowRight size={16} />
                </a>
              </div>
            )}
          </div>

          {/* Visual Image Column */}
          {hasImage && (
            <div className="lg:col-span-5">
              <Card3D maxTilt={6} className="w-full">
                <div className="image-container relative rounded-2xl overflow-hidden border border-line shadow-2xl bg-black/60 group" style={{ width: '100%', height: '320px', overflow: 'hidden', borderRadius: '16px' }}>
                  <img
                    src={section.image_url}
                    alt={section.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                </div>
              </Card3D>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
