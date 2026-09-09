import React, { useState } from 'react';
import {
  Save,
  CheckCircle,
  Megaphone,
  Loader2,
  Clock,
  Building,
  Image as ImageIcon,
  AlertCircle
} from 'lucide-react';
import { GymStore, DEFAULT_WEEKLY_HOURS, formatTime24to12 } from '../../lib/storage.js';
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
  const [settings, setSettings] = useState(() => {
    const s = GymStore.getSettings();
    return {
      ...s,
      gym_name: s.gym_name || 'Fit Plus',
      owner_name: s.owner_name || 'Admin',
      phone: s.phone || '+91 92576 88282',
      whatsapp: s.whatsapp || '+91 92576 88282',
      email: s.email || 'contact@fitplusgym.com',
      address: s.address || 'Sector 14, Jaipur, Rajasthan',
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
      member_announcement: s.member_announcement || '',
      announcement_active: Boolean(s.announcement_active)
    };
  });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Hour change handler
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
    alert('Monday hours copied to Tuesday through Saturday!');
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

      {/* Tabs pills */}
      <div style={{ display: 'flex', gap: 8, padding: '0 16px 14px', overflowX: 'auto', scrollbarWidth: 'none' }}>
        {[
          { id: 'hours', label: 'Operating Hours', icon: Clock },
          { id: 'brand', label: 'Gym Profile', icon: Building },
          { id: 'splashes', label: 'Announcements', icon: Megaphone }
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flexShrink: 0,
                height: 36,
                padding: '0 14px',
                borderRadius: 20,
                background: isActive ? '#3B82F6' : '#0E1424',
                border: `1px solid ${isActive ? '#3B82F6' : 'rgba(59,130,246,0.2)'}`,
                color: isActive ? 'white' : '#8CA0BA',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Icon size={14} />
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
              value={settings.gym_name}
              onChange={(v) => setSettings({ ...settings, gym_name: v })}
              placeholder="Fit Plus"
            />
            <SettingsField
              label="Owner / Admin Name"
              value={settings.owner_name}
              onChange={(v) => setSettings({ ...settings, owner_name: v })}
              placeholder="Gym Owner"
            />
            <SettingsField
              label="Phone Number"
              value={settings.phone}
              onChange={(v) => setSettings({ ...settings, phone: v })}
              placeholder="+91 92576 88282"
            />
            <SettingsField
              label="WhatsApp Number (With country code)"
              value={settings.whatsapp}
              onChange={(v) => setSettings({ ...settings, whatsapp: v })}
              placeholder="+91 92576 88282"
            />
            <SettingsField
              label="Support Email"
              value={settings.email}
              onChange={(v) => setSettings({ ...settings, email: v })}
              placeholder="contact@fitplusgym.com"
            />
            <SettingsField
              label="Floor Address"
              value={settings.address}
              onChange={(v) => setSettings({ ...settings, address: v })}
              placeholder="Plot 42, Sector 14, Near City Park, Jaipur"
            />
            <SettingsField
              label="Currency Symbol"
              value={settings.currency}
              onChange={(v) => setSettings({ ...settings, currency: v })}
              placeholder="₹"
            />
          </div>
        )}

        {/* TAB 3: ANNOUNCEMENTS */}
        {activeTab === 'splashes' && (
          <div className="section-card">
            <div style={{ marginBottom: 16 }}>
              <span className="field-label">Member Dashboard Broadcast Notice</span>
              <textarea
                rows={4}
                value={settings.member_announcement}
                onChange={(e) => setSettings({ ...settings, member_announcement: e.target.value })}
                placeholder="e.g. Welcome to Fit Plus! Training floor is active. Check in daily to build your streak!"
                style={{
                  width: '100%',
                  background: '#0E1424',
                  border: '1px solid rgba(59,130,246,0.2)',
                  borderRadius: 10,
                  color: '#F0F6FC',
                  fontSize: 14,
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
                onChange={(e) => setSettings({ ...settings, announcement_active: e.target.checked })}
                style={{ width: 18, height: 18, accentColor: '#3B82F6' }}
              />
              <span style={{ fontSize: 13, color: '#F0F6FC', fontWeight: 600 }}>
                Broadcast is Active (Visible on Member Portals)
              </span>
            </label>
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
