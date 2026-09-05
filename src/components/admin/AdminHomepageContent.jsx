import React, { useState, useEffect } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Save,
  X,
  Upload,
  Loader2,
  Layout,
  ExternalLink,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { GymStore } from '../../lib/storage.js';

export default function AdminHomepageContent() {
  const [sections, setSections] = useState(() => GymStore.getAllHomepageSections());
  const [editingSection, setEditingSection] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Add section form state
  const [newSection, setNewSection] = useState({
    title: '',
    subtitle: '',
    badge: 'FEATURED HIGHLIGHT',
    content: '',
    secondary_text: '',
    button_text: 'Explore More',
    button_url: '#memberships',
    image_url: '',
    display_order: 2,
    is_active: true
  });

  const reload = () => {
    setSections(GymStore.getAllHomepageSections());
  };

  useEffect(() => {
    const unsubscribe = GymStore.subscribe(() => {
      reload();
    });
    return unsubscribe;
  }, []);

  // Upload image to Supabase storage
  const handleUploadImage = async (file, isEditing) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds 5MB limit. Please choose a smaller image.');
      return;
    }

    setUploadingImage(true);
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
              folder: 'sections'
            })
          });
          const json = await res.json();
          const targetUrl = json.success && json.url ? json.url : base64;
          if (isEditing) {
            setEditingSection((prev) => ({ ...prev, image_url: targetUrl }));
          } else {
            setNewSection((prev) => ({ ...prev, image_url: targetUrl }));
          }
        } catch {
          if (isEditing) {
            setEditingSection((prev) => ({ ...prev, image_url: base64 }));
          } else {
            setNewSection((prev) => ({ ...prev, image_url: base64 }));
          }
        } finally {
          setUploadingImage(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      alert('Failed to read image file.');
      setUploadingImage(false);
    }
  };

  const handleToggleActive = async (id, curActive) => {
    try {
      await GymStore.updateHomepageSection(id, { is_active: !curActive });
      reload();
    } catch (err) {
      alert(err.message || 'Failed to toggle section.');
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      await GymStore.addHomepageSection({
        title: newSection.title.trim(),
        subtitle: newSection.subtitle.trim(),
        badge: (newSection.badge || 'FEATURED HIGHLIGHT').trim().toUpperCase(),
        content: newSection.content.trim(),
        secondary_text: (newSection.secondary_text || '').trim(),
        button_text: (newSection.button_text || '').trim(),
        button_url: (newSection.button_url || '').trim(),
        image_url: newSection.image_url.trim(),
        display_order: Number(newSection.display_order) || 2,
        is_active: Boolean(newSection.is_active)
      });

      setShowAddModal(false);
      setNewSection({
        title: '',
        subtitle: '',
        badge: 'FEATURED HIGHLIGHT',
        content: '',
        secondary_text: '',
        button_text: 'Explore More',
        button_url: '#memberships',
        image_url: '',
        display_order: 2,
        is_active: true
      });
      reload();
    } catch (err) {
      alert(err.message || 'Failed to create custom section.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingSection || saving) return;
    setSaving(true);

    try {
      await GymStore.updateHomepageSection(editingSection.id, {
        title: editingSection.title.trim(),
        subtitle: editingSection.subtitle.trim(),
        badge: (editingSection.badge || 'FEATURED HIGHLIGHT').trim().toUpperCase(),
        content: editingSection.content.trim(),
        secondary_text: (editingSection.secondary_text || '').trim(),
        button_text: (editingSection.button_text || '').trim(),
        button_url: (editingSection.button_url || '').trim(),
        image_url: (editingSection.image_url || '').trim(),
        display_order: Number(editingSection.display_order) || 2,
        is_active: Boolean(editingSection.is_active)
      });

      setEditingSection(null);
      reload();
    } catch (err) {
      alert(err.message || 'Failed to update custom section.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, title) => {
    if (window.confirm(`Are you sure you want to delete section "${title}"?`)) {
      try {
        await GymStore.deleteHomepageSection(id);
        reload();
      } catch (err) {
        alert(err.message || 'Failed to delete section.');
      }
    }
  };

  return (
    <div className="admin-content-section">
      <div className="admin-page-header">
        <div>
          <span className="eyebrow">HOMEPAGE ARCHITECTURE</span>
          <h1 className="admin-page-title">Dynamic Homepage Sections</h1>
          <p className="admin-page-sub">
            Create, reorder, and publish custom promotional sections on the public homepage. Content persists in Supabase.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> + Add Section
        </button>
      </div>

      {/* Position guide card */}
      <div className="admin-panel-card mb-6 p-4 border border-line bg-dark/30">
        <div className="flex items-center gap-2 text-xs font-semibold text-green mb-1">
          <Sparkles size={14} /> Display Order Reference
        </div>
        <div className="text-xs text-muted leading-relaxed">
          Sections are placed on the homepage according to Display Order:{' '}
          <span className="text-white">Order 1</span> (before About),{' '}
          <span className="text-white">Order 2</span> (between About & Facilities),{' '}
          <span className="text-white">Order 3</span> (between Facilities & Pricing),{' '}
          <span className="text-white">Order 4</span> (between Pricing & Gallery),{' '}
          <span className="text-white">Order 5</span> (between Gallery & Contact),{' '}
          <span className="text-white">Order 6+</span> (after Contact).
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-4">
        {sections.length === 0 ? (
          <div className="admin-panel-card text-center py-12">
            <Layout size={36} className="mx-auto text-muted mb-3 opacity-50" />
            <h3 className="text-base font-bold text-white mb-1">No Custom Sections Yet</h3>
            <p className="text-xs text-muted max-w-sm mx-auto mb-4">
              Add announcements, facility highlights, or seasonal campaigns directly to your public homepage.
            </p>
            <button className="btn-primary-sm" onClick={() => setShowAddModal(true)}>
              <Plus size={14} /> Create First Section
            </button>
          </div>
        ) : (
          sections.map((sec) => (
            <div
              key={sec.id}
              className={`admin-panel-card p-5 transition-all ${
                !sec.is_active ? 'opacity-60 border-line/40' : 'border-line hover:border-green/50'
              }`}
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex-1 min-w-[280px]">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-green/10 text-green border border-green/30">
                      Order: #{sec.display_order ?? 2}
                    </span>
                    <span className="text-xs uppercase tracking-wider text-muted font-bold">
                      {sec.badge || 'CUSTOM SECTION'}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                        sec.is_active
                          ? 'text-green bg-green/10 border border-green/30'
                          : 'text-muted bg-white/5 border border-line'
                      }`}
                    >
                      {sec.is_active ? 'Live on Site' : 'Hidden'}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white mb-1">{sec.title}</h3>
                  {sec.subtitle && (
                    <p className="text-xs text-orange font-medium mb-2">{sec.subtitle}</p>
                  )}
                  <p className="text-xs text-muted leading-relaxed line-clamp-2 mb-3">
                    {sec.content}
                  </p>

                  {sec.button_text && (
                    <div className="flex items-center gap-2 text-xs text-green">
                      <span>Button: "{sec.button_text}"</span>
                      <ArrowUpRight size={12} />
                      <span className="text-muted font-mono">({sec.button_url || '#'})</span>
                    </div>
                  )}
                </div>

                {sec.image_url && (
                  <div className="image-container w-28 h-20 rounded border border-line overflow-hidden flex-shrink-0 bg-black/40" style={{ width: '112px', height: '80px', overflow: 'hidden' }}>
                    <img
                      src={sec.image_url}
                      alt={sec.title}
                      className="w-full h-full object-cover"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                    />
                  </div>
                )}

                <div className="flex items-center gap-2 self-center">
                  <button
                    className={`btn-ghost-xs ${sec.is_active ? 'text-green' : 'text-muted'}`}
                    onClick={() => handleToggleActive(sec.id, sec.is_active)}
                    title="Toggle active status"
                  >
                    {sec.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    className="btn-ghost-sm"
                    onClick={() => setEditingSection({ ...sec })}
                  >
                    <Edit2 size={13} /> Edit
                  </button>
                  <button
                    className="btn-ghost-xs text-muted hover:text-red"
                    onClick={() => handleDelete(sec.id, sec.title)}
                    title="Delete section"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Section Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => !saving && setShowAddModal(false)}>
          <div className="modal-card max-w-xl" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => setShowAddModal(false)}
              disabled={saving}
            >
              <X size={20} />
            </button>

            <span className="eyebrow">CUSTOM SECTION BUILDER</span>
            <h2 className="modal-title">+ Add New Homepage Section</h2>

            <form onSubmit={handleAddSubmit} className="admin-form-grid mt-4">
              <div className="form-group full-width">
                <label>Section Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Olympic Lifting Zone & Powerlifting Platform"
                  value={newSection.title}
                  onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Eyebrow / Badge</label>
                <input
                  type="text"
                  placeholder="e.g. NEW FACILITY, SPECIAL EVENT"
                  value={newSection.badge}
                  onChange={(e) => setNewSection({ ...newSection, badge: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Display Order (Position 1 – 99) *</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={newSection.display_order}
                  onChange={(e) => setNewSection({ ...newSection, display_order: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Subtitle / Tagline</label>
                <input
                  type="text"
                  placeholder="e.g. Built for serious lifters seeking calibrated iron."
                  value={newSection.subtitle}
                  onChange={(e) => setNewSection({ ...newSection, subtitle: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Main Body Text *</label>
                <textarea
                  rows={3}
                  placeholder="Detailed description of this facility, program, or announcement..."
                  value={newSection.content}
                  onChange={(e) => setNewSection({ ...newSection, content: e.target.value })}
                  className="input-textarea"
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Secondary Callout Text (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Included in all standard 3, 6, and 12-month memberships."
                  value={newSection.secondary_text}
                  onChange={(e) => setNewSection({ ...newSection, secondary_text: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Button Label (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Join the Program"
                  value={newSection.button_text}
                  onChange={(e) => setNewSection({ ...newSection, button_text: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Button Link / URL</label>
                <input
                  type="text"
                  placeholder="e.g. #memberships or #contact"
                  value={newSection.button_url}
                  onChange={(e) => setNewSection({ ...newSection, button_url: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Feature Image</label>
                <div className="flex gap-2 items-center flex-wrap">
                  <input
                    type="text"
                    placeholder="Enter image URL or upload file"
                    value={newSection.image_url}
                    onChange={(e) => setNewSection({ ...newSection, image_url: e.target.value })}
                    className="flex-1"
                    disabled={saving || uploadingImage}
                  />
                  <label className="btn-ghost-sm cursor-pointer flex items-center gap-1">
                    {uploadingImage ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e.target.files?.[0], false)}
                      disabled={saving || uploadingImage}
                    />
                  </label>
                </div>
                {newSection.image_url && (
                  <div className="image-container mt-2 p-1 border border-line rounded w-32 h-20 overflow-hidden bg-black/40" style={{ width: '128px', height: '80px', overflow: 'hidden' }}>
                    <img
                      src={newSection.image_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                    />
                  </div>
                )}
              </div>

              <div className="form-group full-width border-t border-line pt-3">
                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newSection.is_active}
                    onChange={(e) => setNewSection({ ...newSection, is_active: e.target.checked })}
                    disabled={saving}
                  />
                  <span>Active (Visible on public homepage)</span>
                </label>
              </div>

              <div className="modal-actions-row full-width mt-3">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setShowAddModal(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin mr-2" />
                      <span>Creating Section...</span>
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      <span>Create Section</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Section Modal */}
      {editingSection && (
        <div className="modal-overlay" onClick={() => !saving && setEditingSection(null)}>
          <div className="modal-card max-w-xl" onClick={(e) => e.stopPropagation()}>
            <button
              className="modal-close-btn"
              onClick={() => setEditingSection(null)}
              disabled={saving}
            >
              <X size={20} />
            </button>

            <span className="eyebrow">CUSTOM SECTION BUILDER</span>
            <h2 className="modal-title">Edit Homepage Section</h2>

            <form onSubmit={handleEditSubmit} className="admin-form-grid mt-4">
              <div className="form-group full-width">
                <label>Section Title *</label>
                <input
                  type="text"
                  value={editingSection.title}
                  onChange={(e) => setEditingSection({ ...editingSection, title: e.target.value })}
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Eyebrow / Badge</label>
                <input
                  type="text"
                  value={editingSection.badge || ''}
                  onChange={(e) => setEditingSection({ ...editingSection, badge: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Display Order (Position 1 – 99) *</label>
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={editingSection.display_order ?? 2}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, display_order: e.target.value })
                  }
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Subtitle / Tagline</label>
                <input
                  type="text"
                  value={editingSection.subtitle || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, subtitle: e.target.value })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Main Body Text *</label>
                <textarea
                  rows={3}
                  value={editingSection.content}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, content: e.target.value })
                  }
                  className="input-textarea"
                  required
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Secondary Callout Text (Optional)</label>
                <input
                  type="text"
                  value={editingSection.secondary_text || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, secondary_text: e.target.value })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Button Label (Optional)</label>
                <input
                  type="text"
                  value={editingSection.button_text || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, button_text: e.target.value })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label>Button Link / URL</label>
                <input
                  type="text"
                  value={editingSection.button_url || ''}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, button_url: e.target.value })
                  }
                  disabled={saving}
                />
              </div>

              <div className="form-group full-width">
                <label>Feature Image</label>
                <div className="flex gap-2 items-center flex-wrap">
                  <input
                    type="text"
                    placeholder="Enter image URL or upload file"
                    value={editingSection.image_url || ''}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, image_url: e.target.value })
                    }
                    className="flex-1"
                    disabled={saving || uploadingImage}
                  />
                  <label className="btn-ghost-sm cursor-pointer flex items-center gap-1">
                    {uploadingImage ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUploadImage(e.target.files?.[0], true)}
                      disabled={saving || uploadingImage}
                    />
                  </label>
                </div>
                {editingSection.image_url && (
                  <div className="image-container mt-2 p-1 border border-line rounded w-32 h-20 overflow-hidden bg-black/40" style={{ width: '128px', height: '80px', overflow: 'hidden' }}>
                    <img
                      src={editingSection.image_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center', display: 'block' }}
                    />
                  </div>
                )}
              </div>

              <div className="form-group full-width border-t border-line pt-3">
                <label className="cursor-pointer flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editingSection.is_active}
                    onChange={(e) =>
                      setEditingSection({ ...editingSection, is_active: e.target.checked })
                    }
                    disabled={saving}
                  />
                  <span>Active (Visible on public homepage)</span>
                </label>
              </div>

              <div className="modal-actions-row full-width mt-3">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setEditingSection(null)}
                  disabled={saving}
                >
                  Cancel
                </button>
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
        </div>
      )}
    </div>
  );
}
