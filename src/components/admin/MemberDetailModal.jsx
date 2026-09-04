import React, { useState, useEffect, useRef } from 'react';
import { X, Phone, MessageCircle, Calendar, ReceiptText, Activity, RefreshCw, CreditCard, Camera, Image, Loader2, User } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';
import { formatDate, getDaysRemaining, getMembershipStatus } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { calculateStreak } from '../../lib/streak.js';
import { buildGeneralWhatsAppUrl } from '../../lib/whatsapp.js';
import InvoiceModal from '../modals/InvoiceModal.jsx';
import ProfilePhotoViewerModal from '../common/ProfilePhotoViewerModal.jsx';
import { compressAndResizeImage } from '../../lib/image.js';

export default function MemberDetailModal({ member, onRenewClick, onClose }) {
  const [activeTab, setActiveTab] = useState('overview'); // overview, history, attendance, invoices, payments
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Profile Photo State
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(member?.avatar_url || null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showPhotoViewer, setShowPhotoViewer] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    setCurrentAvatarUrl(member?.avatar_url || null);
  }, [member?.avatar_url]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !selectedInvoice && !showPhotoViewer) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, selectedInvoice, showPhotoViewer]);

  if (!member) return null;

  const currentMembership = GymStore.getCurrentMembershipForUser(member.id);
  const membershipHistory = GymStore.getUserMemberships(member.id);
  const userInvoices = GymStore.getUserInvoices(member.id);
  const userPayments = GymStore.getUserPayments(member.id);
  const attendanceLogs = GymStore.getUserAttendance(member.id);
  const streak = calculateStreak(attendanceLogs);

  const daysRemaining = currentMembership ? getDaysRemaining(currentMembership.end_date) : 0;
  const status = currentMembership ? getMembershipStatus(currentMembership.end_date) : 'none';

  const handlePhotoChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      setUploadingPhoto(true);
      setPhotoError('');
      const { dataUrl } = await compressAndResizeImage(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.85 });

      const uploadRes = await fetch('/api/admin/cms?type=upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: dataUrl,
          folder: 'member-avatars',
          fileName: `${member.username || member.id}-${Date.now()}.jpg`,
          contentType: 'image/jpeg'
        })
      });
      const uploadJson = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok || !uploadJson.success || !uploadJson.url) {
        throw new Error(uploadJson.error || 'Failed to upload photo to storage.');
      }

      const newUrl = uploadJson.url;

      // Update Supabase and local GymStore atomically
      await GymStore.updateMemberProfile(member.id, { avatar_url: newUrl });
      setCurrentAvatarUrl(newUrl);
    } catch (err) {
      setPhotoError(err.message || 'Failed to update member photo.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-card-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-detail-head">
          <div className="detail-member-identity flex items-start gap-3">
            <div className="relative group">
              <div 
                className={`avatar-circle-lg ${currentAvatarUrl ? 'cursor-pointer hover:ring-2 hover:ring-primary transition-all overflow-hidden' : ''}`}
                onClick={() => currentAvatarUrl && setShowPhotoViewer(true)}
                title={currentAvatarUrl ? "Click to view full photo" : "No photo uploaded"}
              >
                {currentAvatarUrl ? (
                  <img 
                    src={currentAvatarUrl} 
                    alt={member.full_name} 
                    className="w-full h-full object-cover" 
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  member.full_name.charAt(0).toUpperCase()
                )}
              </div>
              {uploadingPhoto && (
                <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center text-white">
                  <Loader2 size={18} className="animate-spin" />
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="modal-title mb-0">{member.full_name}</h2>
              </div>
              <div className="detail-meta-line">
                <span>@{member.username}</span> · <span>{member.mobile}</span> ·{' '}
                <span className="text-muted">Joined {formatDate(member.created_at)}</span>
              </div>

              {/* Admin Photo Controls */}
              <div className="mt-2 flex items-center gap-2 flex-wrap text-xs">
                <input
                  type="file"
                  ref={galleryInputRef}
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                <input
                  type="file"
                  ref={cameraInputRef}
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn-ghost-sm py-1 px-2 text-xs flex items-center gap-1"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  title="Upload / Change Photo from Gallery"
                >
                  <Image size={13} /> {currentAvatarUrl ? 'Change Photo' : 'Add Photo'}
                </button>
                <button
                  type="button"
                  className="btn-ghost-sm py-1 px-2 text-xs flex items-center gap-1"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  title="Take Photo with Device Camera"
                >
                  <Camera size={13} /> Camera
                </button>
                {currentAvatarUrl && (
                  <button
                    type="button"
                    className="btn-ghost-sm py-1 px-2 text-xs text-primary"
                    onClick={() => setShowPhotoViewer(true)}
                  >
                    View Full
                  </button>
                )}
              </div>
              {photoError && <p className="text-xs text-red-500 mt-1">{photoError}</p>}
            </div>
          </div>

          <div className="modal-header-actions">
            <a
              href={`tel:${member.mobile}`}
              className="btn-ghost-sm"
              title="Call Member"
            >
              <Phone size={14} /> Call
            </a>
            <a
              href={`https://wa.me/${member.mobile.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${member.full_name}, this is Fit Plus Gym.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost-sm text-green flex items-center gap-1"
              onClick={() => {
                GymStore.sendMemberSplashMessage({
                  userId: member.id,
                  type: 'owner_message',
                  title: 'Message from Fit Plus Gym',
                  message: `Hi ${member.full_name}, this is Fit Plus Gym. We hope your training is going strong!`
                });
              }}
              title="SEND TO WHATSAPP"
            >
              <MessageCircle size={14} /> SEND TO WHATSAPP
            </a>
            <button
              className="btn-primary-sm"
              onClick={() => { onClose(); onRenewClick(member); }}
            >
              <RefreshCw size={14} /> Renew Plan
            </button>
            <button
              className="modal-close-btn ml-2"
              onClick={onClose}
              title="Close (X)"
              aria-label="Close Modal"
            >
              <X size={22} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="detail-tabs-bar">
          <button
            className={`detail-tab ${activeTab === 'overview' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview & Plan
          </button>
          <button
            className={`detail-tab ${activeTab === 'history' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            Membership History ({membershipHistory.length})
          </button>
          <button
            className={`detail-tab ${activeTab === 'payments' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            Payments ({userPayments.length})
          </button>
          <button
            className={`detail-tab ${activeTab === 'attendance' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('attendance')}
          >
            Attendance Logs ({attendanceLogs.length})
          </button>
          <button
            className={`detail-tab ${activeTab === 'invoices' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('invoices')}
          >
            Invoices ({userInvoices.length})
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="detail-tab-content">
            <div className="detail-cards-grid">
              {/* Active Plan & Financials Box */}
              <div className="admin-detail-box">
                <span className="eyebrow">CURRENT MEMBERSHIP & FINANCIALS</span>
                {currentMembership ? (
                  <>
                    <div className="flex justify-between items-center mt-2">
                      <h3 className="text-xl font-bold">{currentMembership.plan_name_snapshot}</h3>
                      <span className={`status-pill pill-${status}`}>
                        {status.toUpperCase()}
                      </span>
                    </div>

                    <div className="mt-3 text-sm space-y-1.5">
                      <div className="flex justify-between">
                        <span className="text-muted">Original Base:</span>
                        <strong className="font-mono">{formatCurrency(currentMembership.original_amount || currentMembership.final_amount || currentMembership.amount_snapshot)}</strong>
                      </div>
                      {Number(currentMembership.discount_amount) > 0 && (
                        <div className="flex justify-between text-green">
                          <span>Discount Applied:</span>
                          <strong className="font-mono">- {formatCurrency(currentMembership.discount_amount)}</strong>
                        </div>
                      )}
                      <div className="flex justify-between font-bold border-t pt-1">
                        <span>Final Amount:</span>
                        <strong className="font-mono">{formatCurrency(currentMembership.final_amount || currentMembership.amount_snapshot)}</strong>
                      </div>
                      <div className="flex justify-between text-green font-bold">
                        <span>Amount Paid:</span>
                        <strong className="font-mono">{formatCurrency(currentMembership.paid_amount ?? (currentMembership.final_amount || currentMembership.amount_snapshot))}</strong>
                      </div>
                      <div className="flex justify-between font-bold">
                        <span>Balance Due:</span>
                        <strong className={Number(currentMembership.balance_amount) > 0 ? 'text-orange font-mono' : 'text-green font-mono'}>
                          {Number(currentMembership.balance_amount) > 0 ? formatCurrency(currentMembership.balance_amount) : '₹0 (Settled)'}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Payment Status:</span>
                        <span className={`status-pill pill-${currentMembership.payment_status || 'paid'}`}>
                          {(currentMembership.payment_status || 'PAID').toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Validity Window:</span>
                        <strong>{formatDate(currentMembership.start_date)} to {formatDate(currentMembership.end_date)}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted">Days Remaining:</span>
                        <strong className={daysRemaining <= 7 ? 'text-orange' : 'text-green'}>{daysRemaining} days</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-muted mt-2">No active membership assigned.</p>
                )}
              </div>

              {/* Attendance & Streak Box */}
              <div className="admin-detail-box">
                <span className="eyebrow">ATTENDANCE & STREAK</span>
                <div className="stats-mini-row mt-2">
                  <div>
                    <span className="text-xs text-muted block">Current Streak</span>
                    <strong className="text-2xl text-orange">🔥 {streak.currentStreak}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-muted block">Longest Streak</span>
                    <strong className="text-2xl">{streak.longestStreak}</strong>
                  </div>
                  <div>
                    <span className="text-xs text-muted block">Total Visits</span>
                    <strong className="text-2xl">{attendanceLogs.length}</strong>
                  </div>
                </div>
                <p className="text-xs text-muted mt-3">
                  Last check-in: <strong>{streak.lastCheckInDate ? formatDate(streak.lastCheckInDate) : 'Never'}</strong>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Membership History */}
        {activeTab === 'history' && (
          <div className="detail-tab-content">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>PLAN</th>
                  <th>ORIGINAL</th>
                  <th>DISCOUNT</th>
                  <th>FINAL</th>
                  <th>PAID / BALANCE</th>
                  <th>VALIDITY</th>
                  <th>PAYMENT</th>
                  <th>MEMBERSHIP</th>
                </tr>
              </thead>
              <tbody>
                {membershipHistory.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.plan_name_snapshot}</strong></td>
                    <td className="font-mono text-muted">{formatCurrency(m.original_amount || m.final_amount || m.amount_snapshot)}</td>
                    <td className="font-mono text-green">{Number(m.discount_amount) > 0 ? `- ${formatCurrency(m.discount_amount)}` : '₹0'}</td>
                    <td className="font-mono font-bold">{formatCurrency(m.final_amount || m.amount_snapshot)}</td>
                    <td>
                      <span className="text-green font-mono font-bold block">
                        Paid: {formatCurrency(m.paid_amount ?? (m.final_amount || m.amount_snapshot))}
                      </span>
                      {Number(m.balance_amount) > 0 ? (
                        <span className="text-orange font-mono text-xs block">
                          Bal: {formatCurrency(m.balance_amount)}
                        </span>
                      ) : (
                        <span className="text-muted text-xs block">Settled</span>
                      )}
                    </td>
                    <td><small>{formatDate(m.start_date)} to {formatDate(m.end_date)}</small></td>
                    <td>
                      <span className={`status-pill pill-${m.payment_status || 'paid'}`}>
                        {(m.payment_status || 'PAID').toUpperCase()}
                      </span>
                    </td>
                    <td><span className={`status-pill pill-${getMembershipStatus(m.end_date)}`}>{getMembershipStatus(m.end_date)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 3: Payments History */}
        {activeTab === 'payments' && (
          <div className="detail-tab-content">
            {userPayments.length > 0 ? (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>PAYMENT DATE</th>
                    <th>METHOD</th>
                    <th>REFERENCE</th>
                    <th>MEMO / NOTES</th>
                    <th className="text-right">AMOUNT COLLECTED</th>
                  </tr>
                </thead>
                <tbody>
                  {userPayments.map((p) => (
                    <tr key={p.id}>
                      <td>{formatDate(p.paid_at || p.created_at)}</td>
                      <td><strong>{p.payment_method || 'Direct Payment'}</strong></td>
                      <td><span className="font-mono text-xs text-muted">{p.reference || '—'}</span></td>
                      <td><small className="text-muted">{p.notes || '—'}</small></td>
                      <td className="text-right font-mono font-bold text-green">{formatCurrency(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-muted p-4">No individual payment receipts on file.</p>
            )}
          </div>
        )}

        {/* Tab 4: Attendance Logs */}
        {activeTab === 'attendance' && (
          <div className="detail-tab-content">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>DATE</th>
                  <th>CHECK-IN TIME</th>
                  <th>METHOD</th>
                </tr>
              </thead>
              <tbody>
                {attendanceLogs.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{formatDate(a.check_in_date)}</strong></td>
                    <td>{new Date(a.check_in_time).toLocaleTimeString()}</td>
                    <td><span className="text-green text-xs font-mono">Member Check-in</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 5: Invoices */}
        {activeTab === 'invoices' && (
          <div className="detail-tab-content">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>INVOICE NUMBER</th>
                  <th>FINAL AMOUNT</th>
                  <th>PAID</th>
                  <th>BALANCE</th>
                  <th>STATUS</th>
                  <th>DATE</th>
                  <th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {userInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td><strong className="sheet-inv-no-badge">{inv.invoice_number}</strong></td>
                    <td className="font-mono font-bold">{formatCurrency(inv.final_amount || inv.amount)}</td>
                    <td className="font-mono text-green">{formatCurrency(inv.paid_amount ?? (inv.final_amount || inv.amount))}</td>
                    <td className="font-mono text-orange">{Number(inv.balance_amount) > 0 ? formatCurrency(inv.balance_amount) : '₹0'}</td>
                    <td>
                      <span className={`status-pill pill-${inv.payment_status || 'paid'}`}>
                        {(inv.payment_status || 'PAID').toUpperCase()}
                      </span>
                    </td>
                    <td>{formatDate(inv.generated_at)}</td>
                    <td>
                      <button
                        className="btn-table-action"
                        onClick={() => setSelectedInvoice(inv)}
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          member={member}
          isAdmin={true}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {showPhotoViewer && currentAvatarUrl && (
        <ProfilePhotoViewerModal
          photoUrl={currentAvatarUrl}
          name={member.full_name}
          username={member.username}
          onClose={() => setShowPhotoViewer(false)}
        />
      )}
    </div>
  );
}
