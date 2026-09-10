import React, { useState, useRef } from 'react';
import { Bell, CheckCircle2, AlertCircle, RefreshCw, Receipt, CreditCard, X } from 'lucide-react';
import { formatDate } from '../../lib/dates.js';

export default function MemberNotifications({ notifications = [], onDismiss }) {
  if (!notifications || notifications.length === 0) return null;

  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const getIcon = (type) => {
    switch (type) {
      case 'welcome':
        return <CheckCircle2 size={18} style={{ color: '#10B981', flexShrink: 0, marginTop: 2 }} />;
      case 'renewal_confirmation':
      case 'renewal':
        return <RefreshCw size={18} style={{ color: '#10B981', flexShrink: 0, marginTop: 2 }} />;
      case 'payment':
      case 'payment_reminder':
        return <CreditCard size={18} style={{ color: '#F59E0B', flexShrink: 0, marginTop: 2 }} />;
      case 'expiry_warning':
      case 'expiry':
      case 'expired':
        return <AlertCircle size={18} style={{ color: '#EF4444', flexShrink: 0, marginTop: 2 }} />;
      case 'invoice':
      case 'invoice_generated':
        return <Receipt size={18} style={{ color: '#10B981', flexShrink: 0, marginTop: 2 }} />;
      default:
        return <Bell size={18} style={{ color: '#3B82F6', flexShrink: 0, marginTop: 2 }} />;
    }
  };

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, offsetWidth } = scrollRef.current;
    if (offsetWidth > 0) {
      const idx = Math.round(scrollLeft / (offsetWidth * 0.85));
      setActiveIndex(Math.min(notifications.length - 1, Math.max(0, idx)));
    }
  };

  const scrollToIndex = (idx) => {
    if (!scrollRef.current) return;
    const cardWidth = scrollRef.current.offsetWidth * 0.85;
    scrollRef.current.scrollTo({ left: idx * cardWidth, behavior: 'smooth' });
    setActiveIndex(idx);
  };

  return (
    <div className="member-notifications-container mb-4 animate-rise-1" style={{ width: '100%' }}>
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', padding: '0 2px' }}>
        <span style={{ fontSize: '11px', fontWeight: 800, color: '#3B82F6', letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Bell size={13} /> OFFICIAL NOTIFICATIONS ({notifications.length})
        </span>

        {notifications.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '10px', color: '#8CA0BA', fontWeight: 600 }}>
              {activeIndex + 1} of {notifications.length}
            </span>
            <span style={{ fontSize: '10px', color: '#60A5FA', fontWeight: 600 }}>
              Swipe →
            </span>
          </div>
        )}
      </div>

      {/* Horizontal Carousel Track */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{
          display: 'flex',
          gap: '10px',
          overflowX: 'auto',
          touchAction: 'pan-x',
          WebkitOverflowScrolling: 'touch',
          scrollSnapType: 'x mandatory',
          paddingBottom: '6px',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {notifications.map((notif, idx) => (
          <div
            key={notif.id || idx}
            style={{
              flex: notifications.length > 1 ? '0 0 calc(100% - 24px)' : '1 1 100%',
              minWidth: '260px',
              maxWidth: notifications.length > 1 ? '360px' : '100%',
              scrollSnapAlign: 'start',
              backgroundColor: '#0E1424',
              border: '1px solid rgba(59, 130, 246, 0.20)',
              borderRadius: '14px',
              padding: '12px 14px',
              boxShadow: '0 4px 14px rgba(0, 0, 0, 0.4)',
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              {getIcon(notif.type)}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <strong style={{ fontSize: '13px', color: '#ffffff', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {notif.title}
                  </strong>
                  <span style={{ fontSize: '10.5px', color: '#8CA0BA', fontFamily: 'monospace', flexShrink: 0 }}>
                    {formatDate(notif.created_at)}
                  </span>
                </div>
                <p style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '4px', lineHeight: 1.45, margin: '4px 0 0', wordBreak: 'break-word' }}>
                  {notif.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(notif.id)}
                title="Dismiss notification"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '2px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#EF4444')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
              >
                <X size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Dots when multiple */}
      {notifications.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '5px', marginTop: '4px' }}>
          {notifications.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => scrollToIndex(i)}
              style={{
                width: i === activeIndex ? '16px' : '6px',
                height: '5px',
                borderRadius: '999px',
                backgroundColor: i === activeIndex ? '#3B82F6' : 'rgba(255, 255, 255, 0.2)',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
