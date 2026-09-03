import React, { useState } from 'react';
import { Save, CheckCircle, Megaphone, Loader2 } from 'lucide-react';
import { GymStore } from '../../lib/storage.js';

export default function AdminSettings() {
  const [settings, setSettings] = useState(() => GymStore.getSettings());
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      GymStore.updateSettings(settings);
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
          <span className="eyebrow">PREFERENCES</span>
          <h1 className="admin-page-title">Gym Settings</h1>
          <p className="admin-page-sub">
            Manage contact channels, hours, member announcements, and automated reminder parameters across Fit Plus.
          </p>
        </div>
      </div>

      {saved && (
        <div className="form-success-banner mb-4">
          <CheckCircle size={16} /> Settings saved successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="admin-panel-card admin-form-grid">
        {/* Member Portal Announcement */}
        <div className="form-section-title flex items-center gap-2">
          <Megaphone size={16} className="text-green" />
          <span>Member Portal Announcement Banner</span>
        </div>

        <div className="form-group full-width">
          <label>Announcement Message (Displayed to active members)</label>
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
            <span>Active (Show banner on member dashboard)</span>
          </label>
        </div>

        {/* Brand & Contact Details */}
        <div className="form-section-title mt-4">Brand & Contact Details</div>

        <div className="form-group">
          <label>Gym Brand Name</label>
          <input
            type="text"
            value={settings.gym_name}
            onChange={(e) => setSettings({ ...settings, gym_name: e.target.value })}
            required
            disabled={saving}
          />
        </div>

        <div className="form-group">
          <label>Phone Number (for direct calls)</label>
          <input
            type="text"
            value={settings.phone}
            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            required
            disabled={saving}
          />
        </div>

        <div className="form-group">
          <label>Owner WhatsApp Number (e.g. 919999999999)</label>
          <input
            type="text"
            value={settings.whatsapp}
            onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
            required
            disabled={saving}
          />
        </div>

        <div className="form-group">
          <label>Contact Email</label>
          <input
            type="email"
            value={settings.email}
            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            required
            disabled={saving}
          />
        </div>

        {/* Operations & Timing */}
        <div className="form-section-title mt-4">Facility Hours & Operations</div>

        <div className="form-group">
          <label>Operating Hours</label>
          <input
            type="text"
            value={settings.opening_hours}
            onChange={(e) => setSettings({ ...settings, opening_hours: e.target.value })}
            required
            disabled={saving}
          />
        </div>

        <div className="form-group">
          <label>Expiry Reminder Alert Threshold (Days)</label>
          <input
            type="number"
            min="1"
            max="30"
            value={settings.reminder_days_threshold || 7}
            onChange={(e) => setSettings({ ...settings, reminder_days_threshold: Number(e.target.value) })}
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
            onChange={(e) => setSettings({ ...settings, pending_payment_reminder_days: Number(e.target.value) })}
            required
            disabled={saving}
          />
        </div>

        <div className="form-group full-width">
          <label>Physical Address</label>
          <input
            type="text"
            value={settings.address}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            required
            disabled={saving}
          />
        </div>

        <div className="modal-actions-row full-width mt-4">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin mr-2" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <>
                <Save size={16} />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
