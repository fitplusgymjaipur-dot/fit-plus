import React, { useState, useEffect } from 'react';
import { Plus, X, Loader2 } from 'lucide-react';
import { GymStore, STANDARD_PLAN_BENEFITS } from '../../lib/storage.js';
import { formatCurrency } from '../../lib/invoice.js';
import { PageHeader, EmptyState, SettingsField } from './AdminCommon.jsx';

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
        description: editingPlan.description?.trim() || '',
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
        description: newPlan.description?.trim() || 'Full training floor privileges.',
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

  return (
    <div style={{ padding: '0 0 24px', minHeight: '100%', boxSizing: 'border-box' }}>
      <PageHeader
        title="Plans CMS"
        count={plans.length}
        action={
          <button
            onClick={() => setShowAddModal(true)}
            className="action-btn btn-primary"
            style={{ height: 38, padding: '0 14px' }}
          >
            <Plus size={15} /> + Add Plan
          </button>
        }
      />

      {/* Plans List */}
      <div style={{ padding: '0 16px' }}>
        {plans.length > 0 ? (
          plans.map((plan) => {
            const isActive = Boolean(plan.active);
            const features = plan.features || STANDARD_PLAN_BENEFITS;

            return (
              <div
                key={plan.id}
                className="section-card"
                style={{
                  borderColor: isActive ? 'rgba(59,130,246,0.25)' : 'rgba(91,110,138,0.2)',
                  opacity: isActive ? 1 : 0.65,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div style={{ flex: 1, minWidth: 0, paddingRight: 10 }}>
                    <div
                      style={{
                        fontSize: 17,
                        fontWeight: 800,
                        fontFamily: "'Barlow Condensed', sans-serif",
                        textTransform: 'uppercase',
                        letterSpacing: 0.5,
                        color: '#F0F6FC',
                      }}
                    >
                      {plan.name}
                    </div>
                    <div style={{ fontSize: 13, color: '#8CA0BA', marginTop: 2 }}>
                      {plan.duration_months ? `${plan.duration_months} month(s)` : 'Custom duration'}
                      {plan.amount ? ` · ₹${Number(plan.amount).toLocaleString('en-IN')}` : ' · Custom price'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button
                      className="action-btn btn-ghost"
                      style={{ height: 34, padding: '0 12px' }}
                      onClick={() => handleStartEdit(plan)}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleToggleActive(plan.id, isActive)}
                      style={{
                        height: 34,
                        padding: '0 10px',
                        borderRadius: 8,
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: 11,
                        fontWeight: 700,
                        background: isActive ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
                        color: isActive ? '#EF4444' : '#10B981',
                      }}
                    >
                      {isActive ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>

                {features?.length > 0 && (
                  <div style={{ borderTop: '1px solid rgba(59,130,246,0.1)', paddingTop: 10 }}>
                    {features.slice(0, 3).map((f, i) => (
                      <div key={i} style={{ fontSize: 12, color: '#8CA0BA', display: 'flex', gap: 6, marginBottom: 4 }}>
                        <span style={{ color: '#3B82F6', flexShrink: 0 }}>✓</span> {f}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <EmptyState
            icon="💳"
            title="No Plans Found"
            subtitle="Create your first membership plan using the + Add Plan button above."
          />
        )}
      </div>

      {/* Edit Plan Modal */}
      {editingPlan && (
        <div className="modal-overlay" onClick={() => !saving && setEditingPlan(null)}>
          <div className="modal-card max-w-lg" onClick={(e) => e.stopPropagation()} style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "'Barlow Condensed', sans-serif", color: '#F0F6FC' }}>
                EDIT MEMBERSHIP PLAN
              </div>
              <button
                onClick={() => setEditingPlan(null)}
                style={{ background: 'none', border: 'none', color: '#8CA0BA', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <SettingsField
                label="Plan Name *"
                value={editingPlan.name}
                onChange={(v) => setEditingPlan({ ...editingPlan, name: v })}
                placeholder="e.g. 3 MONTHS SPECIAL"
              />
              <SettingsField
                label="Price (₹) *"
                type="number"
                value={editingPlan.amount}
                onChange={(v) => setEditingPlan({ ...editingPlan, amount: v })}
                placeholder="2500"
              />
              <SettingsField
                label="Duration in Months *"
                type="number"
                value={editingPlan.duration_months}
                onChange={(v) => setEditingPlan({ ...editingPlan, duration_months: v })}
                placeholder="3"
              />
              <SettingsField
                label="Promotional Tag"
                value={editingPlan.tag}
                onChange={(v) => setEditingPlan({ ...editingPlan, tag: v })}
                placeholder="e.g. Most Popular"
              />

              <div style={{ marginBottom: 14 }}>
                <label className="field-label">Included Features (One per line)</label>
                <textarea
                  rows={4}
                  value={editingPlan.featuresText}
                  onChange={(e) => setEditingPlan({ ...editingPlan, featuresText: e.target.value })}
                  style={{
                    width: '100%',
                    background: '#0E1424',
                    border: '1px solid rgba(59,130,246,0.2)',
                    borderRadius: 10,
                    color: '#F0F6FC',
                    fontSize: 13,
                    padding: '10px 12px',
                    boxSizing: 'border-box',
                    outline: 'none',
                    lineHeight: 1.4,
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  className="action-btn btn-ghost"
                  style={{ flex: 1, height: 44 }}
                  onClick={() => setEditingPlan(null)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="action-btn btn-primary"
                  style={{ flex: 1, height: 44 }}
                  disabled={saving}
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Plan Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => !saving && setShowAddModal(false)}>
          <div className="modal-card max-w-lg" onClick={(e) => e.stopPropagation()} style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "'Barlow Condensed', sans-serif", color: '#F0F6FC' }}>
                ADD NEW MEMBERSHIP PLAN
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', color: '#8CA0BA', cursor: 'pointer', padding: 4 }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <SettingsField
                label="Plan Name *"
                value={newPlan.name}
                onChange={(v) => setNewPlan({ ...newPlan, name: v })}
                placeholder="e.g. 6 MONTHS VIP"
              />
              <SettingsField
                label="Price (₹) *"
                type="number"
                value={newPlan.amount}
                onChange={(v) => setNewPlan({ ...newPlan, amount: v })}
                placeholder="5000"
              />
              <SettingsField
                label="Duration in Months *"
                type="number"
                value={newPlan.duration_months}
                onChange={(v) => setNewPlan({ ...newPlan, duration_months: v })}
                placeholder="6"
              />
              <SettingsField
                label="Promotional Tag"
                value={newPlan.tag}
                onChange={(v) => setNewPlan({ ...newPlan, tag: v })}
                placeholder="e.g. Best Value"
              />

              <div style={{ marginBottom: 14 }}>
                <label className="field-label">Included Features (One per line)</label>
                <textarea
                  rows={4}
                  value={newPlan.featuresText}
                  onChange={(e) => setNewPlan({ ...newPlan, featuresText: e.target.value })}
                  style={{
                    width: '100%',
                    background: '#0E1424',
                    border: '1px solid rgba(59,130,246,0.2)',
                    borderRadius: 10,
                    color: '#F0F6FC',
                    fontSize: 13,
                    padding: '10px 12px',
                    boxSizing: 'border-box',
                    outline: 'none',
                    lineHeight: 1.4,
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <button
                  type="button"
                  className="action-btn btn-ghost"
                  style={{ flex: 1, height: 44 }}
                  onClick={() => setShowAddModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="action-btn btn-primary"
                  style={{ flex: 1, height: 44 }}
                  disabled={saving}
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
