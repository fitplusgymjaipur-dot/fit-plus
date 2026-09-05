import React, { useState } from 'react';
import {
  Save,
  CheckCircle,
  Megaphone,
  Loader2,
  Clock,
  Sparkles,
  Building,
  Upload,
  Image as ImageIcon,
  Copy,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { GymStore, DEFAULT_WEEKLY_HOURS, formatTime24to12 } from '../../lib/storage.js';

const DAYS_OF_WEEK = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' }
];

export default function AdminSettings() {
  const [activeTab, setActiveTab] = useState('hours'); // 'hours', 'brand', 'splashes', 'announcements'
  const [settings, setSettings] = useState(() => {
    const s = GymStore.getSettings();
    return {
      ...s,
      owner_name: s.owner_name || '',
      currency: s.currency || '₹',
      sunday_status: s.sunday_status || 'closed',
      weekly_hours: {
        ...DEFAULT_WEEKLY_HOURS,
        ...(s.weekly_hours || {})
      },
      homepage_splash: {
        active: false,
        image_url: '',
        headline: 'Transform Your Body & Mind',
        subtitle: 'State-of-the-art training floor, expert guidance, and proven results.',
        button_text: 'Explore Memberships',
        button_url: '#memberships',
        duration: 7,
        ...(s.homepage_splash || {})
      },
      member_splash: {
        active: false,
        image_url: '',
        headline: 'Gym Updates & Training Notice',
        subtitle: 'Check out the new equipment on the training floor!',
        duration: 7,
        ...(s.member_splash || {})
      }
    };
  });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [uploadingSplash, setUploadingSplash] = useState(null); // 'homepage' | 'member' | null

  // Weekly hours helpers - keeps both start/open and end/close synchronized across all components
  const handleHourChange = (dayKey, slot, field, value) => {
    setSettings((prev) => {
      const curDay = prev.weekly_hours?.[dayKey] || { ...DEFAULT_WEEKLY_HOURS[dayKey] };
      const curSlot = curDay[slot] || { start: '05:00', end: '10:00', open: '05:00', close: '10:00' };
      const updatedSlot = {
        ...curSlot,
        [field]: value
      };
      if (field === 'start' || field === 'open') {
        updatedSlot.start = value;
        updatedSlot.open = value;
      }
      if (field === 'end' || field === 'close') {
        updatedSlot.end = value;
        updatedSlot.close = value;
      }
      return {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: {
            ...curDay,
            [slot]: updatedSlot
          }
        }
      };
    });
  };

  const handleClosedToggle = (dayKey, isClosed) => {
    setSettings((prev) => {
      const curDay = prev.weekly_hours?.[dayKey] || { ...DEFAULT_WEEKLY_HOURS[dayKey] };
      const updated = {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: {
            ...curDay,
            closed: isClosed
          }
        }
      };
      if (dayKey === 'sunday') {
        updated.sunday_status = isClosed ? 'closed' : 'open';
      }
      return updated;
    });
  };

  const copyWeekdayHoursToAll = () => {
    const mon = settings.weekly_hours?.monday || DEFAULT_WEEKLY_HOURS.monday;
    setSettings((prev) => {
      const updatedHours = { ...prev.weekly_hours };
      ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].forEach((d) => {
        updatedHours[d] = {
          closed: false,
          morning: { ...mon.morning },
          evening: { ...mon.evening }
        };
      });
      return {
        ...prev,
        weekly_hours: updatedHours
      };
    });
    alert('Monday hours applied to Tuesday through Saturday!');
  };

  // Image upload handler
  const handleImageFileChange = async (target, file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds 5MB limit. Please choose a smaller image.');
      return;
    }

    setUploadingSplash(target);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result;
        try {
          const res = await fetch('/api/admin/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileData: base64,
              fileName: file.name,
              contentType: file.type,
              folder: 'splashes'
            })
          });
          const json = await res.json();
          if (json.success && json.url) {
            if (target === 'homepage') {
              setSettings((prev) => ({
                ...prev,
                homepage_splash: { ...prev.homepage_splash, image_url: json.url }
              }));
            } else if (target === 'hero_badge') {
              setSettings((prev) => ({
                ...prev,
                hero_badge_image: json.url
              }));
            } else {
              setSettings((prev) => ({
                ...prev,
                member_splash: { ...prev.member_splash, image_url: json.url }
              }));
            }
          } else {
            // Fallback to data URL
            if (target === 'homepage') {
              setSettings((prev) => ({
                ...prev,
                homepage_splash: { ...prev.homepage_splash, image_url: base64 }
              }));
            } else if (target === 'hero_badge') {
              setSettings((prev) => ({
                ...prev,
                hero_badge_image: base64
              }));
            } else {
              setSettings((prev) => ({
                ...prev,
                member_splash: { ...prev.member_splash, image_url: base64 }
              }));
            }
          }
        } catch (uploadErr) {
          // If network upload fails, use data url as fallback
          if (target === 'homepage') {
            setSettings((prev) => ({
              ...prev,
              homepage_splash: { ...prev.homepage_splash, image_url: base64 }
            }));
          } else if (target === 'hero_badge') {
            setSettings((prev) => ({
              ...prev,
              hero_badge_image: base64
            }));
          } else {
            setSettings((prev) => ({
              ...prev,
              member_splash: { ...prev.member_splash, image_url: base64 }
            }));
          }
        } finally {
          setUploadingSplash(null);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      alert('Failed to read image file.');
      setUploadingSplash(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);

    try {
      // Auto-compute opening hours summary text for backward compatibility
      const mon = settings.weekly_hours?.monday || DEFAULT_WEEKLY_HOURS.monday;
      const mStart = mon.morning?.start || mon.morning?.open || '05:00';
      const mEnd = mon.morning?.end || mon.morning?.close || '10:00';
      const eStart = mon.evening?.start || mon.evening?.open || '16:30';
      const eEnd = mon.evening?.end || mon.evening?.close || '22:30';
      const mText = `${formatTime24to12(mStart)} – ${formatTime24to12(mEnd)}`;
      const eText = `${formatTime24to12(eStart)} – ${formatTime24to12(eEnd)}`;
      const openingHoursSummary = `Morning: ${mText} · Evening: ${eText} (Mon – Sat)`;

      const payload = {
        ...settings,
        opening_hours: openingHoursSummary
      };

      await GymStore.updateSettings(payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">GLOBAL CONFIGURATION</span>
          <h1 className="admin-page-title">Gym Settings & CMS</h1>
          <p className="admin-page-sub">
            Single source of truth. Changes persist to Supabase and immediately sync across all devices, mobile phones, and browsers.
          </p>
        </div>
      </div>

      {saved && (
        <div className="form-success-banner mb-4">
          <CheckCircle size={16} /> Global settings saved to Supabase! Synced across all devices.
        </div>
      )}

      {error && (
        <div style={{
          background: 'rgba(239, 68, 68, 0.1)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: '12px',
          padding: '1rem 1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '1.5rem',
          color: '#EF4444'
        }}>
          <AlertCircle size={20} style={{ flexShrink: 0 }} />
          <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{error}</span>
        </div>
      )}

      {/* Tabs navigation */}
      <div className="flex gap-2 border-b border-line mb-6 pb-2 overflow-x-auto">
        <button
          type="button"
          className={`btn-tab flex items-center gap-2 ${activeTab === 'hours' ? 'btn-tab-active' : ''}`}
          onClick={() => setActiveTab('hours')}
        >
          <Clock size={16} /> Operating Hours (Two-Box)
        </button>
        <button
          type="button"
          className={`btn-tab flex items-center gap-2 ${activeTab === 'brand' ? 'btn-tab-active' : ''}`}
          onClick={() => setActiveTab('brand')}
        >
          <Building size={16} /> Brand & Contact
        </button>
        <button
          type="button"
          className={`btn-tab flex items-center gap-2 ${activeTab === 'splashes' ? 'btn-tab-active' : ''}`}
          onClick={() => setActiveTab('splashes')}
        >
          <Sparkles size={16} /> Splashes & Popups
        </button>
        <button
          type="button"
          className={`btn-tab flex items-center gap-2 ${activeTab === 'announcements' ? 'btn-tab-active' : ''}`}
          onClick={() => setActiveTab('announcements')}
        >
          <Megaphone size={16} /> Member Announcements
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        {/* TAB 1: OPERATING HOURS TWO-BOX EDITOR */}
        {activeTab === 'hours' && (
          <div className="admin-panel-card mb-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Clock size={18} className="text-green" /> Weekly Operating Hours (7 Days)
                </h3>
                <p className="text-xs text-muted mt-1">
                  Configure morning and evening training sessions for each day. Sunday defaults to Closed / Holiday.
                </p>
              </div>
              <button
                type="button"
                onClick={copyWeekdayHoursToAll}
                className="btn-ghost-sm flex items-center gap-1 text-xs"
                title="Copy Monday hours to Tuesday through Saturday"
              >
                <Copy size={14} /> Copy Monday to All Weekdays
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {DAYS_OF_WEEK.map(({ key, label }) => {
                const dayConfig = settings.weekly_hours?.[key] || DEFAULT_WEEKLY_HOURS[key];
                const isClosed = Boolean(dayConfig.closed);

                return (
                  <div
                    key={key}
                    style={{
                      background: isClosed ? 'rgba(239,68,68,0.04)' : '#141414',
                      border: isClosed ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(255,255,255,0.06)',
                      borderRadius: '16px',
                      padding: '1.25rem',
                    }}
                  >
                    {/* Day header with toggle */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: isClosed ? 0 : '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{
                          width: '8px', height: '8px', borderRadius: '50%',
                          background: isClosed ? '#EF4444' : '#3B7BFF',
                          boxShadow: isClosed ? 'none' : '0 0 8px #3B7BFF',
                        }} />
                        <strong style={{ fontSize: '0.95rem', color: '#fff', fontWeight: 800, letterSpacing: '0.05em' }}>{label.toUpperCase()}</strong>
                        <span style={{ fontSize: '0.7rem', color: '#6B7280' }}>• {isClosed ? 'Closed' : 'Standard'}</span>
                      </div>
                      {/* Toggle */}
                      <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <input
                          type="checkbox"
                          checked={!isClosed}
                          onChange={(e) => handleClosedToggle(key, !e.target.checked)}
                          disabled={saving}
                          style={{ display: 'none' }}
                        />
                        <div
                          onClick={() => !saving && handleClosedToggle(key, !isClosed)}
                          style={{
                            width: '48px', height: '26px', borderRadius: '999px',
                            background: isClosed ? '#374151' : '#3B7BFF',
                            position: 'relative',
                            cursor: saving ? 'not-allowed' : 'pointer',
                            transition: 'background 0.2s',
                          }}
                        >
                          <div style={{
                            position: 'absolute',
                            top: '3px',
                            left: isClosed ? '3px' : '22px',
                            width: '20px', height: '20px',
                            borderRadius: '50%',
                            background: '#fff',
                            transition: 'left 0.2s',
                            boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
                          }} />
                        </div>
                      </label>
                    </div>

                    {!isClosed && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                        {/* Morning Slot Box */}
                        <div style={{
                          background: '#0A0A0A',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: '12px',
                          padding: '0.875rem',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
                            <span style={{ fontSize: '0.9rem' }}>☀️</span>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#3B7BFF', letterSpacing: '0.08em' }}>Morning</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <select
                              value={dayConfig.morning?.open || dayConfig.morning?.start || '05:00'}
                              onChange={(e) => handleHourChange(key, 'morning', 'open', e.target.value)}
                              disabled={saving}
                              style={{
                                flex: 1, background: '#1E1E1E', border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '8px', color: '#fff', fontSize: '0.75rem',
                                padding: '0.4rem 0.3rem', cursor: 'pointer', minHeight: '36px',
                              }}
                            >
                              {Array.from({length: 24}, (_, h) =>
                                ['00','30'].map(m => (
                                  <option key={`${h}:${m}`} value={`${String(h).padStart(2,'0')}:${m}`}>
                                    {h === 0 ? 12 : h > 12 ? h - 12 : h}:{m} {h >= 12 ? 'PM' : 'AM'}
                                  </option>
                                ))
                              ).flat()}
                            </select>
                            <span style={{ color: '#6B7280', fontSize: '0.7rem', flexShrink: 0 }}>to</span>
                            <select
                              value={dayConfig.morning?.close || dayConfig.morning?.end || '10:00'}
                              onChange={(e) => handleHourChange(key, 'morning', 'close', e.target.value)}
                              disabled={saving}
                              style={{
                                flex: 1, background: '#1E1E1E', border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '8px', color: '#fff', fontSize: '0.75rem',
                                padding: '0.4rem 0.3rem', cursor: 'pointer', minHeight: '36px',
                              }}
                            >
                              {Array.from({length: 24}, (_, h) =>
                                ['00','30'].map(m => (
                                  <option key={`${h}:${m}`} value={`${String(h).padStart(2,'0')}:${m}`}>
                                    {h === 0 ? 12 : h > 12 ? h - 12 : h}:{m} {h >= 12 ? 'PM' : 'AM'}
                                  </option>
                                ))
                              ).flat()}
                            </select>
                          </div>
                        </div>

                        {/* Evening Slot Box */}
                        <div style={{
                          background: '#0A0A0A',
                          border: '1px solid rgba(255,255,255,0.06)',
                          borderRadius: '12px',
                          padding: '0.875rem',
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.75rem' }}>
                            <span style={{ fontSize: '0.9rem' }}>🌙</span>
                            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#3B7BFF', letterSpacing: '0.08em' }}>Evening</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <select
                              value={dayConfig.evening?.open || dayConfig.evening?.start || '16:30'}
                              onChange={(e) => handleHourChange(key, 'evening', 'open', e.target.value)}
                              disabled={saving}
                              style={{
                                flex: 1, background: '#1E1E1E', border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '8px', color: '#fff', fontSize: '0.75rem',
                                padding: '0.4rem 0.3rem', cursor: 'pointer', minHeight: '36px',
                              }}
                            >
                              {Array.from({length: 24}, (_, h) =>
                                ['00','30'].map(m => (
                                  <option key={`${h}:${m}`} value={`${String(h).padStart(2,'0')}:${m}`}>
                                    {h === 0 ? 12 : h > 12 ? h - 12 : h}:{m} {h >= 12 ? 'PM' : 'AM'}
                                  </option>
                                ))
                              ).flat()}
                            </select>
                            <span style={{ color: '#6B7280', fontSize: '0.7rem', flexShrink: 0 }}>to</span>
                            <select
                              value={dayConfig.evening?.close || dayConfig.evening?.end || '22:30'}
                              onChange={(e) => handleHourChange(key, 'evening', 'close', e.target.value)}
                              disabled={saving}
                              style={{
                                flex: 1, background: '#1E1E1E', border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '8px', color: '#fff', fontSize: '0.75rem',
                                padding: '0.4rem 0.3rem', cursor: 'pointer', minHeight: '36px',
                              }}
                            >
                              {Array.from({length: 24}, (_, h) =>
                                ['00','30'].map(m => (
                                  <option key={`${h}:${m}`} value={`${String(h).padStart(2,'0')}:${m}`}>
                                    {h === 0 ? 12 : h > 12 ? h - 12 : h}:{m} {h >= 12 ? 'PM' : 'AM'}
                                  </option>
                                ))
                              ).flat()}
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: BRAND & CONTACT DETAILS */}
        {activeTab === 'brand' && (
          <div className="admin-panel-card admin-form-grid mb-6">
            <div className="form-section-title full-width">Gym & Brand Identity</div>

            <div className="form-group">
              <label>Gym Brand Name *</label>
              <input
                type="text"
                value={settings.gym_name}
                onChange={(e) => setSettings({ ...settings, gym_name: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label>Gym Owner Name *</label>
              <input
                type="text"
                placeholder="e.g. Raj Bhaiya"
                value={settings.owner_name}
                onChange={(e) => setSettings({ ...settings, owner_name: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label>Currency Symbol *</label>
              <input
                type="text"
                placeholder="e.g. ₹ or $"
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label>Contact Phone Number *</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label>Owner WhatsApp (for renewals & enquiries) *</label>
              <input
                type="text"
                placeholder="e.g. 919999999999"
                value={settings.whatsapp}
                onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label>Contact Email *</label>
              <input
                type="email"
                value={settings.email}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group full-width">
              <label>Physical Address *</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                required
                disabled={saving}
              />
            </div>

            <div className="form-group full-width border-t border-line pt-4 mt-2">
              <label>Hero Center Circle Badge Photo (Screen 1 Center Circle)</label>
              <div className="flex gap-2 items-center flex-wrap">
                <input
                  type="text"
                  placeholder="Image URL or upload a file"
                  value={settings.hero_badge_image || ''}
                  onChange={(e) => setSettings({ ...settings, hero_badge_image: e.target.value })}
                  className="flex-1"
                  disabled={saving || uploadingSplash === 'hero_badge'}
                />
                <label className="btn-ghost-sm cursor-pointer flex items-center gap-1.5">
                  {uploadingSplash === 'hero_badge' ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Upload size={14} />
                  )}
                  <span>{uploadingSplash === 'hero_badge' ? 'Uploading...' : 'Upload Badge Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageFileChange('hero_badge', e.target.files?.[0])}
                    disabled={saving || uploadingSplash === 'hero_badge'}
                  />
                </label>
              </div>
              {settings.hero_badge_image && (
                <div className="mt-3 p-3 rounded-xl border border-line bg-black/40 flex items-center gap-4 max-w-md">
                  <div
                    className="circle-image-container"
                    style={{
                      width: '100px',
                      height: '100px',
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '2px solid #3B7BFF',
                      boxShadow: '0 0 20px rgba(59, 123, 255, 0.25)',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={settings.hero_badge_image}
                      alt="Hero Badge Preview"
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: 'center',
                        borderRadius: '50%',
                        display: 'block',
                      }}
                    />
                  </div>
                  <div>
                    <div className="text-xs text-white font-bold mb-1">Center Circle Preview</div>
                    <p className="text-xs text-muted mb-2">Auto-adjusts to 50% border radius inside hero circle.</p>
                    <button
                      type="button"
                      className="btn-ghost-xs text-red hover:underline"
                      onClick={() => setSettings({ ...settings, hero_badge_image: '' })}
                    >
                      Remove Photo
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="form-section-title full-width mt-4">Automations & Thresholds</div>

            <div className="form-group">
              <label>Expiry Reminder Alert Threshold (Days)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={settings.reminder_days_threshold || 7}
                onChange={(e) =>
                  setSettings({ ...settings, reminder_days_threshold: Number(e.target.value) })
                }
                required
                disabled={saving}
              />
            </div>

            <div className="form-group">
              <label>Pending Payment Reminder Interval (Days)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={settings.pending_payment_reminder_days || 5}
                onChange={(e) =>
                  setSettings({ ...settings, pending_payment_reminder_days: Number(e.target.value) })
                }
                required
                disabled={saving}
              />
            </div>
          </div>
        )}

        {/* TAB 3: SPLASHES & POPUPS */}
        {activeTab === 'splashes' && (
          <div className="space-y-6">
            {/* Public Homepage Splash Card */}
            <div className="admin-panel-card admin-form-grid mb-6">
              <div className="form-section-title full-width flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Sparkles size={16} className="text-green" />
                  <span>Public Homepage Splash Modal</span>
                </span>
                <label className="cursor-pointer flex items-center gap-2 text-xs font-normal">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.homepage_splash?.active)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepage_splash: { ...settings.homepage_splash, active: e.target.checked }
                      })
                    }
                    disabled={saving}
                  />
                  <span className={settings.homepage_splash?.active ? 'text-green font-bold' : 'text-muted'}>
                    {settings.homepage_splash?.active ? 'Active on Homepage' : 'Disabled'}
                  </span>
                </label>
              </div>

              <div className="form-group full-width">
                <label>Headline *</label>
                <input
                  type="text"
                  placeholder="e.g. Elevate Your Training in 2026"
                  value={settings.homepage_splash?.headline || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      homepage_splash: { ...settings.homepage_splash, headline: e.target.value }
                    })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Subtitle / Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Join Fit Plus today — State of the art floor and elite coaches."
                  value={settings.homepage_splash?.subtitle || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      homepage_splash: { ...settings.homepage_splash, subtitle: e.target.value }
                    })
                  }
                  className="input-textarea"
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Call to Action Button Text</label>
                <input
                  type="text"
                  placeholder="e.g. Explore Memberships"
                  value={settings.homepage_splash?.button_text || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      homepage_splash: { ...settings.homepage_splash, button_text: e.target.value }
                    })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Button Link / URL</label>
                <input
                  type="text"
                  placeholder="e.g. #memberships or #contact"
                  value={settings.homepage_splash?.button_url || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      homepage_splash: { ...settings.homepage_splash, button_url: e.target.value }
                    })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Display Duration (Seconds, default: 7)</label>
                <input
                  type="number"
                  min="3"
                  max="30"
                  value={settings.homepage_splash?.duration || 7}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      homepage_splash: { ...settings.homepage_splash, duration: Number(e.target.value) }
                    })
                  }
                  disabled={saving}
                />
              </div>

              {/* Image upload & preview */}
              <div className="form-group full-width">
                <label>Splash Banner Image</label>
                <div className="flex gap-3 items-center flex-wrap">
                  <input
                    type="text"
                    placeholder="Enter image URL or upload below"
                    value={settings.homepage_splash?.image_url || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        homepage_splash: { ...settings.homepage_splash, image_url: e.target.value }
                      })
                    }
                    className="flex-1"
                    disabled={saving || uploadingSplash === 'homepage'}
                  />
                  <label className="btn-ghost-sm cursor-pointer flex items-center gap-1.5">
                    {uploadingSplash === 'homepage' ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>{uploadingSplash === 'homepage' ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFileChange('homepage', e.target.files?.[0])}
                      disabled={saving || uploadingSplash === 'homepage'}
                    />
                  </label>
                </div>
                {settings.homepage_splash?.image_url && (
                  <div className="image-container mt-3 p-1 rounded-xl border border-line bg-black/40 max-w-sm" style={{ width: '100%', height: '180px', overflow: 'hidden' }}>
                    <img
                      src={settings.homepage_splash.image_url}
                      alt="Public Splash Preview"
                      className="w-full h-full object-cover rounded-lg"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Member Dashboard Splash Card */}
            <div className="admin-panel-card admin-form-grid mb-6">
              <div className="form-section-title full-width flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Sparkles size={16} className="text-orange" />
                  <span>Member Dashboard Global Splash Overlay</span>
                </span>
                <label className="cursor-pointer flex items-center gap-2 text-xs font-normal">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.member_splash?.active)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        member_splash: { ...settings.member_splash, active: e.target.checked }
                      })
                    }
                    disabled={saving}
                  />
                  <span className={settings.member_splash?.active ? 'text-green font-bold' : 'text-muted'}>
                    {settings.member_splash?.active ? 'Active for Members' : 'Disabled'}
                  </span>
                </label>
              </div>

              <div className="form-group full-width">
                <label>Headline *</label>
                <input
                  type="text"
                  placeholder="e.g. Gym Floor Updates & Events"
                  value={settings.member_splash?.headline || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      member_splash: { ...settings.member_splash, headline: e.target.value }
                    })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Subtitle / Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. New Olympic lifting bars and calibrated bumper plates have arrived."
                  value={settings.member_splash?.subtitle || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      member_splash: { ...settings.member_splash, subtitle: e.target.value }
                    })
                  }
                  className="input-textarea"
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Display Duration (Seconds, default: 7)</label>
                <input
                  type="number"
                  min="3"
                  max="30"
                  value={settings.member_splash?.duration || 7}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      member_splash: { ...settings.member_splash, duration: Number(e.target.value) }
                    })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Member Splash Image</label>
                <div className="flex gap-3 items-center flex-wrap">
                  <input
                    type="text"
                    placeholder="Enter image URL or upload below"
                    value={settings.member_splash?.image_url || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        member_splash: { ...settings.member_splash, image_url: e.target.value }
                      })
                    }
                    className="flex-1"
                    disabled={saving || uploadingSplash === 'member'}
                  />
                  <label className="btn-ghost-sm cursor-pointer flex items-center gap-1.5">
                    {uploadingSplash === 'member' ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>{uploadingSplash === 'member' ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageFileChange('member', e.target.files?.[0])}
                      disabled={saving || uploadingSplash === 'member'}
                    />
                  </label>
                </div>
                {settings.member_splash?.image_url && (
                  <div className="image-container mt-3 p-1 rounded-xl border border-line bg-black/40 max-w-sm" style={{ width: '100%', height: '180px', overflow: 'hidden' }}>
                    <img
                      src={settings.member_splash.image_url}
                      alt="Member Splash Preview"
                      className="w-full h-full object-cover rounded-lg"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: MEMBER ANNOUNCEMENT */}
        {activeTab === 'announcements' && (
          <div className="admin-panel-card admin-form-grid mb-6">
            <div className="form-section-title full-width flex items-center gap-2">
              <Megaphone size={16} className="text-green" />
              <span>Member Portal Banner Announcement</span>
            </div>

            <div className="form-group full-width">
              <label>Announcement Message (Displayed in member dashboard)</label>
              <textarea
                rows={3}
                value={settings.member_announcement || ''}
                onChange={(e) => setSettings({ ...settings, member_announcement: e.target.value })}
                placeholder="e.g. Welcome to Fit Plus! Training floor is active. Check in daily to build your streak!"
                className="input-textarea"
                disabled={saving}
              />
            </div>

            <div className="form-group full-width">
              <label className="cursor-pointer flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(settings.announcement_active)}
                  onChange={(e) => setSettings({ ...settings, announcement_active: e.target.checked })}
                  disabled={saving}
                />
                <span>Active (Show announcement banner on member dashboard)</span>
              </label>
            </div>
          </div>
        )}

        {/* Save button fixed bar / bottom row */}
        <div className="mt-6 pt-4 border-t border-line flex items-center justify-between">
          <div className="text-xs text-muted">
            All updates save directly to Supabase and propagate to all browsers and devices.
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" />
                <span>Saving to Supabase...</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
