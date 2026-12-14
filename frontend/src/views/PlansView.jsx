import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function PlansView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditingPlan(null);
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [form, setForm] = useState({
    name: '',
    price: '1499',
    durationMonths: '1',
    isActive: 'true',
    description: '',
    features: 'Locker Access, Steam Room, 1 PT Session',
  });

  const toast = useToast();

  const loadPlans = useCallback(async () => {
    try {
      setLoading(true);
      const res = await Api.get('/plans');
      if (res.success) setPlans(res.data);
    } catch (err) {
      toast.error('Failed to load plans: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const openModal = (plan = null) => {
    setEditingPlan(plan);
    if (plan) {
      setForm({
        name: plan.name,
        price: String(plan.price),
        durationMonths: String(plan.durationMonths),
        isActive: String(plan.isActive),
        description: plan.description || '',
        features: (plan.features || []).join(', '),
      });
    } else {
      setForm({
        name: '',
        price: '1499',
        durationMonths: '1',
        isActive: 'true',
        description: '',
        features: 'Locker Access, Steam Room, 1 PT Session',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || form.price === '') {
      toast.error('Please specify a plan name and price.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        price: form.price,
        durationMonths: form.durationMonths,
        isActive: form.isActive === 'true',
        description: form.description.trim(),
        features: form.features,
      };
      const res = editingPlan
        ? await Api.patch(`/plans/${editingPlan._id}`, payload)
        : await Api.post('/plans', payload);

      if (res.success) {
        toast.success(res.message);
        setModalOpen(false);
        loadPlans();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to save plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await Api.delete(`/plans/${deleteTarget._id}`);
      if (res.success) {
        toast.success('Plan deleted.');
        setDeleteTarget(null);
        loadPlans();
      }
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  const updateField = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-shell page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Membership Plans</h1>
          <p className="page-subtitle">Configure pricing tiers, subscriber durations, and benefits.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => openModal(null)}>
            <Icons.Plus size={15} /> Create Plan
          </button>
        </div>
      </div>

      <div className="table-container">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Plan Tier</th>
                <th>Price</th>
                <th>Duration</th>
                <th>Subscribers</th>
                <th>Included Features</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    Loading plans...
                  </td>
                </tr>
              ) : !plans.length ? (
                <tr>
                  <td colSpan="7">
                    <div className="empty-state">
                      <div className="empty-state-icon"><Icons.Plans size={40} /></div>
                      <div className="empty-state-title">No membership plans created yet</div>
                      <div className="empty-state-subtitle">Create your first pricing tier to start enrolling members.</div>
                      <button className="btn btn-secondary btn-sm" onClick={() => openModal(null)}>
                        <Icons.Plus size={14} /> Create Plan
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                plans.map((p) => {
                  const featuresList = (p.features || []).slice(0, 2).join(' • ');
                  const extraCount = (p.features || []).length > 2 ? ` (+${p.features.length - 2} more)` : '';
                  return (
                    <tr key={p._id}>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <strong style={{ color: 'var(--text)', fontSize: 14 }}>{p.name}</strong>
                          <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{p.description || 'Standard access'}</span>
                        </div>
                      </td>
                      <td className="number-tabular" style={{ fontWeight: 700, fontSize: 14 }}>
                        ₹{p.price.toLocaleString('en-IN')}
                      </td>
                      <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>
                        {p.durationMonths} {p.durationMonths === 1 ? 'Month' : 'Months'}
                      </td>
                      <td className="number-tabular">
                        <span className={`badge ${p.subscribersCount > 0 ? 'badge-success' : 'badge-neutral'}`}>
                          {p.subscribersCount || 0} active
                        </span>
                      </td>
                      <td
                        style={{
                          color: 'var(--text-secondary)',
                          fontSize: 12,
                          maxWidth: 240,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {featuresList || 'Standard Gym Access'}
                        {extraCount}
                      </td>
                      <td>
                        <span className={`badge ${p.isActive ? 'badge-success' : 'badge-neutral'}`}>
                          {p.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openModal(p)}>
                            Edit
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(p)}>
                            <Icons.Trash size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPlan ? `Edit Plan — ${editingPlan.name}` : 'Create New Membership Plan'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving} onClick={handleSave}>
              {editingPlan ? 'Update Plan' : 'Create Plan'}
            </button>
          </>
        }
      >
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Plan Name *</label>
            <input type="text" className="form-input" value={form.name} onChange={updateField('name')} placeholder="e.g. Premium" required />
          </div>
          <div className="form-group">
            <label className="form-label">Price (₹ INR) *</label>
            <input type="number" className="form-input" value={form.price} onChange={updateField('price')} placeholder="1499" required />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Duration (Months) *</label>
            <select className="form-select" value={form.durationMonths} onChange={updateField('durationMonths')}>
              <option value="1">1 Month</option>
              <option value="3">3 Months (Quarterly)</option>
              <option value="6">6 Months (Half-Yearly)</option>
              <option value="12">12 Months (Annual)</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-select" value={form.isActive} onChange={updateField('isActive')}>
              <option value="true">Active</option>
              <option value="false">Archived / Inactive</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <input type="text" className="form-input" value={form.description} onChange={updateField('description')} placeholder="Short summary of this tier" />
        </div>
        <div className="form-group">
          <label className="form-label">Included Features (Comma-separated)</label>
          <input type="text" className="form-input" value={form.features} onChange={updateField('features')} placeholder="Locker, Steam Room, Diet Chart" />
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Plan"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </>
        }
      >
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to delete the plan <strong style={{ color: 'var(--text)' }}>{deleteTarget?.name}</strong>?
        </div>
      </Modal>
    </div>
  );
}
