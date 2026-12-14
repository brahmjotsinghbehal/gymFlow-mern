import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { ReceiptModal } from '../components/ReceiptModal';
import { useToast } from '../components/Toast';

export function MemberProfileView() {
  const { memberId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [plans, setPlans] = useState([]);
  const [tab, setTab] = useState('overview');
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewForm, setRenewForm] = useState({ planId: '', paymentMethod: 'UPI' });
  const [renewing, setRenewing] = useState(false);
  const [receiptId, setReceiptId] = useState(null);
  const toast = useToast();

  const loadProfile = useCallback(async () => {
    try {
      const res = await Api.get(`/members/${memberId}`);
      if (res.success) setData(res.data);
    } catch (err) {
      toast.error('Failed to load member profile: ' + err.message);
    }
  }, [memberId]);

  useEffect(() => {
    loadProfile();
    Api.get('/plans')
      .then((res) => {
        if (res.success && res.data.length) {
          setPlans(res.data);
          setRenewForm((p) => ({ ...p, planId: p.planId || res.data[0]._id }));
        }
      })
      .catch(() => {});
  }, [loadProfile]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      toast.info('Uploading photo...');
      const res = await Api.post(`/members/${memberId}/avatar`, formData);
      if (res.success) {
        toast.success('Profile avatar updated successfully!');
        loadProfile();
      }
    } catch (err) {
      toast.error(err.message || 'Avatar upload failed');
    }
  };

  const handleCheckIn = async () => {
    try {
      const res = await Api.post('/attendance/check-in', { memberId });
      if (res.success) {
        toast.success(res.message);
        loadProfile();
      }
    } catch (err) {
      toast.error(err.message || 'Check-in failed');
    }
  };

  const handleRenew = async () => {
    setRenewing(true);
    try {
      const res = await Api.post(`/members/${memberId}/renew`, renewForm);
      if (res.success) {
        toast.success(res.message);
        setRenewOpen(false);
        loadProfile();
      }
    } catch (err) {
      toast.error(err.message || 'Renewal failed.');
    } finally {
      setRenewing(false);
    }
  };

  const m = data?.member;

  return (
    <div className="page-shell page-enter">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <button className="btn btn-ghost btn-sm" style={{ paddingLeft: 4 }} onClick={() => navigate('/members')}>
          <Icons.ArrowLeft size={15} /> Back to Members
        </button>
      </div>

      {!m ? (
        <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading member details...</div>
      ) : (
        <>
          <div className="page-header profile-header">
            <div className="profile-identity">
              <div
                className="member-avatar"
                style={{
                  width: 56,
                  height: 56,
                  fontSize: 20,
                  position: 'relative',
                  overflow: 'visible',
                  ...(m.avatarUrl
                    ? {
                        backgroundImage: `url('${m.avatarUrl}')`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        color: 'transparent',
                      }
                    : {}),
                }}
              >
                {m.avatarUrl ? '' : m.name.charAt(0)}
                <label
                  htmlFor="member-avatar-upload"
                  style={{
                    position: 'absolute',
                    bottom: -2,
                    right: -2,
                    background: 'var(--surface-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: '50%',
                    width: 22,
                    height: 22,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--text-secondary)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                  title="Upload Photo"
                >
                  <Icons.Edit size={12} />
                </label>
                <input
                  type="file"
                  id="member-avatar-upload"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleAvatarUpload}
                />
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                  <h1 className="page-title" style={{ marginBottom: 0 }}>{m.name}</h1>
                  <span
                    className={`badge ${
                      m.status === 'expiring_soon'
                        ? 'badge-warning'
                        : m.status === 'expired'
                        ? 'badge-danger'
                        : 'badge-success'
                    }`}
                  >
                    {m.status === 'expiring_soon'
                      ? 'Expiring Soon'
                      : m.status === 'expired'
                      ? 'Expired Membership'
                      : 'Active Member'}
                  </span>
                </div>
                <p className="page-subtitle">
                  ID: <strong style={{ color: 'var(--text)' }}>{m.memberCode || 'MEMBER'}</strong> • Joined:{' '}
                  {new Date(m.joinedDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
                </p>
              </div>
            </div>

            <div className="page-actions">
              <button className="btn btn-secondary btn-sm" onClick={handleCheckIn}>
                <Icons.Attendance size={15} /> Check In
              </button>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/payments?new=1')}>
                <Icons.Receipt size={15} /> Record Payment
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setRenewOpen(true)}>
                Renew Membership
              </button>
            </div>
          </div>

          <div className="tabs-nav">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'attendance', label: `Attendance (${data.attendance.length})` },
              { id: 'payments', label: `Payments (${data.payments.length})` },
              { id: 'history', label: 'Membership History' },
            ].map((t) => (
              <button
                key={t.id}
                className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <div className="dashboard-grid page-enter">
              <div>
                <div className="section-card">
                  <div className="section-card-title" style={{ marginBottom: 14 }}>Membership Details</div>
                  <div className="detail-grid-2">
                    <div>
                      <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Current Plan</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)', marginTop: 2 }}>{m.planName}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Payment Status</div>
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 600,
                          textTransform: 'capitalize',
                          color: m.paymentStatus === 'paid' ? 'var(--accent)' : 'var(--warning)',
                          marginTop: 2,
                        }}
                      >
                        {m.paymentStatus}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Valid From</div>
                      <div className="number-tabular" style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {new Date(m.membershipStartDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 600 }}>Valid Until</div>
                      <div className="number-tabular" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', marginTop: 2 }}>
                        {new Date(m.membershipEndDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="section-card">
                  <div className="section-card-title" style={{ marginBottom: 16 }}>Personal & Contact Information</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Phone</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{m.phone}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Email</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{m.email || 'Not provided'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 8 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Gender</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500, textTransform: 'capitalize' }}>{m.gender || 'male'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Address</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500, textAlign: 'right', maxWidth: 250 }}>{m.address || 'Powai, Mumbai'}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                {data.renewalPrediction && (
                  <div className="section-card">
                    <div className="section-card-header" style={{ marginBottom: 12 }}>
                      <div className="section-card-title">Renewal Forecast</div>
                      <span
                        className={`badge ${
                          data.renewalPrediction.renewalProbability >= 70
                            ? 'badge-success'
                            : data.renewalPrediction.renewalProbability >= 45
                            ? 'badge-warning'
                            : 'badge-danger'
                        }`}
                      >
                        {data.renewalPrediction.riskLevel}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
                      <span className="number-tabular" style={{ fontSize: 26, fontWeight: 700, color: 'var(--text)' }}>
                        {data.renewalPrediction.renewalProbability}%
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {data.renewalPrediction.willRenew ? 'Likely to renew' : 'Unlikely to renew without follow-up'}
                      </span>
                    </div>
                    <div style={{ width: '100%', height: 6, background: 'var(--surface-hover)', borderRadius: 3, overflow: 'hidden', marginBottom: 12 }}>
                      <div
                        style={{
                          width: `${data.renewalPrediction.renewalProbability}%`,
                          height: '100%',
                          background:
                            data.renewalPrediction.renewalProbability >= 70
                              ? 'var(--accent)'
                              : data.renewalPrediction.renewalProbability >= 45
                              ? 'var(--warning)'
                              : 'var(--danger)',
                          transition: 'width 300ms ease',
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
                      {(data.renewalPrediction.factors || []).map((f, idx) => (
                        <div key={idx}>• {f}</div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="section-card">
                  <div className="section-card-title" style={{ marginBottom: 16 }}>Emergency Contact</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Contact Name</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{m.emergencyContact?.name || 'Not on file'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Phone Number</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{m.emergencyContact?.phone || 'Not on file'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>Relationship</span>
                      <span style={{ color: 'var(--text)', fontWeight: 500 }}>{m.emergencyContact?.relation || 'Guardian'}</span>
                    </div>
                  </div>
                </div>

                <div className="section-card">
                  <div className="section-card-title" style={{ marginBottom: 12 }}>Trainer & Workout Notes</div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {m.notes || 'No workout restrictions or medical limitations documented.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'attendance' && (
            <div className="table-container page-enter">
              {!data.attendance.length ? (
                <div className="empty-state">
                  <div className="empty-state-icon"><Icons.Attendance size={40} /></div>
                  <div className="empty-state-title">No attendance records</div>
                  <div className="empty-state-subtitle">Member has not checked in during the last 30 days.</div>
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Check-In</th>
                        <th>Check-Out</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.attendance.map((r) => (
                        <tr key={r._id}>
                          <td className="number-tabular">{r.date}</td>
                          <td className="number-tabular">
                            {new Date(r.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td className="number-tabular">
                            {r.checkOutTime
                              ? new Date(r.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                              : '—'}
                          </td>
                          <td>
                            <span className={`badge ${r.status === 'in_gym' ? 'badge-success' : 'badge-neutral'}`}>
                              {r.status === 'in_gym' ? 'In Gym' : 'Completed'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'payments' && (
            <div className="table-container page-enter">
              {!data.payments.length ? (
                <div className="empty-state">
                  <div className="empty-state-icon"><Icons.Receipt size={40} /></div>
                  <div className="empty-state-title">No payment records found</div>
                  <div className="empty-state-subtitle">No recorded billing transactions for this member.</div>
                </div>
              ) : (
                <div className="table-scroll">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Receipt #</th>
                        <th>Date</th>
                        <th>Plan</th>
                        <th>Amount</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.payments.map((p) => (
                        <tr key={p._id}>
                          <td>
                            <strong className="number-tabular" style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                              {p.receiptNumber}
                            </strong>
                          </td>
                          <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>
                            {new Date(p.paymentDate).toLocaleDateString('en-IN')}
                          </td>
                          <td>{p.planName}</td>
                          <td className="number-tabular" style={{ fontWeight: 700 }}>
                            ₹{p.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td><span className="badge badge-neutral">{p.paymentMethod}</span></td>
                          <td><span className="badge badge-success">Paid</span></td>
                          <td style={{ textAlign: 'right' }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => setReceiptId(p._id)}>
                              <Icons.Receipt size={14} /> View Receipt
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="table-container page-enter">
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Plan Name</th>
                      <th>Fee</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!data.subscriptions.length ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                          No historical renewals recorded.
                        </td>
                      </tr>
                    ) : (
                      data.subscriptions.map((s) => (
                        <tr key={s._id}>
                          <td><strong>{s.planName}</strong></td>
                          <td className="number-tabular">₹{s.amount.toLocaleString('en-IN')}</td>
                          <td className="number-tabular">{new Date(s.startDate).toLocaleDateString('en-IN')}</td>
                          <td className="number-tabular">{new Date(s.endDate).toLocaleDateString('en-IN')}</td>
                          <td><span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{s.status}</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        isOpen={renewOpen}
        onClose={() => setRenewOpen(false)}
        title={`Renew Membership — ${m?.name || ''}`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRenewOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary" disabled={renewing} onClick={handleRenew}>
              {renewing ? 'Renewing...' : 'Confirm Renewal'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Select Renewal Plan</label>
          <select
            className="form-select"
            value={renewForm.planId}
            onChange={(e) => setRenewForm((p) => ({ ...p, planId: e.target.value }))}
          >
            {plans.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} — ₹{p.price.toLocaleString('en-IN')} ({p.durationMonths} Mo)
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Payment Mode</label>
          <select
            className="form-select"
            value={renewForm.paymentMethod}
            onChange={(e) => setRenewForm((p) => ({ ...p, paymentMethod: e.target.value }))}
          >
            <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
            <option value="Cash">Cash</option>
            <option value="Card">Debit / Credit Card</option>
            <option value="NetBanking">Net Banking</option>
          </select>
        </div>
      </Modal>

      <ReceiptModal paymentId={receiptId} onClose={() => setReceiptId(null)} />
    </div>
  );
}
