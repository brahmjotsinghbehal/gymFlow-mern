import React, { useEffect, useState, useCallback } from 'react';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

const DAYS = [
  { value: 'all', label: 'All Days' },
  { value: 'Monday', label: 'Mon' },
  { value: 'Tuesday', label: 'Tue' },
  { value: 'Wednesday', label: 'Wed' },
  { value: 'Thursday', label: 'Thu' },
  { value: 'Friday', label: 'Fri' },
  { value: 'Saturday', label: 'Sat' },
];

export function ClassesView() {
  const [classes, setClasses] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [dayFilter, setDayFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    trainerId: '',
    dayOfWeek: 'Monday',
    time: '07:00 AM - 08:00 AM',
    capacity: '20',
  });

  const toast = useToast();

  useEffect(() => {
    Api.get('/trainers')
      .then((res) => {
        if (res.success && res.data.length) {
          setTrainers(res.data);
          setForm((p) => ({ ...p, trainerId: p.trainerId || res.data[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadClasses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await Api.get('/classes', { dayOfWeek: dayFilter });
      if (res.success) setClasses(res.data);
    } catch (err) {
      toast.error('Failed to load classes: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [dayFilter]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const handleBook = async (id) => {
    try {
      const res = await Api.post(`/classes/${id}/book`, {});
      if (res.success) {
        toast.success(res.message);
        loadClasses();
      }
    } catch (err) {
      toast.error(err.message || 'Booking failed.');
    }
  };

  const handleCancelSeat = async (id) => {
    try {
      const res = await Api.post(`/classes/${id}/cancel`, {});
      if (res.success) {
        toast.info(res.message);
        loadClasses();
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await Api.delete(`/classes/${id}`);
      if (res.success) {
        toast.success('Class removed.');
        loadClasses();
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreate = async () => {
    if (!form.name.trim() || !form.time.trim()) {
      toast.error('Please fill in required fields.');
      return;
    }
    setSaving(true);
    try {
      const res = await Api.post('/classes', {
        ...form,
        name: form.name.trim(),
        time: form.time.trim(),
      });
      if (res.success) {
        toast.success(res.message);
        setModalOpen(false);
        setForm((p) => ({ ...p, name: '' }));
        loadClasses();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to schedule class.');
    } finally {
      setSaving(false);
    }
  };

  const updateField = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-enter" style={{ padding: '24px 0 0' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Classes & Group Sessions</h1>
          <p className="page-subtitle">Schedule group workouts, track room capacities, and manage reservations.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Icons.Plus size={15} /> Schedule Class
          </button>
        </div>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <div className="filter-tabs">
            {DAYS.map((d) => (
              <button
                key={d.value}
                className={`filter-tab ${dayFilter === d.value ? 'active' : ''}`}
                onClick={() => setDayFilter(d.value)}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Class Session</th>
                <th>Coach</th>
                <th>Day</th>
                <th>Time Slot</th>
                <th>Capacity / Booking</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    Loading workout schedule...
                  </td>
                </tr>
              ) : !classes.length ? (
                <tr>
                  <td colSpan="7">
                    <div className="empty-state">
                      <div className="empty-state-icon"><Icons.Classes size={40} /></div>
                      <div className="empty-state-title">No classes scheduled</div>
                      <div className="empty-state-subtitle">No group workout classes scheduled for the selected filter.</div>
                      <button className="btn btn-secondary btn-sm" onClick={() => setModalOpen(true)}>
                        <Icons.Plus size={14} /> Schedule Class
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                classes.map((c) => {
                  const isFull = c.bookedSeats >= c.capacity;
                  const pct = Math.round((c.bookedSeats / c.capacity) * 100);
                  return (
                    <tr key={c._id}>
                      <td><strong style={{ color: 'var(--text)', fontSize: 13 }}>{c.name}</strong></td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="member-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
                            {c.trainerName.charAt(0)}
                          </div>
                          <span style={{ color: 'var(--text)', fontWeight: 500 }}>{c.trainerName}</span>
                        </div>
                      </td>
                      <td><span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{c.dayOfWeek}</span></td>
                      <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>{c.time}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 70, height: 5, background: 'var(--surface-hover)', borderRadius: 3, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: '100%',
                                background: isFull ? 'var(--danger)' : 'var(--accent)',
                                transition: 'width 200ms ease',
                              }}
                            />
                          </div>
                          <span className="number-tabular" style={{ fontSize: 12, fontWeight: 600, color: isFull ? 'var(--danger)' : 'var(--text)' }}>
                            {c.bookedSeats} / {c.capacity}
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${isFull ? 'badge-danger' : 'badge-success'}`}>
                          {isFull ? 'Full' : 'Open'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" disabled={isFull} onClick={() => handleBook(c._id)}>
                            Book Seat
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            disabled={c.bookedSeats === 0}
                            onClick={() => handleCancelSeat(c._id)}
                            title="Release 1 Seat"
                          >
                            -1
                          </button>
                          <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(c._id)}>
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
        title="Schedule Group Workout Class"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={saving} onClick={handleCreate}>Schedule Class</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Class Name *</label>
          <input type="text" className="form-input" value={form.name} onChange={updateField('name')} placeholder="e.g. Iron HIIT Conditioning" required />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Assign Coach / Trainer</label>
            <select className="form-select" value={form.trainerId} onChange={updateField('trainerId')}>
              {trainers.length ? (
                trainers.map((t) => (
                  <option key={t._id} value={t._id}>{t.name} ({t.role})</option>
                ))
              ) : (
                <option value="">No coaches registered</option>
              )}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Day of Week *</label>
            <select className="form-select" value={form.dayOfWeek} onChange={updateField('dayOfWeek')}>
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Time Slot *</label>
            <input type="text" className="form-input" value={form.time} onChange={updateField('time')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Total Capacity *</label>
            <input type="number" className="form-input" value={form.capacity} onChange={updateField('capacity')} min="1" max="100" required />
          </div>
        </div>
      </Modal>
    </div>
  );
}
