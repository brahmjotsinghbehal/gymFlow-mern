import React, { useEffect, useState, useCallback } from 'react';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function TrainersView() {
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    role: 'Head Strength Coach',
    specialization: 'Powerlifting & Hypertrophy',
    email: '',
    shift: 'Morning (06:00 AM - 02:00 PM)',
  });

  const toast = useToast();

  const loadTrainers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await Api.get('/trainers');
      if (res.success) setTrainers(res.data);
    } catch (err) {
      toast.error('Failed to load trainers: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrainers();
  }, [loadTrainers]);

  const openModal = (trainer = null) => {
    setEditing(trainer);
    if (trainer) {
      setForm({
        name: trainer.name,
        phone: trainer.phone,
        role: trainer.role,
        specialization: trainer.specialization,
        email: trainer.email || '',
        shift: trainer.shift,
      });
    } else {
      setForm({
        name: '',
        phone: '',
        role: 'Head Strength Coach',
        specialization: 'Powerlifting & Hypertrophy',
        email: '',
        shift: 'Morning (06:00 AM - 02:00 PM)',
      });
    }
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Please specify trainer name and phone number.');
      return;
    }
    setSaving(true);
    try {
      const res = editing
        ? await Api.patch(`/trainers/${editing._id}`, form)
        : await Api.post('/trainers', form);

      if (res.success) {
        toast.success(res.message);
        setModalOpen(false);
        loadTrainers();
      }
    } catch (err) {
      toast.error(err.message || 'Operation failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await Api.delete(`/trainers/${deleteTarget._id}`);
      if (res.success) {
        toast.success('Trainer removed.');
        setDeleteTarget(null);
        loadTrainers();
      }
    } catch (err) {
      toast.error(err.message || 'Delete failed.');
    }
  };

  const updateField = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-enter" style={{ padding: '24px 0 0' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Trainers & Staff</h1>
          <p className="page-subtitle">Manage coaches, personal trainers, shifts, and assigned trainees.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => openModal(null)}>
            <Icons.Plus size={15} /> Add Trainer
          </button>
        </div>
      </div>

      <div className="table-container">
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Coach / Trainer</th>
                <th>Role & Specialization</th>
                <th>Phone Number</th>
                <th>Shift Schedule</th>
                <th>Assigned Trainees</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    Loading staff roster...
                  </td>
                </tr>
              ) : !trainers.length ? (
                <tr>
                  <td colSpan="7">
                    <div className="empty-state">
                      <div className="empty-state-icon"><Icons.Trainers size={40} /></div>
                      <div className="empty-state-title">No trainers added yet</div>
                      <div className="empty-state-subtitle">
                        Add your fitness trainers to start assigning members and scheduling classes.
                      </div>
                      <button className="btn btn-secondary btn-sm" onClick={() => openModal(null)}>
                        <Icons.Plus size={14} /> Add Trainer
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                trainers.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <div className="member-cell">
                        <div className="member-avatar" style={{ background: 'var(--surface-hover)', color: 'var(--accent)' }}>
                          {t.name.charAt(0)}
                        </div>
                        <div className="member-meta">
                          <span className="member-name">{t.name}</span>
                          <span className="member-code">{t.email || 'Gym Staff'}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <strong style={{ color: 'var(--text)' }}>{t.role}</strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>{t.specialization}</span>
                      </div>
                    </td>
                    <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>{t.phone}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{t.shift}</td>
                    <td className="number-tabular">
                      <span className={`badge ${t.assignedMembersCount > 0 ? 'badge-success' : 'badge-neutral'}`}>
                        {t.assignedMembersCount || 0} members
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${t.status === 'active' ? 'badge-success' : 'badge-neutral'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openModal(t)}>Edit</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => setDeleteTarget(t)}>
                          <Icons.Trash size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Coach — ${editing.name}` : 'Add New Trainer / Coach'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving} onClick={handleSave}>
              {editing ? 'Update Trainer' : 'Add Trainer'}
            </button>
          </>
        }
      >
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input type="text" className="form-input" value={form.name} onChange={updateField('name')} placeholder="e.g. Sameer Khan" required />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number *</label>
            <input type="tel" className="form-input" value={form.phone} onChange={updateField('phone')} placeholder="+91 98334 11223" required />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Role Title</label>
            <input type="text" className="form-input" value={form.role} onChange={updateField('role')} />
          </div>
          <div className="form-group">
            <label className="form-label">Specialization</label>
            <input type="text" className="form-input" value={form.specialization} onChange={updateField('specialization')} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="form-input" value={form.email} onChange={updateField('email')} placeholder="sameer@ironhouse.in" />
          </div>
          <div className="form-group">
            <label className="form-label">Shift Timing</label>
            <select className="form-select" value={form.shift} onChange={updateField('shift')}>
              <option value="Morning (06:00 AM - 02:00 PM)">Morning (06:00 AM - 02:00 PM)</option>
              <option value="Evening (02:00 PM - 10:00 PM)">Evening (02:00 PM - 10:00 PM)</option>
              <option value="Full Shift (07:00 AM - 04:00 PM)">Full Shift (07:00 AM - 04:00 PM)</option>
            </select>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Coach"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </>
        }
      >
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to remove <strong style={{ color: 'var(--text)' }}>{deleteTarget?.name}</strong> from your staff list?
        </div>
      </Modal>
    </div>
  );
}
