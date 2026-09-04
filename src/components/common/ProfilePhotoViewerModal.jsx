import React, { useEffect } from 'react';
import { X, User } from 'lucide-react';

export default function ProfilePhotoViewerModal({ imageUrl, photoUrl, name, username, onClose }) {
  const resolvedUrl = imageUrl || photoUrl;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!resolvedUrl) return null;

  return (
    <div
      className="lightbox-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Profile Photo Viewer"
    >
      <div className="lightbox-container" onClick={(e) => e.stopPropagation()}>
        {/* Top Header */}
        <div className="lightbox-header">
          <div className="lightbox-title-wrap">
            <h3 className="lightbox-title">{name || 'Member Profile Photo'}</h3>
            {username && <span className="lightbox-username">@{username}</span>}
          </div>
          <button
            type="button"
            className="lightbox-close-btn"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close"
          >
            <X size={24} />
          </button>
        </div>

        {/* Center Image Canvas */}
        <div className="lightbox-image-wrap">
          <img
            src={resolvedUrl}
            alt={name || 'Profile'}
            className="lightbox-img"
          />
        </div>
      </div>
    </div>
  );
}
