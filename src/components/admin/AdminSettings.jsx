import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  CheckCircle,
  Megaphone,
  Loader2,
  Clock,
  Building,
  Image as ImageIcon,
  AlertCircle,
  Upload,
  Trash2,
  Sparkles
} from 'lucide-react';
import { GymStore, DEFAULT_WEEKLY_HOURS, formatTime24to12 } from '../../lib/storage.js';
import { compressAndResizeImage } from '../../lib/image.js';
import { PageHeader, SettingsField } from './AdminCommon.jsx';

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
  const [activeTab, setActiveTab] = useState('hours'); // 'hours', 'brand', 'splashes'
  const isMountedRef = useRef(true);
  const userEditedRef = useRef(false);
  const [copyNotice, setCopyNotice] = useState(false);

  const [settings, setSettings] = useState(() => {
    const s = GymStore.getSettings() || {};
    return {
      ...s,
      gym_name: s.gym_name || 'Fit Plus',
      owner_name: s.owner_name || 'Fit Plus Admin',
      phone: s.phone || s.gym_phone || '+91 8078 624 048',
      whatsapp: s.whatsapp || s.gym_whatsapp || '918078624048',
      email: s.email !== undefined ? s.email : (s.gym_email || ''),
      gym_email: s.gym_email !== undefined ? s.gym_email : (s.email || ''),
      address: s.address || s.gym_address || 'MANGLAM CITY KALWAR ROAD JAIPUR',
      currency: s.currency || '₹',
      sunday_status: s.sunday_status || 'closed',
      weekly_hours: {
        ...DEFAULT_WEEKLY_HOURS,
        ...(s.weekly_hours || {})
      },
      homepage_splash: {
        active: Boolean(s.homepage_splash?.active ?? s.homepage_splash?.enabled),
        enabled: Boolean(s.homepage_splash?.active ?? s.homepage_splash?.enabled),
        image_url: s.homepage_splash?.image_url || '',
        headline: s.homepage_splash?.headline || 'Transform Your Body & Mind',
        subtitle: s.homepage_splash?.subtitle || 'State-of-the-art training floor, expert guidance, and proven results.',
        button_text: s.homepage_splash?.button_text || 'Explore Memberships',
        button_url: s.homepage_splash?.button_url || '#memberships',
        duration: s.homepage_splash?.duration || s.homepage_splash?.duration_seconds || 7,
        duration_seconds: s.homepage_splash?.duration || s.homepage_splash?.duration_seconds || 7,
        ...(s.homepage_splash || {})
      },
      member_splash: {
        active: Boolean(s.member_splash?.active ?? s.member_splash?.enabled),
        enabled: Boolean(s.member_splash?.active ?? s.member_splash?.enabled),
        image_url: s.member_splash?.image_url || s.homepage_splash?.image_url || '',
        headline: s.member_splash?.headline || s.homepage_splash?.headline || 'Transform Your Body & Mind',
        subtitle: s.member_splash?.subtitle || s.homepage_splash?.subtitle || 'State-of-the-art training floor, expert guidance, and proven results.',
        button_text: s.member_splash?.button_text || 'View Journey',
        button_url: s.member_splash?.button_url || '#journey',
        duration: s.member_splash?.duration || s.member_splash?.duration_seconds || 7,
        duration_seconds: s.member_splash?.duration || s.member_splash?.duration_seconds || 7,
        ...(s.member_splash || {})
      },
      member_announcement: s.member_announcement || '',
      announcement_active: Boolean(s.announcement_active),
      membershipPauseEnabled: Boolean(s.membershipPauseEnabled)
    };
  });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    isMountedRef.current = true;

    // Load initial settings once on mount from the backend
    GymStore.fetchSettings()
      .then((s) => {
        if (!isMountedRef.current) return;
        // Only populate if the user hasn't edited anything yet
        if (s && !userEditedRef.current) {
          setSettings((prev) => ({
            ...prev,
            ...s,
            email: s.email !== undefined ? s.email : (s.gym_email || prev.email || ''),
            gym_email: s.gym_email !== undefined ? s.gym_email : (s.email || prev.gym_email || ''),
            phone: s.phone || s.gym_phone || prev.phone,
            gym_phone: s.gym_phone || s.phone || prev.phone,
            whatsapp: s.whatsapp || s.gym_whatsapp || prev.whatsapp,
            gym_whatsapp: s.gym_whatsapp || s.whatsapp || prev.whatsapp,
            address: s.address || s.gym_address || prev.address,
            gym_address: s.gym_address || s.address || prev.address,
            gym_name: s.gym_name || prev.gym_name,
            owner_name: s.owner_name || prev.owner_name,
            weekly_hours: s.weekly_hours ? {
              ...DEFAULT_WEEKLY_HOURS,
              ...s.weekly_hours
            } : prev.weekly_hours,
            homepage_splash: s.homepage_splash ? {
              ...prev.homepage_splash,
              ...s.homepage_splash,
              active: Boolean(s.homepage_splash.active ?? s.homepage_splash.enabled),
              enabled: Boolean(s.homepage_splash.active ?? s.homepage_splash.enabled),
            } : prev.homepage_splash,
            member_splash: s.member_splash ? {
              ...prev.member_splash,
              ...s.member_splash,
              active: Boolean(s.member_splash.active ?? s.member_splash.enabled),
              enabled: Boolean(s.member_splash.active ?? s.member_splash.enabled),
            } : prev.member_splash,
            member_announcement: s.member_announcement ?? prev.member_announcement,
            announcement_active: s.announcement_active ?? prev.announcement_active,
            membershipPauseEnabled: Boolean(s.membershipPauseEnabled ?? prev.membershipPauseEnabled)
          }));
        }
      })
      .catch(console.error);

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Hour change handler
  const handleHourChange = (dayKey, slot, field, value) => {
    userEditedRef.current = true;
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
    userEditedRef.current = true;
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
    userEditedRef.current = true;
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
    setCopyNotice(true);
    setTimeout(() => setCopyNotice(false), 3000);
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    userEditedRef.current = true;
    try {
      const { dataUrl } = await compressAndResizeImage(file, { maxWidth: 1200, maxHeight: 800, quality: 0.85 });
      setSettings((prev) => ({
        ...prev,
        homepage_splash: {
          ...prev.homepage_splash,
          image_url: dataUrl,
        },
        member_splash: {
          ...prev.member_splash,
          image_url: dataUrl,
        },
      }));
    } catch (err) {
      console.error('Failed to process banner image:', err);
      alert('Could not upload image. Please try another image file.');
    }
  };

  const handleRemoveBanner = () => {
    userEditedRef.current = true;
    setSettings((prev) => ({
      ...prev,
      homepage_splash: {
        ...prev.homepage_splash,
        image_url: '',
      },
      member_splash: {
        ...prev.member_splash,
        image_url: '',
      },
    }));
  };

  const updateSplashText = (field, value) => {
    userEditedRef.current = true;
    setSettings((prev) => ({
      ...prev,
      homepage_splash: {
        ...prev.homepage_splash,
        [field]: value,
      },
      member_splash: {
        ...prev.member_splash,
        [field]: value,
      },
    }));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (saving) return;
    setError(null);
    setSaving(true);

    try {
      const mon = settings.weekly_hours?.monday || DEFAULT_WEEKLY_HOURS.monday;
      const mStart = mon.morning?.start || mon.morning?.open || '05:00';
      const mEnd = mon.morning?.end || mon.morning?.close || '10:00';
      const eStart = mon.evening?.start || mon.evening?.open || '16:30';
      const eEnd = mon.evening?.end || mon.evening?.close || '22:30';
      const mText = `${formatTime24to12(mStart)} – ${formatTime24to12(mEnd)}`;
      const eText = `${formatTime24to12(eStart)} – ${formatTime24to12(eEnd)}`;
      const openingHoursSummary = `Morning: ${mText} · Evening: ${eText} (Mon – Sat)`;

      const hpActive = Boolean(settings.homepage_splash?.active);
      const memActive = Boolean(settings.member_splash?.active);
      const durationVal = Number(settings.homepage_splash?.duration || settings.member_splash?.duration) || 7;

      const hpSplash = {
        ...settings.homepage_splash,
        active: hpActive,
        enabled: hpActive,
        duration: durationVal,
        duration_seconds: durationVal,
      };

      const memSplash = {
        ...settings.member_splash,
        active: memActive,
        enabled: memActive,
        duration: durationVal,
        duration_seconds: durationVal,
      };

      const payload = {
        ...settings,
        email: settings.email,
        gym_email: settings.email,
        phone: settings.phone,
        gym_phone: settings.phone,
        whatsapp: settings.whatsapp,
        gym_whatsapp: settings.whatsapp,
        address: settings.address,
        gym_address: settings.address,
        homepage_splash: hpSplash,
        member_splash: memSplash,
        opening_hours: openingHoursSummary,
      };

      const updated = await GymStore.updateSettings(payload);
      if (updated) {
        setSettings((prev) => ({
          ...prev,
          ...updated,
          email: updated.email !== undefined ? updated.email : (updated.gym_email || ''),
          gym_email: updated.gym_email !== undefined ? updated.gym_email : (updated.email || ''),
        }));
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box', position: 'relative' }}>
      <PageHeader title="Settings" />

      {saved && (
        <div style={{
          margin: '0 16px 16px',
          background: 'rgba(16, 185, 129, 0.15)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          borderRadius: 10,
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: '#10B981',
          fontSize: 13,
          fontWeight: 600,
        }}>
          <CheckCircle size={16} /> Settings saved successfully!
        </div>
      )}

      {error && (
        <div style={{
          margin: '0 16px 16px',
          background: 'rgba(239, 68, 68, 0.15)',
          border: '1px solid rgba(239, 68, 68, 0.3)',
          borderRadius: 10,
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: '#EF4444',
          fontSize: 13,
          fontWeight: 600,
        }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {copyNotice && (
        <div style={{
          margin: '0 16px 16px',
          background: 'rgba(59, 130, 246, 0.15)',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          borderRadius: 10,
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          color: '#60A5FA',
          fontSize: 13,
          fontWeight: 600,
        }}>
          <CheckCircle size={16} /> Monday schedule copied to Tuesday through Saturday!
        </div>
      )}

      {/* Tabs pills */}
      <div style={{ display: 'flex', gap: 8, padding: '0 16px 14px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {[
          { id: 'hours', label: 'Operating Hours', icon: Clock },
          { id: 'brand', label: 'Gym Profile', icon: Building },
          { id: 'splashes', label: 'Splashes & Broadcasts', icon: Megaphone }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              data-tab={tab.id}
              onClick={() => {
                userEditedRef.current = true;
                setActiveTab(tab.id);
              }}
              style={{
                flexShrink: 0,
                height: 38,
                padding: '0 16px',
                borderRadius: 20,
                background: isActive ? '#3B82F6' : '#0E1424',
                border: `1px solid ${isActive ? '#3B82F6' : 'rgba(59,130,246,0.25)'}`,
                color: isActive ? '#ffffff' : '#8CA0BA',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
                boxShadow: isActive ? '0 0 14px rgba(59,130,246,0.45)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={15} color={isActive ? '#ffffff' : '#8CA0BA'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} style={{ padding: '0 16px' }}>
        {/* TAB 1: OPERATING HOURS */}
        {activeTab === 'hours' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="field-label">Weekly Schedule (Two-Box Slots)</span>
              <button
                type="button"
                onClick={copyWeekdayHoursToAll}
                className="action-btn btn-ghost"
                style={{ height: 32, padding: '0 10px', fontSize: 11 }}
              >
                Copy Mon to All
              </button>
            </div>

            {DAYS_OF_WEEK.map((day) => {
              const dayData = settings.weekly_hours?.[day.key] || DEFAULT_WEEKLY_HOURS[day.key] || {};
              const isClosed = Boolean(dayData.closed);

              return (
                <div key={day.key} className="section-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#F0F6FC' }}>{day.label}</div>
                      <div style={{ fontSize: 11, color: isClosed ? '#EF4444' : '#10B981', fontWeight: 600, marginTop: 1 }}>
                        {isClosed ? '● CLOSED / HOLIDAY' : '● OPEN (Morning + Evening)'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleClosedToggle(day.key, !isClosed)}
                      style={{
                        height: 32,
                        padding: '0 12px',
                        borderRadius: 6,
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 700,
                        background: isClosed ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                        color: isClosed ? '#10B981' : '#EF4444',
                      }}
                    >
                      {isClosed ? 'Set Open' : 'Set Closed'}
                    </button>
                  </div>

                  {!isClosed && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {/* Morning Slot */}
                      <div style={{ background: '#080C16', borderRadius: 8, padding: '10px 12px' }}>
                        <span className="field-label">🌅 Morning Slot</span>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                          <div>
                            <span style={{ fontSize: 10, color: '#5B6E8A', display: 'block', marginBottom: 2 }}>START</span>
                            <input
                              type="time"
                              value={dayData.morning?.start || dayData.morning?.open || '06:00'}
                              onChange={(e) => handleHourChange(day.key, 'morning', 'start', e.target.value)}
                              style={{
                                width: '100%',
                                height: 40,
                                background: '#0E1424',
                                border: '1px solid rgba(59,130,246,0.2)',
                                borderRadius: 6,
                                color: '#F0F6FC',
                                fontSize: 13,
                                padding: '0 8px',
                                boxSizing: 'border-box',
                                outline: 'none',
                              }}
                            />
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: '#5B6E8A', display: 'block', marginBottom: 2 }}>END</span>
                            <input
                              type="time"
                              value={dayData.morning?.end || dayData.morning?.close || '10:00'}
                              onChange={(e) => handleHourChange(day.key, 'morning', 'end', e.target.value)}
                              style={{
                                width: '100%',
                                height: 40,
                                background: '#0E1424',
                                border: '1px solid rgba(59,130,246,0.2)',
                                borderRadius: 6,
                                color: '#F0F6FC',
                                fontSize: 13,
                                padding: '0 8px',
                                boxSizing: 'border-box',
                                outline: 'none',
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Evening Slot */}
                      <div style={{ background: '#080C16', borderRadius: 8, padding: '10px 12px' }}>
                        <span className="field-label">🌆 Evening Slot</span>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                          <div>
                            <span style={{ fontSize: 10, color: '#5B6E8A', display: 'block', marginBottom: 2 }}>START</span>
                            <input
                              type="time"
                              value={dayData.evening?.start || dayData.evening?.open || '17:30'}
                              onChange={(e) => handleHourChange(day.key, 'evening', 'start', e.target.value)}
                              style={{
                                width: '100%',
                                height: 40,
                                background: '#0E1424',
                                border: '1px solid rgba(59,130,246,0.2)',
                                borderRadius: 6,
                                color: '#F0F6FC',
                                fontSize: 13,
                                padding: '0 8px',
                                boxSizing: 'border-box',
                                outline: 'none',
                              }}
                            />
                          </div>
                          <div>
                            <span style={{ fontSize: 10, color: '#5B6E8A', display: 'block', marginBottom: 2 }}>END</span>
                            <input
                              type="time"
                              value={dayData.evening?.end || dayData.evening?.close || '22:30'}
                              onChange={(e) => handleHourChange(day.key, 'evening', 'end', e.target.value)}
                              style={{
                                width: '100%',
                                height: 40,
                                background: '#0E1424',
                                border: '1px solid rgba(59,130,246,0.2)',
                                borderRadius: 6,
                                color: '#F0F6FC',
                                fontSize: 13,
                                padding: '0 8px',
                                boxSizing: 'border-box',
                                outline: 'none',
                              }}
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
        )}

        {/* TAB 2: GYM PROFILE */}
        {activeTab === 'brand' && (
          <div className="section-card">
            <SettingsField
              label="Gym Name"
              value={settings.gym_name || ''}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, gym_name: v });
              }}
              placeholder="Fit Plus"
            />
            <SettingsField
              label="Owner / Admin Name"
              value={settings.owner_name || ''}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, owner_name: v });
              }}
              placeholder="Fit Plus Admin"
            />
            <SettingsField
              label="Phone Number"
              value={settings.phone || ''}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, phone: v, gym_phone: v });
              }}
              placeholder="+91 8078 624 048"
            />
            <SettingsField
              label="WhatsApp Number (With country code)"
              value={settings.whatsapp || ''}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, whatsapp: v, gym_whatsapp: v });
              }}
              placeholder="918078624048"
            />
            <SettingsField
              label="Support Email"
              value={settings.email ?? ''}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, email: v, gym_email: v });
              }}
              placeholder="contact@fitplus.in"
            />
            <SettingsField
              label="Floor Address"
              value={settings.address || ''}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, address: v, gym_address: v });
              }}
              placeholder="MANGLAM CITY KALWAR ROAD JAIPUR"
            />
            <SettingsField
              label="Currency Symbol"
              value={settings.currency || '₹'}
              onChange={(v) => {
                userEditedRef.current = true;
                setSettings({ ...settings, currency: v });
              }}
              placeholder="₹"
            />

            {/* Membership Pause Feature Toggle */}
            <div style={{
              marginTop: 16,
              padding: '14px 16px',
              background: '#080C16',
              border: '1px solid rgba(59, 130, 246, 0.2)',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#F0F6FC' }}>
                  Membership Pause Feature
                </div>
                <div style={{ fontSize: 12, color: '#8CA0BA', marginTop: 2 }}>
                  Allow members to request membership pause
                </div>
              </div>
              <label style={{ position: 'relative', display: 'inline-block', width: 44, height: 24, cursor: 'pointer', flexShrink: 0 }}>
                <input
                  type="checkbox"
                  checked={Boolean(settings.membershipPauseEnabled)}
                  onChange={(e) => {
                    userEditedRef.current = true;
                    setSettings({ ...settings, membershipPauseEnabled: e.target.checked });
                  }}
                  style={{ opacity: 0, width: 0, height: 0 }}
                />
                <span style={{
                  position: 'absolute',
                  cursor: 'pointer',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: settings.membershipPauseEnabled ? '#3B82F6' : '#1E293B',
                  transition: '0.2s',
                  borderRadius: 24,
                  display: 'block'
                }}>
                  <span style={{
                    position: 'absolute',
                    content: '""',
                    height: 18,
                    width: 18,
                    left: settings.membershipPauseEnabled ? 23 : 3,
                    bottom: 3,
                    backgroundColor: '#ffffff',
                    transition: '0.2s',
                    borderRadius: '50%',
                    display: 'block'
                  }} />
                </span>
              </label>
            </div>
          </div>
        )}

        {/* TAB 3: SPLASHES & ANNOUNCEMENTS */}
        {activeTab === 'splashes' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* CARD 1: PROMOTIONAL SPLASH POPUP */}
            <div className="section-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Sparkles size={18} style={{ color: '#3B82F6' }} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#F0F6FC' }}>
                  Promotional Splash Popup
                </h3>
              </div>
              <p style={{ margin: '0 0 16px', fontSize: 12, color: '#8CA0BA', lineHeight: 1.4 }}>
                A modal popup with a banner image, title, message, and auto-fade countdown timer.
              </p>

              {/* Checkboxes: Show on Member Panel & Show on Homepage */}
              <div
                style={{
                  background: 'rgba(59, 130, 246, 0.06)',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                  borderRadius: 10,
                  padding: '14px',
                  marginBottom: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: '#93C5FD', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                  Target Destinations (Select any or both)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.homepage_splash?.active)}
                      onChange={(e) => {
                        userEditedRef.current = true;
                        setSettings((prev) => ({
                          ...prev,
                          homepage_splash: {
                            ...prev.homepage_splash,
                            active: e.target.checked,
                            enabled: e.target.checked,
                          },
                        }));
                      }}
                      style={{ width: 18, height: 18, accentColor: '#3B82F6', cursor: 'pointer', marginTop: 2 }}
                    />
                    <div>
                      <span style={{ fontSize: 13, color: '#F0F6FC', fontWeight: 600 }}>
                        Show on Homepage
                      </span>
                      <span style={{ display: 'block', fontSize: 11, color: '#8CA0BA', marginTop: 1 }}>
                        Displays popup to visitors upon landing on the public website
                      </span>
                    </div>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(settings.member_splash?.active)}
                      onChange={(e) => {
                        userEditedRef.current = true;
                        setSettings((prev) => ({
                          ...prev,
                          member_splash: {
                            ...prev.member_splash,
                            active: e.target.checked,
                            enabled: e.target.checked,
                          },
                        }));
                      }}
                      style={{ width: 18, height: 18, accentColor: '#3B82F6', cursor: 'pointer', marginTop: 2 }}
                    />
                    <div>
                      <span style={{ fontSize: 13, color: '#F0F6FC', fontWeight: 600 }}>
                        Show on Member Panel
                      </span>
                      <span style={{ display: 'block', fontSize: 11, color: '#8CA0BA', marginTop: 1 }}>
                        Displays popup to members when logging in to their member dashboard
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Title / Headline */}
              <div style={{ marginBottom: 14 }}>
                <span className="field-label">Banner Headline / Title</span>
                <input
                  type="text"
                  value={settings.homepage_splash?.headline || settings.member_splash?.headline || ''}
                  onChange={(e) => updateSplashText('headline', e.target.value)}
                  placeholder="e.g. Summer Fitness Fest 2026!"
                  style={{
                    width: '100%',
                    height: 42,
                    background: '#0E1424',
                    border: '1px solid rgba(59,130,246,0.2)',
                    borderRadius: 8,
                    color: '#F0F6FC',
                    fontSize: 14,
                    padding: '0 12px',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Subtitle / Message */}
              <div style={{ marginBottom: 14 }}>
                <span className="field-label">Banner Subtitle / Message</span>
                <textarea
                  rows={3}
                  value={settings.homepage_splash?.subtitle || settings.member_splash?.subtitle || ''}
                  onChange={(e) => updateSplashText('subtitle', e.target.value)}
                  placeholder="e.g. Get 20% off all quarterly memberships this week only. Check in daily to unlock rewards."
                  style={{
                    width: '100%',
                    background: '#0E1424',
                    border: '1px solid rgba(59,130,246,0.2)',
                    borderRadius: 8,
                    color: '#F0F6FC',
                    fontSize: 13,
                    padding: '10px 12px',
                    boxSizing: 'border-box',
                    outline: 'none',
                    lineHeight: 1.5,
                  }}
                />
              </div>

              {/* Banner Image Upload & Preview */}
              <div style={{ marginBottom: 16 }}>
                <span className="field-label">Banner Image (Optional)</span>

                {(settings.homepage_splash?.image_url || settings.member_splash?.image_url) ? (
                  <div
                    style={{
                      position: 'relative',
                      borderRadius: 10,
                      overflow: 'hidden',
                      border: '1px solid rgba(59,130,246,0.3)',
                      marginBottom: 10,
                      background: '#070C18',
                    }}
                  >
                    <img
                      src={settings.homepage_splash?.image_url || settings.member_splash?.image_url}
                      alt="Banner Preview"
                      style={{
                        width: '100%',
                        maxHeight: 160,
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleRemoveBanner}
                      style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        background: 'rgba(239, 68, 68, 0.9)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 6,
                        padding: '5px 10px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        boxShadow: '0 2px 8px rgba(0,0,0,0.5)',
                      }}
                    >
                      <Trash2 size={12} /> Remove Image
                    </button>
                  </div>
                ) : null}

                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      background: '#1A233A',
                      border: '1px solid rgba(59,130,246,0.3)',
                      borderRadius: 8,
                      padding: '8px 14px',
                      fontSize: 12,
                      fontWeight: 600,
                      color: '#93C5FD',
                      cursor: 'pointer',
                    }}
                  >
                    <Upload size={14} />
                    <span>Upload Banner Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <span style={{ fontSize: 11, color: '#5B6E8A' }}>PNG, JPG or WebP (Auto-compressed)</span>
                </div>
              </div>

              {/* Duration in seconds & Button Text */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <span className="field-label">Auto-Fade (Seconds)</span>
                  <input
                    type="number"
                    min="3"
                    max="30"
                    value={settings.homepage_splash?.duration || settings.member_splash?.duration || 7}
                    onChange={(e) => updateSplashText('duration', parseInt(e.target.value, 10) || 7)}
                    style={{
                      width: '100%',
                      height: 42,
                      background: '#0E1424',
                      border: '1px solid rgba(59,130,246,0.2)',
                      borderRadius: 8,
                      color: '#F0F6FC',
                      fontSize: 14,
                      padding: '0 12px',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>
                <div>
                  <span className="field-label">Action Button Text</span>
                  <input
                    type="text"
                    value={settings.homepage_splash?.button_text || 'Explore Memberships'}
                    onChange={(e) => updateSplashText('button_text', e.target.value)}
                    placeholder="Explore Memberships"
                    style={{
                      width: '100%',
                      height: 42,
                      background: '#0E1424',
                      border: '1px solid rgba(59,130,246,0.2)',
                      borderRadius: 8,
                      color: '#F0F6FC',
                      fontSize: 14,
                      padding: '0 12px',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* CARD 2: STICKY BROADCAST NOTICE */}
            <div className="section-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Megaphone size={18} style={{ color: '#F59E0B' }} />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#F0F6FC' }}>
                  Member Dashboard Broadcast Ribbon
                </h3>
              </div>
              <p style={{ margin: '0 0 14px', fontSize: 12, color: '#8CA0BA', lineHeight: 1.4 }}>
                Persistent announcement ribbon displayed at the top of the member portal.
              </p>

              <div style={{ marginBottom: 14 }}>
                <textarea
                  rows={3}
                  value={settings.member_announcement}
                  onChange={(e) => {
                    userEditedRef.current = true;
                    setSettings({ ...settings, member_announcement: e.target.value });
                  }}
                  placeholder="e.g. Welcome to Fit Plus! Training floor is active. Check in daily to build your streak!"
                  style={{
                    width: '100%',
                    background: '#0E1424',
                    border: '1px solid rgba(59,130,246,0.2)',
                    borderRadius: 10,
                    color: '#F0F6FC',
                    fontSize: 13,
                    padding: '12px 14px',
                    boxSizing: 'border-box',
                    outline: 'none',
                    lineHeight: 1.5,
                  }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={settings.announcement_active}
                  onChange={(e) => {
                    userEditedRef.current = true;
                    setSettings({ ...settings, announcement_active: e.target.checked });
                  }}
                  style={{ width: 18, height: 18, accentColor: '#F59E0B', cursor: 'pointer' }}
                />
                <span style={{ fontSize: 13, color: '#F0F6FC', fontWeight: 600 }}>
                  Broadcast is Active (Visible on Member Portals)
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Save button — always at bottom, always visible (Sticky Bottom Bar) */}
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            padding: '16px',
            background: 'linear-gradient(to top, #040711 75%, transparent)',
            zIndex: 40,
            margin: '0 -16px',
          }}
        >
          <button
            type="submit"
            disabled={saving}
            style={{
              width: '100%',
              height: 52,
              background: '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: 12,
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
              letterSpacing: 0.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 4px 20px rgba(59,130,246,0.4)',
            }}
          >
            {saving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save size={18} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
