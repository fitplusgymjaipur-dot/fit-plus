import React, { useState, useEffect } from 'react';
import { Plus, Check, Edit2, Save, Trash2, X, Star, Loader2, Sparkles } from 'lucide-react';
import { GymStore, STANDARD_PLAN_BENEFITS } from '../../lib/storage.js';
import { formatCurrency } from '../../lib/invoice.js';

export default function AdminPlans() {
  const [plans, setPlans] = useState(() => GymStore.getAllPlans());
  const [editingPlan, setEditingPlan] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state for Add Plan
  const [newPlan, setNewPlan] = useState({
    name: '',
    amount: 1000,
    duration_months: 1,
    tag: 'Best for everyday athletes',
    description: 'Full training floor privileges.',
    featuresText: STANDARD_PLAN_BENEFITS.join('\n'),
    active: true,
    featured: false,
    display_order: 1
  });

  const reload = () => {
    setPlans(GymStore.getAllPlans());
  };

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      reload();
    });
    return unsubscribe;
  }, []);

  const handleStartEdit = (plan) => {
    setEditingPlan({
      ...plan,
      display_order: plan.display_order || 1,
      featuresText: (plan.features || STANDARD_PLAN_BENEFITS).join('\n')
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingPlan || saving) return;
    setSaving(true);

    try {
      const featArray = editingPlan.featuresText
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f.length > 0 && !f.toLowerCase().includes('locker'));

      await GymStore.updatePlan(editingPlan.id, {
        name: editingPlan.name.trim().toUpperCase(),
        amount: Number(editingPlan.amount),
        duration_months: Number(editingPlan.duration_months),
        tag: (editingPlan.tag || 'Best for everyday athletes').trim(),
        description: editingPlan.description.trim(),
        features: featArray.length > 0 ? featArray : [...STANDARD_PLAN_BENEFITS],
        active: Boolean(editingPlan.active),
        featured: Boolean(editingPlan.featured),
        display_order: Number(editingPlan.display_order) || 1
      });

      setEditingPlan(null);
      reload();
    } catch (err) {
      alert(err.message || 'Failed to save plan changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (id, curActive) => {
    try {
      await GymStore.updatePlan(id, { active: !curActive });
      reload();
    } catch (err) {
      alert(err.message || 'Failed to toggle plan state.');
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      const featArray = newPlan.featuresText
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f.length > 0 && !f.toLowerCase().includes('locker'));

      await GymStore.addPlan({
        name: newPlan.name.trim().toUpperCase(),
        amount: Number(newPlan.amount),
        duration_months: Number(newPlan.duration_months),
        tag: (newPlan.tag || 'Best for everyday athletes').trim(),
        description: newPlan.description.trim(),
        features: featArray.length > 0 ? featArray : [...STANDARD_PLAN_BENEFITS],
        active: Boolean(newPlan.active),
        featured: Boolean(newPlan.featured),
        display_order: Number(newPlan.display_order) || 1
      });

      setShowAddModal(false);
      setNewPlan({
        name: '',
        amount: 1000,
        duration_months: 1,
        tag: 'Best for everyday athletes',
        description: 'Full training floor privileges.',
        featuresText: STANDARD_PLAN_BENEFITS.join('\n'),
        active: true,
        featured: false,
        display_order: 1
      });
      reload();
    } catch (err) {
      alert(err.message || 'Failed to create plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePlan = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete '${name}'? This will remove it from future sales.`)) {
      try {
        await GymStore.deletePlan(id);
        reload();
      } catch (err) {
        alert(err.message || 'Failed to delete plan.');
      }
    }
  };

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">CATALOG</span>
          <h1 className="admin-page-title">Membership Plans</h1>
          <p className="admin-page-sub">
            Configure public membership packages. Clean benefit structure without locker access. Updates sync immediately to the website.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> + Add Plan
        </button>
      </div>

      {/* Plans List Grid */}
      <div className="admin-plans-grid">
        {plans.map((p) => (
          <div key={p.id} className={`admin-plan-card ${!p.active ? 'opacity-60' : ''}`}>
            <div className="card-top-row">
              <div className="flex items-center gap-2">
                <span className="plan-badge-tag">{p.tag || 'PLAN'}</span>
                <span className="text-xs text-muted font-mono px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  Order: #{p.display_order ?? 1}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {p.featured && (
                  <span className="featured-pill flex items-center gap-1 text-xs text-orange font-bold">
                    <Star size={12} className="fill-orange text-orange" /> Featured
                  </span>
                )}
                <button
                  className={`btn-link-sm ${p.active ? 'text-green' : 'text-muted'}`}
                  onClick={() => handleToggleActive(p.id, p.active)}
                  title="Toggle active state"
                >
                  {p.active ? 'Active' : 'Hidden'}
                </button>
              </div>
            </div>

            <h3 className="plan-card-name">{p.name}</h3>
            <div className="plan-card-price">
              {p.amount > 0 ? formatCurrency(p.amount) : 'Custom'}
              <span className="text-xs text-muted font-normal ml-1">
                {p.duration_months > 0 ? `/ ${p.duration_months} Mo` : ''}
              </span>
            </div>

            <p className="text-xs text-muted mt-1 mb-3 line-clamp-2">
              {p.description || 'Full training floor privileges.'}
            </p>

            <ul className="plan-card-features">
              {(p.features || STANDARD_PLAN_BENEFITS).map((feat, i) => (
                <li key={i}>
                  <Check size={14} className="text-green flex-shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="flex gap-2 mt-4">
              <button className="btn-ghost-sm flex-1" onClick={() => handleStartEdit(p)}>
                <Edit2 size={13} /> Edit Plan
              </button>
              <button
                className="btn-ghost-xs text-muted hover:text-red"
                onClick={() => handleDeletePlan(p.id, p.name)}
                title="Delete plan"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="modal-overlay" onClick={() => !saving && setEditingPlan(null)}>
          <div className="modal-card max-w-lg" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setEditingPlan(null)} disabled={saving}>
              <X size={20} />
            </button>

            <span className="eyebrow">PLAN ARCHITECTURE</span>
            <h2 className="modal-title">Edit Membership Plan</h2>

            <form onSubmit={handleSaveEdit} className="admin-form-grid mt-4">
              <div className="form-group full-width">
                <label>Plan Name *</label>
                <input
                  type="text"
                  value={editingPlan.name}
                  onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={editingPlan.amount}
                  onChange={(e) => setEditingPlan({ ...editingPlan, amount: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Duration (Months) *</label>
                <input
                  type="number"
                  min="0"
                  max="36"
                  value={editingPlan.duration_months}
                  onChange={(e) => setEditingPlan({ ...editingPlan, duration_months: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Display Order (1 = Top)</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={editingPlan.display_order ?? 1}
                  onChange={(e) => setEditingPlan({ ...editingPlan, display_order: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Badge / Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Best for everyday athletes"
                  value={editingPlan.tag}
                  onChange={(e) => setEditingPlan({ ...editingPlan, tag: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <input
                  type="text"
                  value={editingPlan.description}
                  onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Benefits (One per line — no locker access)</label>
                <textarea
                  rows={4}
                  value={editingPlan.featuresText}
                  onChange={(e) => setEditingPlan({ ...editingPlan, featuresText: e.target.value })}
                  className="input-textarea"
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width flex items-center justify-between border-t border-line pt-3">
                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingPlan.active}
                    onChange={(e) => setEditingPlan({ ...editingPlan, active: e.target.checked })}
                    disabled={saving}
                  />
                  <span>Active (Visible on public site)</span>
                </label>

                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingPlan.featured}
                    onChange={(e) => setEditingPlan({ ...editingPlan, featured: e.target.checked })}
                    disabled={saving}
                  />
                  <span>Featured / Highlighted</span>
                </label>
              </div>

              <div className="modal-actions-row full-width mt-3">
                <button type="button" className="btn-ghost" onClick={() => setEditingPlan(null)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin mr-2" />
                      <span>Saving Plan...</span>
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
        </div>
      )}

      {/* Add Plan Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => !saving && setShowAddModal(false)}>
          <div className="modal-card max-w-lg" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setShowAddModal(false)} disabled={saving}>
              <X size={20} />
            </button>

            <span className="eyebrow">CATALOG</span>
            <h2 className="modal-title">+ Add New Membership Plan</h2>

            <form onSubmit={handleAddSubmit} className="admin-form-grid mt-4">
              <div className="form-group full-width">
                <label>Plan Name *</label>
                <input
                  type="text"
                  placeholder="e.g. 12 MONTHS CHAMPION"
                  value={newPlan.name}
                  onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Standard Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={newPlan.amount}
                  onChange={(e) => setNewPlan({ ...newPlan, amount: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Duration (Months) *</label>
                <input
                  type="number"
                  min="0"
                  max="36"
                  value={newPlan.duration_months}
                  onChange={(e) => setNewPlan({ ...newPlan, duration_months: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Display Order (1 = Top)</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={newPlan.display_order ?? 1}
                  onChange={(e) => setNewPlan({ ...newPlan, display_order: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Badge / Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Best for everyday athletes"
                  value={newPlan.tag}
                  onChange={(e) => setNewPlan({ ...newPlan, tag: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <input
                  type="text"
                  placeholder="e.g. Dedicated one-year transformation."
                  value={newPlan.description}
                  onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Benefits (One per line)</label>
                <textarea
                  rows={4}
                  value={newPlan.featuresText}
                  onChange={(e) => setNewPlan({ ...newPlan, featuresText: e.target.value })}
                  className="input-textarea"
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width flex items-center justify-between border-t border-line pt-3">
                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newPlan.active}
                    onChange={(e) => setNewPlan({ ...newPlan, active: e.target.checked })}
                    disabled={saving}
                  />
                  <span>Active (Visible on public site)</span>
                </label>

                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newPlan.featured}
                    onChange={(e) => setNewPlan({ ...newPlan, featured: e.target.checked })}
                    disabled={saving}
                  />
                  <span>Featured / Highlighted</span>
                </label>
              </div>

              <div className="modal-actions-row full-width mt-3">
                <button type="button" className="btn-ghost" onClick={() => setShowAddModal(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin mr-2" />
                      <span>Creating Plan...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      <span>Create Plan</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
