import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { useToast } from '../components/Toast';

export function MembersView() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setAddModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    gender: 'male',
    address: '',
    emergencyName: '',
    emergencyPhone: '',
    planId: '',
    startDate: new Date().toISOString().split('T')[0],
    paymentMethod: 'UPI',
  });

  const toast = useToast();

  useEffect(() => {
    Api.get('/plans')
      .then((res) => {
        if (res.success && res.data.length) {
          setPlans(res.data);
          setForm((prev) => ({ ...prev, planId: prev.planId || res.data[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadMembers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await Api.get('/members', { status: filter, search });
      if (res.success) setMembers(res.data);
    } catch (err) {
      toast.error('Failed to load members: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const timer = setTimeout(loadMembers, 180);
    return () => clearTimeout(timer);
  }, [loadMembers]);

  const handleCreateMember = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Please enter member name and phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await Api.post('/members', {
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
      });
      if (res.success) {
        toast.success(`Member ${form.name} enrolled successfully.`);
        setAddModalOpen(false);
        setForm({
          name: '',
          phone: '',
          email: '',
          gender: 'male',
          address: '',
          emergencyName: '',
          emergencyPhone: '',
          planId: plans[0]?._id || '',
          startDate: new Date().toISOString().split('T')[0],
          paymentMethod: 'UPI',
        });
        loadMembers();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to create member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteTarget) return;
    try {
      const res = await Api.delete(`/members/${deleteTarget._id}`);
      if (res.success) {
        toast.success('Member removed successfully.');
        setDeleteTarget(null);
        loadMembers();
      }
    } catch (err) {
      toast.error(err.message || 'Failed to remove member.');
    }
  };

  const updateField = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-shell page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Members</h1>
          <p className="page-subtitle">Manage member profiles, subscriptions, and active renewals.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setAddModalOpen(true)}>
            <Icons.Plus size={15} /> Add Member
          </button>
        </div>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <div className="search-input-wrapper">
            <Icons.Search size={14} />
            <input
              type="text"
              className="table-search-input"
              placeholder="Search by name, phone or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-tabs">
            {[
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'expiring_soon', label: 'Expiring Soon' },
              { id: 'expired', label: 'Expired' },
            ].map((t) => (
              <button
                key={t.id}
                className={`filter-tab ${filter === t.id ? 'active' : ''}`}
                onClick={() => setFilter(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Expiry</th>
                <th>Payment</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    Loading members directory...
                  </td>
                </tr>
              ) : !members.length ? (
                <tr>
                  <td colSpan="8">
                    <div className="empty-state">
                      <div className="empty-state-icon"><Icons.Members size={40} /></div>
                      <div className="empty-state-title">No members found</div>
                      <div className="empty-state-subtitle">
                        No member records matched your search or status filter.
                      </div>
                      <button className="btn btn-secondary btn-sm" onClick={() => setAddModalOpen(true)}>
                        <Icons.Plus size={14} /> Add Member
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const joinedDate = new Date(m.joinedDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                  const expiryDate = new Date(m.membershipEndDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });

                  const statusClass =
                    m.status === 'expiring_soon'
                      ? 'badge-warning'
                      : m.status === 'expired'
                      ? 'badge-danger'
                      : 'badge-success';
                  const statusLabel =
                    m.status === 'expiring_soon'
                      ? 'Expiring Soon'
                      : m.status === 'expired'
                      ? 'Expired'
                      : 'Active';

                  const payClass =
                    m.paymentStatus === 'pending'
                      ? 'badge-warning'
                      : m.paymentStatus === 'overdue'
                      ? 'badge-danger'
                      : 'badge-success';

                  return (
                    <tr key={m._id}>
                      <td>
                        <div className="member-cell">
                          <div
                            className="member-avatar"
                            style={
                              m.avatarUrl
                                ? {
                                    backgroundImage: `url('${m.avatarUrl}')`,
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center',
                                    color: 'transparent',
                                  }
                                : undefined
                            }
                          >
                            {m.avatarUrl ? '' : m.name.charAt(0)}
                          </div>
                          <div className="member-meta">
                            <span className="member-name">{m.name}</span>
                            <span className="member-code">{m.memberCode || 'MEMBER'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>{m.phone}</td>
                      <td><span style={{ fontWeight: 500 }}>{m.planName || 'Standard'}</span></td>
                      <td><span className={`badge ${statusClass}`}>{statusLabel}</span></td>
                      <td className="number-tabular" style={{ color: 'var(--text-muted)' }}>{joinedDate}</td>
                      <td className="number-tabular" style={{ fontWeight: 500 }}>{expiryDate}</td>
                      <td><span className={`badge ${payClass}`} style={{ textTransform: 'capitalize' }}>{m.paymentStatus}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/members/${m._id}`)}>
                            View
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setDeleteTarget(m)}
                            title="Delete Member"
                          >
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

      {/* Add Member Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Member"
        large
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={submitting} onClick={handleCreateMember}>
              {submitting ? 'Creating...' : 'Create Member'}
            </button>
          </>
        }
      >
        <form onSubmit={handleCreateMember}>
          <fieldset className="form-fieldset">
            <legend className="form-legend">Personal Information</legend>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Rahul Sharma"
                  value={form.name}
                  onChange={updateField('name')}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number *</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="e.g. 98201 12345"
                  value={form.phone}
                  onChange={updateField('phone')}
                  required
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  placeholder="name@email.com"
                  value={form.email}
                  onChange={updateField('email')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Gender</label>
                <select className="form-select" value={form.gender} onChange={updateField('gender')}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
          </fieldset>

          <fieldset className="form-fieldset">
            <legend className="form-legend">Contact & Emergency</legend>
            <div className="form-group">
              <label className="form-label">Residential Address</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Flat 402, Powai Lake Towers, Mumbai"
                value={form.address}
                onChange={updateField('address')}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Emergency Contact Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Priya Sharma"
                  value={form.emergencyName}
                  onChange={updateField('emergencyName')}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Emergency Contact Phone</label>
                <input
                  type="tel"
                  className="form-input"
                  placeholder="e.g. 98201 99999"
                  value={form.emergencyPhone}
                  onChange={updateField('emergencyPhone')}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="form-fieldset">
            <legend className="form-legend">Membership Plan</legend>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Select Plan *</label>
                <select className="form-select" value={form.planId} onChange={updateField('planId')} required>
                  {plans.length ? (
                    plans.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} — ₹{p.price.toLocaleString('en-IN')} ({p.durationMonths} Mo)
                      </option>
                    ))
                  ) : (
                    <option value="">Standard Plan</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={form.startDate}
                  onChange={updateField('startDate')}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Initial Payment Collection</label>
              <select className="form-select" value={form.paymentMethod} onChange={updateField('paymentMethod')}>
                <option value="UPI">Collect upfront via UPI</option>
                <option value="Cash">Collect upfront in Cash</option>
                <option value="Card">Collect upfront via Card</option>
                <option value="">Mark Pending (Collect Later)</option>
              </select>
            </div>
          </fieldset>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Member"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={handleDeleteMember}>
              Delete Member
            </button>
          </>
        }
      >
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to remove <strong style={{ color: 'var(--text)' }}>{deleteTarget?.name}</strong> from
          your gym records? This action will permanently delete their attendance and membership logs.
        </div>
      </Modal>
    </div>
  );
}
