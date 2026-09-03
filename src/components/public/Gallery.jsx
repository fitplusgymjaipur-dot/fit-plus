import React from 'react';

const galleryImages = [
  {
    url: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=1200&q=85',
    title: 'Precision Free Weights',
    span: 'col-span-2'
  },
  {
    url: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1000&q=85',
    title: 'Conditioning Rig',
    span: 'col-span-1'
  },
  {
    url: 'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&w=1000&q=85',
    title: 'High-Power Cardio',
    span: 'col-span-1'
  },
  {
    url: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=1200&q=85',
    title: 'Dedicated Barbell Floor',
    span: 'col-span-2'
  }
];

export default function Gallery() {
  return (
    <section className="gallery-section" id="gallery">
      <div className="gallery-header">
        <span className="eyebrow">THE TRAINING SPACE</span>
        <h2 className="section-title">
          Engineered for the<br />
          <i className="text-green">work that matters.</i>
        </h2>
      </div>

      <div className="gallery-grid">
        {galleryImages.map((img, idx) => (
          <div key={idx} className={`gallery-item ${img.span}`}>
            <img src={img.url} alt={img.title} loading="lazy" />
            <div className="gallery-caption">
              <span>{img.title}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
