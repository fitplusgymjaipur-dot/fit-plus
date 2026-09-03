import React, { useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';
import { GymStore } from '../../lib/storage';

export default function AdminSettings() {
  const [settings, setSettings] = useState(GymStore.getSettings());
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    GymStore.updateSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">PREFERENCES</span>
          <h1 className="admin-page-title">Gym Settings</h1>
          <p className="admin-page-sub">
            Manage contact channels, hours, and automated reminder parameters across the Fit Plus system.
          </p>
        </div>
      </div>

      {saved && (
        <div className="form-success-banner mb-4">
          <CheckCircle size={16} /> Settings saved successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="admin-panel-card admin-form-grid">
        <div className="form-section-title">Brand & Contact Details</div>

        <div className="form-group">
          <label>Gym Brand Name</label>
          <input
            type="text"
            value={settings.gym_name}
            onChange={(e) => setSettings({ ...settings, gym_name: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Phone Number (for direct calls)</label>
          <input
            type="text"
            value={settings.phone}
            onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Owner WhatsApp Number (e.g. 919999999999)</label>
          <input
            type="text"
            value={settings.whatsapp}
            onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Contact Email</label>
          <input
            type="email"
            value={settings.email}
            onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            required
          />
        </div>

        <div className="form-section-title mt-4">Facility Hours & Operations</div>

        <div className="form-group">
          <label>Operating Hours</label>
          <input
            type="text"
            value={settings.opening_hours}
            onChange={(e) => setSettings({ ...settings, opening_hours: e.target.value })}
            required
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
          />
        </div>

        <div className="form-group full-width">
          <label>Physical Address</label>
          <input
            type="text"
            value={settings.address}
            onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            required
          />
        </div>

        <div className="modal-actions-row full-width mt-4">
          <button type="submit" className="btn-primary">
            <Save size={16} /> Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
