import React, { useState } from 'react';
import { Plus, Check, Edit2, Save } from 'lucide-react';
import { GymStore } from '../../lib/storage';
import { formatCurrency } from '../../lib/invoice';

export default function AdminPlans() {
  const [plans, setPlans] = useState(GymStore.getAllPlans());
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: '',
    amount: 1000,
    duration_months: 1,
    tag: 'STANDARD',
    features: 'Full gym floor access, Locker access, Trainer guidance'
  });

  const reload = () => {
    setPlans(GymStore.getAllPlans());
  };

  const startEdit = (plan) => {
    setEditingPlanId(plan.id);
    setEditFormData({
      name: plan.name,
      amount: plan.amount,
      duration_months: plan.duration_months,
      tag: plan.tag || ''
    });
  };

  const saveEdit = (id) => {
    GymStore.updatePlan(id, editFormData);
    setEditingPlanId(null);
    reload();
  };

  const handleToggleActive = (id, curActive) => {
    GymStore.updatePlan(id, { active: !curActive });
    reload();
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const featArray = newPlan.features.split(',').map((f) => f.trim()).filter(Boolean);
    GymStore.addPlan({
      name: newPlan.name,
      amount: Number(newPlan.amount),
      duration_months: Number(newPlan.duration_months),
      tag: newPlan.tag,
      features: featArray
    });
    setShowAddForm(false);
    setNewPlan({
      name: '',
      amount: 1000,
      duration_months: 1,
      tag: 'STANDARD',
      features: 'Full gym floor access, Locker access, Trainer guidance'
    });
    reload();
  };

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">CATALOG</span>
          <h1 className="admin-page-title">Membership Plans</h1>
          <p className="admin-page-sub">
            Configure public and admin membership packages. Changes apply to future sales; historical records remain unchanged.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
          <Plus size={16} /> Add New Plan
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="admin-panel-card mb-6 admin-form-grid">
          <div className="form-section-title">New Membership Package</div>

          <div className="form-group">
            <label>Plan Name *</label>
            <input
              type="text"
              placeholder="e.g. 6 MONTHS PREMIUM"
              value={newPlan.name}
              onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Standard Price (₹) *</label>
            <input
              type="number"
              value={newPlan.amount}
              onChange={(e) => setNewPlan({ ...newPlan, amount: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Duration (Months) *</label>
            <input
              type="number"
              min="1"
              max="36"
              value={newPlan.duration_months}
              onChange={(e) => setNewPlan({ ...newPlan, duration_months: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Badge / Tag</label>
            <input
              type="text"
              placeholder="e.g. BEST VALUE"
              value={newPlan.tag}
              onChange={(e) => setNewPlan({ ...newPlan, tag: e.target.value })}
            />
          </div>

          <div className="form-group full-width">
            <label>Features (Comma-separated)</label>
            <input
              type="text"
              value={newPlan.features}
              onChange={(e) => setNewPlan({ ...newPlan, features: e.target.value })}
            />
          </div>

          <div className="modal-actions-row full-width mt-3">
            <button type="button" className="btn-ghost" onClick={() => setShowAddForm(false)}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Plan
            </button>
          </div>
        </form>
      )}

      <div className="admin-plans-grid">
        {plans.map((p) => {
          const isEditing = editingPlanId === p.id;

          return (
            <div key={p.id} className={`admin-plan-card ${!p.active ? 'opacity-60' : ''}`}>
              <div className="card-top-row">
                <span className="plan-badge-tag">{p.tag || 'PLAN'}</span>
                <div className="flex items-center gap-2">
                  <button
                    className="btn-link-sm"
                    onClick={() => handleToggleActive(p.id, p.active)}
                  >
                    {p.active ? 'Active' : 'Disabled'}
                  </button>
                </div>
              </div>

              {!isEditing ? (
                <>
                  <h3 className="plan-card-name">{p.name}</h3>
                  <div className="plan-card-price">
                    {p.amount > 0 ? formatCurrency(p.amount) : 'Custom'}
                    <span className="text-xs text-muted font-normal ml-1">
                      {p.duration_months > 0 ? `/ ${p.duration_months} Mo` : ''}
                    </span>
                  </div>

                  <ul className="plan-card-features">
                    {(p.features || []).map((feat, i) => (
                      <li key={i}>
                        <Check size={14} className="text-green" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button className="btn-ghost-sm w-full mt-4" onClick={() => startEdit(p)}>
                    <Edit2 size={13} /> Edit Pricing
                  </button>
                </>
              ) : (
                <div className="space-y-3 mt-3">
                  <div>
                    <label className="text-xs">Name</label>
                    <input
                      type="text"
                      value={editFormData.name}
                      onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                      className="input-clean"
                    />
                  </div>
                  <div>
                    <label className="text-xs">Amount (₹)</label>
                    <input
                      type="number"
                      value={editFormData.amount}
                      onChange={(e) => setEditFormData({ ...editFormData, amount: Number(e.target.value) })}
                      className="input-clean"
                    />
                  </div>
                  <div>
                    <label className="text-xs">Duration (Months)</label>
                    <input
                      type="number"
                      value={editFormData.duration_months}
                      onChange={(e) => setEditFormData({ ...editFormData, duration_months: Number(e.target.value) })}
                      className="input-clean"
                    />
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button className="btn-primary-sm w-full" onClick={() => saveEdit(p.id)}>
                      <Save size={14} /> Save
                    </button>
                    <button className="btn-ghost-sm" onClick={() => setEditingPlanId(null)}>
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
