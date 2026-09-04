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
      owner_name: s.owner_name || 'Raj Bhaiya',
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
  const [uploadingSplash, setUploadingSplash] = useState(null); // 'homepage' | 'member' | null

  // Weekly hours helpers
  const handleHourChange = (dayKey, slot, field, value) => {
    setSettings((prev) => {
      const curDay = prev.weekly_hours?.[dayKey] || { ...DEFAULT_WEEKLY_HOURS[dayKey] };
      const curSlot = curDay[slot] || { start: '06:00', end: '11:00' };
      return {
        ...prev,
        weekly_hours: {
          ...prev.weekly_hours,
          [dayKey]: {
            ...curDay,
            [slot]: {
              ...curSlot,
              [field]: value
            }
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
    setSaving(true);

    try {
      // Auto-compute opening hours summary text for backward compatibility
      const mon = settings.weekly_hours?.monday || DEFAULT_WEEKLY_HOURS.monday;
      const mText = `${formatTime24to12(mon.morning.start)} – ${formatTime24to12(mon.morning.end)}`;
      const eText = `${formatTime24to12(mon.evening.start)} – ${formatTime24to12(mon.evening.end)}`;
      const openingHoursSummary = `Morning: ${mText} · Evening: ${eText} (Mon – Sat)`;

      const payload = {
        ...settings,
        opening_hours: openingHoursSummary
      };

      await GymStore.updateSettings(payload);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      alert(err.message || 'Failed to save settings.');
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

            <div className="hours-editor-grid">
              {DAYS_OF_WEEK.map(({ key, label }) => {
                const dayConfig = settings.weekly_hours?.[key] || DEFAULT_WEEKLY_HOURS[key];
                const isClosed = Boolean(dayConfig.closed);

                return (
                  <div
                    key={key}
                    className={`day-hours-row p-3 rounded-lg border mb-3 ${
                      isClosed ? 'border-red/30 bg-red/5 opacity-85' : 'border-line bg-dark/40'
                    }`}
                    style={{ background: isClosed ? 'rgba(255, 68, 68, 0.04)' : 'rgba(255, 255, 255, 0.02)' }}
                  >
                    <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <strong className="text-sm text-white font-bold w-24">{label}</strong>
                        {isClosed ? (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded text-red bg-red/10 border border-red/30">
                            CLOSED / HOLIDAY
                          </span>
                        ) : (
                          <span className="text-xs font-semibold px-2 py-0.5 rounded text-green bg-green/10 border border-green/30">
                            OPEN (2 SESSIONS)
                          </span>
                        )}
                      </div>

                      <label className="cursor-pointer flex items-center gap-2 text-xs text-muted hover:text-white">
                        <input
                          type="checkbox"
                          checked={isClosed}
                          onChange={(e) => handleClosedToggle(key, e.target.checked)}
                          disabled={saving}
                        />
                        <span>Mark as Closed / Holiday</span>
                      </label>
                    </div>

                    {!isClosed && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2 pt-2 border-t border-line/40">
                        {/* Morning Slot Box */}
                        <div className="session-time-box p-2.5 rounded bg-black/30 border border-line/50">
                          <span className="text-xs font-bold text-green uppercase tracking-wide block mb-1.5">
                            🌅 Morning Session
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="flex-1">
                              <label className="text-[10px] text-muted block">Opens</label>
                              <input
                                type="time"
                                value={dayConfig.morning?.start || '06:00'}
                                onChange={(e) => handleHourChange(key, 'morning', 'start', e.target.value)}
                                className="time-input w-full text-xs p-1 rounded bg-black border border-line text-white"
                                disabled={saving}
                              />
                            </div>
                            <span className="text-muted text-xs mt-3">to</span>
                            <div className="flex-1">
                              <label className="text-[10px] text-muted block">Closes</label>
                              <input
                                type="time"
                                value={dayConfig.morning?.end || '11:00'}
                                onChange={(e) => handleHourChange(key, 'morning', 'end', e.target.value)}
                                className="time-input w-full text-xs p-1 rounded bg-black border border-line text-white"
                                disabled={saving}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Evening Slot Box */}
                        <div className="session-time-box p-2.5 rounded bg-black/30 border border-line/50">
                          <span className="text-xs font-bold text-orange uppercase tracking-wide block mb-1.5">
                            🌆 Evening Session
                          </span>
                          <div className="flex items-center gap-2">
                            <div className="flex-1">
                              <label className="text-[10px] text-muted block">Opens</label>
                              <input
                                type="time"
                                value={dayConfig.evening?.start || '17:00'}
                                onChange={(e) => handleHourChange(key, 'evening', 'start', e.target.value)}
                                className="time-input w-full text-xs p-1 rounded bg-black border border-line text-white"
                                disabled={saving}
                              />
                            </div>
                            <span className="text-muted text-xs mt-3">to</span>
                            <div className="flex-1">
                              <label className="text-[10px] text-muted block">Closes</label>
                              <input
                                type="time"
                                value={dayConfig.evening?.end || '22:00'}
                                onChange={(e) => handleHourChange(key, 'evening', 'end', e.target.value)}
                                className="time-input w-full text-xs p-1 rounded bg-black border border-line text-white"
                                disabled={saving}
                              />
                            </div>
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
                  <div className="mt-3 p-2 rounded border border-line bg-black/40 max-w-sm">
                    <img
                      src={settings.homepage_splash.image_url}
                      alt="Public Splash Preview"
                      className="w-full h-32 object-cover rounded"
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
                  <div className="mt-3 p-2 rounded border border-line bg-black/40 max-w-sm">
                    <img
                      src={settings.member_splash.image_url}
                      alt="Member Splash Preview"
                      className="w-full h-32 object-cover rounded"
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
