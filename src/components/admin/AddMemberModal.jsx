import React, { useState, useEffect, useRef } from 'react';
import { X, CheckCircle, Phone, MessageCircle, UserPlus, ArrowRight, Loader2, Eye, Camera, Image, Trash2, User } from 'lucide-react';
import { GymStore, apiFetch } from '../../lib/storage.js';
import { toISODateString } from '../../lib/dates.js';
import { formatCurrency } from '../../lib/invoice.js';
import { buildWelcomeWhatsAppUrl } from '../../lib/whatsapp.js';
import { compressAndResizeImage } from '../../lib/image.js';
import { cleanPhoneForTel } from '../../lib/phone.js';
import Avatar from '../common/Avatar.jsx';

function getCmsPlanPresets() {
  const cmsPlans = (GymStore.getAllPlans ? GymStore.getAllPlans() : GymStore.getPlans()).filter(p => p.active !== false);
  const formatted = cmsPlans.map(p => {
    const isCustom = (p.name || '').toUpperCase().includes('CUSTOM');
    const orig = Number(p.original_amount !== undefined ? p.original_amount : (p.amount || 0));
    const disc = Number(p.discount_amount || 0);
    const finalAmt = Number(p.amount || 0);
    const months = Number(p.duration_months) || 1;
    return {
      id: p.id,
      name: p.name,
      months,
      original: orig,
      discount: disc,
      defaultFinal: finalAmt,
      isCustom
    };
  });

  const hasCustom = formatted.some(p => p.isCustom);
  if (!hasCustom) {
    formatted.push({
      id: 'custom',
      name: 'CUSTOM PLAN',
      months: 1,
      original: 0,
      discount: 0,
      defaultFinal: 0,
      isCustom: true
    });
  }
  return formatted;
}

export default function AddMemberModal({ initialData = null, onSuccess, onSelectMember, onClose }) {
  const cleanInitialDigits = (initialData?.mobile || '').replace(/\D/g, '').slice(-10);
  const [fullName, setFullName] = useState(initialData?.name || '');
  const [mobile, setMobile] = useState(cleanInitialDigits);
  const [username, setUsername] = useState(cleanInitialDigits ? `m${cleanInitialDigits}` : '');
  const [usernameEdited, setUsernameEdited] = useState(false);
  const [password, setPassword] = useState('');

  // Dynamic Plans from CMS
  const [planPresets, setPlanPresets] = useState(() => getCmsPlanPresets());

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      setPlanPresets(getCmsPlanPresets());
    });
    return unsubscribe;
  }, []);

  // Profile Photo State
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarDataUrl, setAvatarDataUrl] = useState(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const galleryInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const defaultPreset = planPresets.find(p => p.name === initialData?.plan_name) || planPresets[0] || { name: '1 MONTH', months: 1, original: 1000, discount: 0 };
  const [selectedPlan, setSelectedPlan] = useState(defaultPreset.name);
  const [durationMonths, setDurationMonths] = useState(defaultPreset.months);
  const [startDate, setStartDate] = useState(toISODateString(new Date()));

  // Financial State
  const [originalAmount, setOriginalAmount] = useState(defaultPreset.original);
  const [discountAmount, setDiscountAmount] = useState(defaultPreset.discount);
  const [paymentOption, setPaymentOption] = useState('full'); // 'full', 'partial', 'pending'
  const [customPaidAmount, setCustomPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState(initialData ? `Converted from enquiry #${initialData.id}` : '');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successState, setSuccessState] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  // Derived financial numbers
  const orig = Math.max(0, Number(originalAmount) || 0);
  const disc = Math.max(0, Number(discountAmount) || 0);
  const finalPrice = Math.max(0, orig - disc);

  let paidAmount = 0;
  if (paymentOption === 'full') {
    paidAmount = finalPrice;
  } else if (paymentOption === 'pending') {
    paidAmount = 0;
  } else {
    // partial
    paidAmount = Math.max(0, Number(customPaidAmount) || 0);
  }

  const balanceAmount = Math.max(0, finalPrice - paidAmount);

  const handlePlanSelect = (preset) => {
    setSelectedPlan(preset.name);
    if (!preset.isCustom) {
      setDurationMonths(preset.months);
      setOriginalAmount(preset.original);
      setDiscountAmount(preset.discount);
    } else {
      setOriginalAmount(preset.original || 0);
      setDiscountAmount(preset.discount || 0);
    }
  };

  const handleNameChange = (e) => {
    setFullName(e.target.value);
  };

  const handleMobileChange = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
    setMobile(digits);
    if (!usernameEdited) {
      setUsername(digits ? `m${digits}` : '');
    }
  };

  const handleUsernameChange = (e) => {
    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''));
    setUsernameEdited(true);
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      setProcessingPhoto(true);
      setError('');
      const { dataUrl } = await compressAndResizeImage(file, { maxWidth: 1000, maxHeight: 1000, quality: 0.85 });
      setAvatarPreview(dataUrl);
      setAvatarDataUrl(dataUrl);
    } catch (err) {
      setError(err.message || 'Failed to process selected image.');
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return; // Prevent duplicate clicks
    setError('');
    setSubmitting(true);

    try {
      if (!mobile || mobile.length < 10) {
        throw new Error('A valid 10-digit mobile number is required.');
      }

      if (disc > orig) {
        throw new Error(`Discount (${formatCurrency(disc)}) cannot be greater than the original price (${formatCurrency(orig)}).`);
      }

      if (paymentOption === 'partial' && paidAmount > finalPrice) {
        throw new Error(`Paid amount (${formatCurrency(paidAmount)}) cannot exceed the final price (${formatCurrency(finalPrice)}).`);
      }

      let canonicalPaymentStatus = 'paid';
      if (balanceAmount <= 0 && finalPrice > 0) {
        canonicalPaymentStatus = 'paid';
      } else if (paidAmount > 0) {
        canonicalPaymentStatus = 'partially_paid';
      } else {
        canonicalPaymentStatus = 'pending';
      }

      if (!username.trim()) {
        throw new Error('Member portal username is required.');
      }

      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername.length < 3) {
        throw new Error('Username must be at least 3 characters (letters, numbers, underscores).');
      }

      const existingUser = (typeof GymStore.getUserByUsername === 'function' ? GymStore.getUserByUsername(cleanUsername) : null) ||
                           (typeof GymStore.findMemberByIdentifier === 'function' ? GymStore.findMemberByIdentifier(cleanUsername) : null);
      if (existingUser && existingUser.mobile !== finalMobile && existingUser.phone !== finalMobile) {
        throw new Error(`Username "@${cleanUsername}" is already taken. Please choose another username.`);
      }

      if (!password.trim()) {
        throw new Error('Member portal password is required.');
      }

      if (password.trim().length < 4) {
        throw new Error('Password must be at least 4 characters.');
      }

      const finalMobile = `+91${mobile}`;
      const finalUsername = cleanUsername;
      const finalPassword = password.trim();

      const isCustomPlan = selectedPlan.toUpperCase().includes('CUSTOM');
      const dur = Math.max(1, Number(durationMonths) || 1);
      const customTag = `${dur} Month Plan`;
      const resolvedPlanName = isCustomPlan ? customTag : selectedPlan;
      const resolvedPlanType = isCustomPlan ? 'custom' : 'standard';

      if (!resolvedPlanType) {
        throw new Error('Plan type is required.');
      }
      if (!dur || isNaN(dur) || dur < 1) {
        throw new Error('Plan duration is required.');
      }
      if (!startDate) {
        throw new Error('Membership start date is required.');
      }

      // 1. If photo was selected, upload it to image storage with 4s safety timeout
      let uploadedAvatarUrl = null;
      if (avatarDataUrl) {
        try {
          const uploadAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const upTimer = uploadAbort ? setTimeout(() => uploadAbort.abort(), 4000) : null;
          const uploadRes = await apiFetch('/api/admin/cms?type=upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: uploadAbort ? uploadAbort.signal : undefined,
            body: JSON.stringify({
              fileData: avatarDataUrl,
              folder: 'member-avatars',
              fileName: `${finalMobile || 'member'}-${Date.now()}.jpg`,
              contentType: 'image/jpeg'
            })
          });
          if (upTimer) clearTimeout(upTimer);
          const uploadJson = await uploadRes.json().catch(() => ({}));
          if (uploadJson.success && uploadJson.url) {
            uploadedAvatarUrl = uploadJson.url;
          }
        } catch (uploadErr) {
          console.warn('Profile photo upload notice:', uploadErr.message);
        }
      }

      // 2. Atomically create member profile, membership, invoice, and payment
      const result = await GymStore.addMember({
        fullName,
        name: fullName,
        mobile: finalMobile,
        phone: finalMobile,
        username: finalUsername,
        password: finalPassword,
        planName: resolvedPlanName,
        planLabel: resolvedPlanName,
        planType: resolvedPlanType,
        planDuration: dur,
        durationMonths: dur,
        originalAmount: orig,
        discountAmount: disc,
        finalAmount: finalPrice,
        paidAmount,
        balanceAmount,
        startDate,
        paymentStatus: canonicalPaymentStatus,
        paymentMethod,
        reference,
        notes,
        avatarUrl: uploadedAvatarUrl
      });

      if (initialData?.id) {
        GymStore.updateEnquiryStatus(initialData.id, 'converted');
      }

      setCreatedResult(result);
      setSuccessState(true);
      if (onSuccess) onSuccess(result);
    } catch (err) {
      setError(err.message || 'Failed to create member account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card modal-card-lg" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {!createdResult ? (
          <>
            <div className="modal-header-section">
              <span className="eyebrow">ADMINISTRATIVE ACTION</span>
              <h2 className="modal-title">Register New Member</h2>
              <p className="modal-subtitle">
                Creates the authenticated member profile, membership subscription, immutable invoice, and payment transaction atomically.
              </p>
            </div>

            {error && <div className="form-error-alert">{error}</div>}

            <form onSubmit={handleSubmit} className="admin-form-grid">
              {/* Profile Photo (Camera & Gallery) */}
              <div className="form-section-title">1. Profile Photo (Optional)</div>
              <div className="avatar-upload-field full-width">
                <div className="avatar-upload-wrap">
                  <div className="avatar-preview-circle">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Preview" className="avatar-preview-img" />
                    ) : (
                      <div className="avatar-preview-initials">
                        {fullName.trim() ? fullName.trim().charAt(0).toUpperCase() : <User size={28} className="text-muted" />}
                      </div>
                    )}
                    {processingPhoto && (
                      <div className="avatar-upload-spinner">
                        <Loader2 size={24} className="animate-spin text-green" />
                      </div>
                    )}
                  </div>
                  <div className="avatar-upload-controls">
                    <span className="text-xs text-muted block mb-1">Upload member face photo via device camera or gallery:</span>
                    <div className="avatar-btn-row">
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() => galleryInputRef.current && galleryInputRef.current.click()}
                        disabled={processingPhoto || submitting}
                      >
                        <Image size={15} /> Gallery
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-sm"
                        onClick={() => cameraInputRef.current && cameraInputRef.current.click()}
                        disabled={processingPhoto || submitting}
                      >
                        <Camera size={15} /> Camera
                      </button>
                      {avatarPreview && (
                        <button
                          type="button"
                          className="btn-ghost-sm text-red"
                          onClick={() => {
                            setAvatarPreview(null);
                            setAvatarDataUrl(null);
                          }}
                          disabled={processingPhoto || submitting}
                        >
                          <Trash2 size={15} /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  style={{ display: 'none' }}
                  onChange={handlePhotoSelect}
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={handlePhotoSelect}
                />
              </div>

              {/* Member Identity & Portal Credentials */}
              <div className="form-section-title mt-3">2. Member Identity & Portal Login</div>

              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Rohit Kumar"
                  value={fullName}
                  onChange={handleNameChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Mobile Number (10 Digits) *</label>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ padding: '0 10px', height: '42px', display: 'flex', alignItems: 'center', backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRight: 'none', borderRadius: '8px 0 0 8px', color: '#60A5FA', fontSize: '13px', fontWeight: 700 }}>
                    +91
                  </span>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    maxLength={10}
                    value={mobile}
                    onChange={handleMobileChange}
                    style={{ borderRadius: '0 8px 8px 0', width: '100%' }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Member Portal Username * (Used by member to login)</label>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ padding: '0 10px', height: '42px', display: 'flex', alignItems: 'center', backgroundColor: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.2)', borderRight: 'none', borderRadius: '8px 0 0 8px', color: '#60A5FA', fontSize: '13px', fontWeight: 700 }}>
                    @
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. m9876543210 or rohit"
                    value={username}
                    onChange={handleUsernameChange}
                    style={{ borderRadius: '0 8px 8px 0', width: '100%' }}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Member Portal Password * (Required for member portal login)</label>
                <input
                  type="text"
                  placeholder="Set member password (min 4 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {/* Membership Plan */}
              <div className="form-section-title mt-3">3. Membership Plan & Timing</div>

              <div className="form-group full-width">
                <label>Select Plan Preset</label>
                <div className="preset-buttons-row">
                  {planPresets.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      className={`btn-preset ${selectedPlan === p.name ? 'preset-active' : ''}`}
                      onClick={() => handlePlanSelect(p)}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Duration (Months) *</label>
                <input
                  type="number"
                  min="1"
                  max="36"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Membership Start Date *</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              {/* Financial Architecture */}
              <div className="form-section-title mt-3">4. Financial Breakdown & Payment Status</div>

              <div className="form-group">
                <label>Original Base Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={originalAmount}
                  onChange={(e) => setOriginalAmount(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Discount Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  max={orig}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                />
              </div>

              <div className="form-group full-width">
                <div className="calculated-final-strip">
                  <div>
                    <span className="text-xs text-muted block">Final Agreed Price:</span>
                    <strong className="text-xl text-green font-mono">{formatCurrency(finalPrice)}</strong>
                  </div>
                  <small className="text-muted">
                    Calculation: {formatCurrency(orig)} (Original) − {formatCurrency(disc)} (Discount)
                  </small>
                </div>
              </div>

              <div className="form-group full-width">
                <label>Payment Settlement Mode *</label>
                <div className="payment-options-toggle">
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'full' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('full')}
                  >
                    Full Payment ({formatCurrency(finalPrice)})
                  </button>
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'partial' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('partial')}
                  >
                    Partial Payment
                  </button>
                  <button
                    type="button"
                    className={`pay-toggle-btn ${paymentOption === 'pending' ? 'pay-toggle-active' : ''}`}
                    onClick={() => setPaymentOption('pending')}
                  >
                    Pending (₹0 Paid)
                  </button>
                </div>
              </div>

              {paymentOption === 'partial' && (
                <div className="form-group">
                  <label>Amount Paid Now (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    max={finalPrice}
                    placeholder="Enter collected amount"
                    value={customPaidAmount}
                    onChange={(e) => setCustomPaidAmount(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label>Remaining Balance Due</label>
                <div className="balance-readout-box">
                  <strong className={balanceAmount > 0 ? 'text-orange font-mono' : 'text-green font-mono'}>
                    {formatCurrency(balanceAmount)}
                  </strong>
                  <span className="text-xs text-muted ml-2">
                    {balanceAmount > 0 ? '(Receivable recorded in Pending Payments)' : '(Settled)'}
                  </span>
                </div>
              </div>

              {paidAmount > 0 && (
                <>
                  <div className="form-group">
                    <label>Payment Method</label>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                      <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Credit / Debit Card</option>
                      <option value="Bank Transfer">Bank Transfer / NEFT</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Transaction Reference / Txn ID</label>
                    <input
                      type="text"
                      placeholder="e.g. UPI-98765432"
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="form-group full-width">
                <label>Notes / Remarks (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Referred by member, cash collected at reception"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {error && <div className="form-error-alert full-width mb-3">{error}</div>}

              <div className="modal-actions-row full-width mt-4">
                <button type="button" className="btn-ghost" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={submitting || processingPhoto || successState}>
                  {submitting ? (
                    <>
                      <Loader2 size={16} className="animate-spin mr-2" />
                      <span>Creating Member...</span>
                    </>
                  ) : successState ? (
                    <>
                      <CheckCircle size={16} className="text-green mr-2" />
                      <span>Member Created! Opening Details...</span>
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      <span>Create Member</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </>
        ) : (
          /* Post-Creation Success Screen */
          (() => {
            const memberProfile = createdResult.member || createdResult.profile || {};
            const membership = createdResult.membership || {};
            const invoice = createdResult.invoice || {};

            return (
              <div className="add-member-success-view">
                <CheckCircle className="text-green mx-auto mb-2" size={54} />
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
                  <Avatar src={memberProfile.avatar_url} name={memberProfile.full_name} size="xl" />
                </div>
                <h2 className="modal-title">{memberProfile.full_name}</h2>
                <p className="modal-subtitle">
                  Account created for <strong>{memberProfile.full_name}</strong> with mobile <strong>{memberProfile.mobile}</strong> and verified invoice <strong>{invoice.invoice_number}</strong>.
                </p>

                {/* Explicitly displays: MEMBER CREATED · MEMBERSHIP CREATED · INVOICE CREATED */}
                <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
                  <span className="status-pill pill-active font-mono font-bold text-xs">✓ MEMBER CREATED</span>
                  <span className="status-pill pill-active font-mono font-bold text-xs">✓ MEMBERSHIP CREATED</span>
                  <span className="status-pill pill-active font-mono font-bold text-xs">✓ INVOICE CREATED</span>
                </div>

                <div className="success-summary-box">
                  <div className="summary-item">
                    <span>Plan</span>
                    <strong>{membership.plan_name_snapshot}</strong>
                  </div>
                  <div className="summary-item">
                    <span>Original Price</span>
                    <strong className="font-mono">{formatCurrency(membership.original_amount)}</strong>
                  </div>
                  <div className="summary-item">
                    <span>Discount</span>
                    <strong className="font-mono text-green">- {formatCurrency(membership.discount_amount)}</strong>
                  </div>
                  <div className="summary-item">
                    <span>Final Amount</span>
                    <strong className="font-mono">{formatCurrency(membership.final_amount)}</strong>
                  </div>
                  <div className="summary-item">
                    <span>Paid to Date</span>
                    <strong className="font-mono text-green">{formatCurrency(membership.paid_amount)}</strong>
                  </div>
                  <div className="summary-item">
                    <span>Balance Due</span>
                    <strong className={`font-mono ${membership.balance_amount > 0 ? 'text-orange' : 'text-green'}`}>
                      {formatCurrency(membership.balance_amount)}
                    </strong>
                  </div>
                  <div className="summary-item">
                    <span>Payment Status</span>
                    <span className={`status-pill pill-${membership.payment_status}`}>
                      {membership.payment_status?.toUpperCase()}
                    </span>
                  </div>
                  <div className="summary-item">
                    <span>Validity</span>
                    <strong>{membership.start_date} to {membership.end_date}</strong>
                  </div>
                </div>

                {/* Member Portal Login Credentials Card */}
                <div style={{
                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  border: '1px solid rgba(59, 130, 246, 0.3)',
                  borderRadius: '12px',
                  padding: '12px 14px',
                  margin: '14px 0',
                  textAlign: 'left',
                }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#60A5FA', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                    MEMBER PORTAL LOGIN CREDENTIALS
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <span style={{ fontSize: '10px', color: '#8CA0BA', display: 'block' }}>Username</span>
                      <strong style={{ fontSize: '13px', color: '#ffffff', fontFamily: 'monospace' }}>@{memberProfile.username}</strong>
                    </div>
                    <div>
                      <span style={{ fontSize: '10px', color: '#8CA0BA', display: 'block' }}>Password</span>
                      <strong style={{ fontSize: '13px', color: '#ffffff', fontFamily: 'monospace' }}>{password.trim()}</strong>
                    </div>
                  </div>
                </div>

                {/* Success Actions: 2x2 Balanced Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginTop: '16px' }}>
                  <a
                    href={buildWelcomeWhatsAppUrl({
                      memberName: memberProfile.full_name,
                      memberMobile: memberProfile.mobile,
                      planName: membership.plan_name_snapshot,
                      durationMonths: membership.duration_months,
                      startDate: membership.start_date,
                      endDate: membership.end_date,
                      originalAmount: membership.original_amount,
                      discountAmount: membership.discount_amount,
                      finalAmount: membership.final_amount,
                      paidAmount: membership.paid_amount,
                      balanceAmount: membership.balance_amount,
                      invoiceIdOrToken: invoice.secure_token || invoice.id,
                      username: memberProfile.username,
                      password: password.trim()
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', fontSize: '12px' }}
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </a>

                  <a
                    href={`tel:${cleanPhoneForTel(memberProfile.mobile)}`}
                    className="btn-ghost"
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', fontSize: '12px' }}
                  >
                    <Phone size={15} /> Call
                  </a>

                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => {
                      onClose();
                      if (onSelectMember) onSelectMember(memberProfile);
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', fontSize: '12px' }}
                  >
                    <Eye size={15} /> View Dossier
                  </button>

                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => {
                      if (onSuccess) onSuccess(createdResult);
                      onClose();
                    }}
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', padding: '10px', fontSize: '12px' }}
                  >
                    Done & Close
                  </button>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
