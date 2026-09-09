import React, { useState } from 'react';
import { GymStore } from '../../lib/storage.js';
import { PageHeader, EmptyState } from './AdminCommon.jsx';
import CollectPaymentModal from './CollectPaymentModal.jsx';

export default function AdminPendingPayments({ onSelectMember }) {
  const [pendingList, setPendingList] = useState(() => GymStore.getPendingPayments());
  const [activeCollectItem, setActiveCollectItem] = useState(null);

  const reload = () => {
    setPendingList(GymStore.getPendingPayments());
  };

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader title="Pending Dues" count={pendingList.length} />

      <div style={{ padding: '0 16px' }}>
        {pendingList.length > 0 ? (
          pendingList.map((item) => {
            const { membership, member } = item;
            const total = Number(membership.final_amount || membership.amount_snapshot || 0);
            const paid = Number(membership.paid_amount || 0);
            const balance = Number(membership.balance_amount || (total - paid));
            const cleanMobile = (member.mobile || '').replace(/\D/g, '');
            const initials = (member.full_name || 'Member')
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            const waMsg = encodeURIComponent(
              `Hi ${member.full_name}, you have a pending balance of ₹${balance.toLocaleString('en-IN')} for your FIT PLUS membership. Please clear the dues at your earliest convenience. Thank you!`
            );

            return (
              <div
                key={membership.id}
                className="section-card"
                style={{ borderColor: 'rgba(245,158,11,0.25)' }}
              >
                {/* Header: avatar + name + plan + partial badge */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      flexShrink: 0,
                      background: 'rgba(245,158,11,0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 14,
                      fontWeight: 700,
                      color: '#F59E0B',
                    }}
                  >
                    {initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        color: '#F0F6FC',
                      }}
                    >
                      {member.full_name}
                    </div>
                    <div style={{ fontSize: 11, color: '#5B6E8A', marginTop: 2 }}>
                      {membership.plan_name_snapshot}
                    </div>
                  </div>
                  <span
                    style={{
                      flexShrink: 0,
                      fontSize: 10,
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: 'rgba(245,158,11,0.15)',
                      color: '#F59E0B',
                      letterSpacing: 0.5,
                    }}
                  >
                    PARTIAL
                  </span>
                </div>

                {/* Amount breakdown: 3 columns */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                  <div style={{ textAlign: 'center', background: '#080C16', borderRadius: 8, padding: '8px 4px' }}>
                    <div className="field-label">Total</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#F0F6FC' }}>
                      ₹{total.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', background: '#080C16', borderRadius: 8, padding: '8px 4px' }}>
                    <div className="field-label">Paid</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#10B981' }}>
                      ₹{paid.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center', background: '#080C16', borderRadius: 8, padding: '8px 4px' }}>
                    <div className="field-label">Balance</div>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#F59E0B' }}>
                      ₹{balance.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

                {/* Action buttons */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="action-btn btn-primary"
                    style={{ flex: 1, height: 44 }}
                    onClick={() => setActiveCollectItem(item)}
                  >
                    Record Payment
                  </button>
                  <a
                    href={`https://wa.me/91${cleanMobile}?text=${waMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-btn btn-whatsapp"
                    style={{ flex: 1, height: 44 }}
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="✅"
            title="No Pending Dues"
            subtitle="All members are fully paid"
          />
        )}
      </div>

      {/* Collect Payment Modal */}
      {activeCollectItem && (
        <CollectPaymentModal
          pendingItem={activeCollectItem}
          onSuccess={() => {
            reload();
            setActiveCollectItem(null);
          }}
          onClose={() => setActiveCollectItem(null)}
        />
      )}
    </div>
  );
}
