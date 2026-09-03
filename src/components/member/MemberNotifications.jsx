import React from 'react';
import { Bell, CheckCircle2, AlertCircle, RefreshCw, Receipt, CreditCard, X } from 'lucide-react';
import { formatDate } from '../../lib/dates';
import { GymStore } from '../../lib/storage';

export default function MemberNotifications({ notifications = [], onDismiss }) {
  if (!notifications || notifications.length === 0) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'welcome':
        return <CheckCircle2 size={18} className="text-green flex-shrink-0 mt-0.5" />;
      case 'renewal_confirmation':
      case 'renewal':
        return <RefreshCw size={18} className="text-green flex-shrink-0 mt-0.5" />;
      case 'payment':
      case 'payment_reminder':
        return <CreditCard size={18} className="text-orange flex-shrink-0 mt-0.5" />;
      case 'expiry_warning':
      case 'expiry':
      case 'expired':
        return <AlertCircle size={18} className="text-red flex-shrink-0 mt-0.5" />;
      case 'invoice':
      case 'invoice_generated':
        return <Receipt size={18} className="text-green flex-shrink-0 mt-0.5" />;
      default:
        return <Bell size={18} className="text-green flex-shrink-0 mt-0.5" />;
    }
  };

  return (
    <div className="member-notifications-container mb-4 animate-rise-1">
      <div className="flex items-center justify-between mb-2">
        <span className="eyebrow text-green flex items-center gap-1.5">
          <Bell size={13} /> OFFICIAL GYM NOTIFICATIONS ({notifications.length})
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {notifications.map((notif) => (
          <div key={notif.id} className="member-notification-item">
            <div className="flex items-start gap-3">
              {getIcon(notif.type)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-white font-bold">{notif.title}</strong>
                  <span className="text-xs text-muted font-mono">{formatDate(notif.created_at)}</span>
                </div>
                <p className="text-xs text-dark-muted mt-0.5 leading-relaxed">{notif.message}</p>
              </div>
              <button
                type="button"
                className="btn-notification-dismiss"
                onClick={() => onDismiss(notif.id)}
                title="Dismiss"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
