import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { Modal } from '../components/Modal';
import { ReceiptModal } from '../components/ReceiptModal';
import { useToast } from '../components/Toast';

export function PaymentsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({ todayRevenue: 0, monthRevenue: 0, pendingAmount: 0 });
  const [members, setMembers] = useState([]);
  const [status, setStatus] = useState('all');
  const [method, setMethod] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [recordOpen, setRecordOpen] = useState(false);
  const [receiptId, setReceiptId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setRecordOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const [form, setForm] = useState({
    memberId: '',
    amount: '1499',
    paymentMethod: 'UPI',
    status: 'paid',
    transactionReference: '',
    notes: '',
  });

  const toast = useToast();

  useEffect(() => {
    Api.get('/members')
      .then((res) => {
        if (res.success && res.data.length) {
          setMembers(res.data);
          setForm((p) => ({ ...p, memberId: p.memberId || res.data[0]._id }));
        }
      })
      .catch(() => {});
  }, []);

  const loadPayments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await Api.get('/payments', { status, method, search });
      if (res.success) {
        setPayments(res.data);
        setSummary(res.summary);
      }
    } catch (err) {
      toast.error('Failed to load payments: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [status, method, search]);

  useEffect(() => {
    const timer = setTimeout(loadPayments, 180);
    return () => clearTimeout(timer);
  }, [loadPayments]);

  const handleRecordPayment = async () => {
    if (!form.memberId || !form.amount) {
      toast.error('Please select a member and enter an amount.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await Api.post('/payments', {
        ...form,
        transactionReference: form.transactionReference.trim(),
        notes: form.notes.trim(),
      });
      if (res.success) {
        toast.success('Payment recorded successfully.');
        setRecordOpen(false);
        loadPayments();
      }
    } catch (err) {
      toast.error(err.message || 'Payment recording failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="page-shell page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Billing & Payments</h1>
          <p className="page-subtitle">Real-time financial ledger, member invoices, and tax receipts.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={() => setRecordOpen(true)}>
            <Icons.Plus size={15} /> Record Payment
          </button>
        </div>
      </div>

      {/* Financial KPI Cards */}
      <div className="kpi-grid kpi-grid-3">
        <div className="kpi-card">
          <span className="kpi-title">Today's Revenue</span>
          <div className="kpi-value number-tabular">₹{summary.todayRevenue.toLocaleString('en-IN')}</div>
          <div className="kpi-subtext"><span className="indicator-positive">Real-time daily collection</span></div>
        </div>
        <div className="kpi-card">
          <span className="kpi-title">This Month</span>
          <div className="kpi-value number-tabular" style={{ color: 'var(--accent)' }}>
            ₹{summary.monthRevenue.toLocaleString('en-IN')}
          </div>
          <div className="kpi-subtext">Current calendar month</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-title">Pending / Overdue</span>
          <div className="kpi-value number-tabular" style={{ color: 'var(--warning)' }}>
            ₹{summary.pendingAmount.toLocaleString('en-IN')}
          </div>
          <div className="kpi-subtext">Awaiting collection</div>
        </div>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <div className="search-input-wrapper">
            <Icons.Search size={14} />
            <input
              type="text"
              className="table-search-input"
              placeholder="Search receipt, member name, or ref..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="table-filters-row">
            <select
              className="form-select"
              style={{ padding: '5px 10px', fontSize: 12, width: 'auto' }}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>

            <select
              className="form-select"
              style={{ padding: '4px 8px', fontSize: 12, width: 'auto' }}
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="all">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="NetBanking">Net Banking</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Member</th>
                <th>Plan Tier</th>
                <th>Amount (₹)</th>
                <th>Method</th>
                <th>Date</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    Loading financial transactions...
                  </td>
                </tr>
              ) : !payments.length ? (
                <tr>
                  <td colSpan="8">
                    <div className="empty-state">
                      <div className="empty-state-icon"><Icons.Receipt size={40} /></div>
                      <div className="empty-state-title">No transactions found</div>
                      <div className="empty-state-subtitle">No payment entries matched your current filter.</div>
                    </div>
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
                  const dateStr = new Date(p.paymentDate).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  });
                  const badgeClass =
                    p.status === 'pending'
                      ? 'badge-warning'
                      : p.status === 'failed'
                      ? 'badge-danger'
                      : 'badge-success';

                  return (
                    <tr key={p._id}>
                      <td>
                        <strong className="number-tabular" style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent)' }}>
                          {p.receiptNumber}
                        </strong>
                      </td>
                      <td>
                        <div className="member-cell">
                          <div className="member-avatar">{p.memberName.charAt(0)}</div>
                          <div className="member-meta">
                            <span className="member-name">{p.memberName}</span>
                            <span className="member-code">{p.memberPhone || ''}</span>
                          </div>
                        </div>
                      </td>
                      <td><span style={{ fontWeight: 500 }}>{p.planName}</span></td>
                      <td className="number-tabular" style={{ fontWeight: 700, fontSize: 14 }}>
                        ₹{p.totalAmount.toLocaleString('en-IN')}
                      </td>
                      <td><span className="badge badge-neutral">{p.paymentMethod}</span></td>
                      <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>{dateStr}</td>
                      <td><span className={`badge ${badgeClass}`} style={{ textTransform: 'capitalize' }}>{p.status}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setReceiptId(p._id)}>
                          <Icons.Receipt size={14} /> Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      <Modal
        isOpen={recordOpen}
        onClose={() => setRecordOpen(false)}
        title="Record Payment Transaction"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setRecordOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={submitting} onClick={handleRecordPayment}>
              {submitting ? 'Recording...' : 'Record Payment'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Select Member *</label>
          <select className="form-select" value={form.memberId} onChange={updateField('memberId')} required>
            {members.length ? (
              members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.phone}) — {m.planName}
                </option>
              ))
            ) : (
              <option value="">No members found</option>
            )}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Total Amount (₹ INR) *</label>
            <input type="number" className="form-input" value={form.amount} onChange={updateField('amount')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Payment Method *</label>
            <select className="form-select" value={form.paymentMethod} onChange={updateField('paymentMethod')}>
              <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
              <option value="Cash">Cash</option>
              <option value="Card">Debit / Credit Card</option>
              <option value="NetBanking">Net Banking</option>
            </select>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Payment Status</label>
            <select className="form-select" value={form.status} onChange={updateField('status')}>
              <option value="paid">Paid (Confirmed)</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Reference / UTR / Cash Memo</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. UPI-12345678"
              value={form.transactionReference}
              onChange={updateField('transactionReference')}
            />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Notes</label>
          <input type="text" className="form-input" placeholder="Optional notes" value={form.notes} onChange={updateField('notes')} />
        </div>
      </Modal>

      <ReceiptModal paymentId={receiptId} onClose={() => setReceiptId(null)} />
    </div>
  );
}
