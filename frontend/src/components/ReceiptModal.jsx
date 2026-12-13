import React, { useEffect, useState } from 'react';
import { Api } from '../api';
import { Icons } from './Icons';
import { Modal } from './Modal';
import { useToast } from './Toast';

export function ReceiptModal({ paymentId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    if (!paymentId) return;
    setLoading(true);
    Api.get(`/payments/${paymentId}/receipt`)
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch((err) => {
        toast.error('Failed to load invoice receipt: ' + err.message);
        onClose();
      })
      .finally(() => setLoading(false));
  }, [paymentId]);

  if (!paymentId) return null;

  const rec = data?.receipt;
  const gym = data?.gym;
  const member = data?.member;

  const dateStr = rec
    ? new Date(rec.paymentDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <Modal
      isOpen={Boolean(paymentId)}
      onClose={onClose}
      large
      title={rec ? `Official Tax Invoice — ${rec.receiptNumber}` : 'Loading Receipt...'}
      footer={
        <>
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button className="btn btn-primary" disabled={!rec} onClick={() => window.print()}>
            <Icons.Print size={15} /> Print Invoice
          </button>
        </>
      }
    >
      {loading || !rec ? (
        <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Loading tax invoice...</div>
      ) : (
        <div className="receipt-wrapper printable-receipt-area">
          <div className="receipt-header">
            <div>
              <div className="receipt-gym-title">{gym.name}</div>
              <div style={{ fontSize: 12, color: '#52525b', marginTop: 2 }}>
                {gym.address}, {gym.city}
                <br />
                Phone: {gym.phone} • Email: {gym.email}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#09090b', marginTop: 4 }}>
                GSTIN: {gym.gstin || '27AAACG0561K1Z2'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#71717a', textTransform: 'uppercase' }}>
                TAX INVOICE
              </div>
              <div style={{ fontSize: 15, fontWeight: 800, color: '#09090b', fontFamily: 'var(--font-mono)' }}>
                {rec.receiptNumber}
              </div>
              <div style={{ fontSize: 12, color: '#52525b', marginTop: 2 }}>Date: {dateStr}</div>
            </div>
          </div>

          <div style={{ background: '#f4f4f5', padding: '10px 14px', borderRadius: 4, marginBottom: 16, fontSize: 12 }}>
            <div style={{ fontWeight: 700, color: '#09090b' }}>BILLED TO:</div>
            <div style={{ color: '#27272a', fontWeight: 600, fontSize: 13 }}>{member.name}</div>
            <div style={{ color: '#52525b' }}>
              Phone: {member.phone} {member.memberCode ? `• ID: ${member.memberCode}` : ''}
            </div>
          </div>

          <table className="receipt-table">
            <thead>
              <tr>
                <th>Description</th>
                <th style={{ textAlign: 'right' }}>Base Amount</th>
                <th style={{ textAlign: 'right' }}>GST (18%)</th>
                <th style={{ textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong style={{ color: '#09090b' }}>{rec.planName}</strong>
                  <br />
                  <span style={{ fontSize: 11, color: '#71717a' }}>Membership Access & Training Subscription</span>
                </td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                  ₹{rec.amount.toLocaleString('en-IN')}
                </td>
                <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>
                  ₹{rec.taxAmount.toLocaleString('en-IN')}
                </td>
                <td style={{ textAlign: 'right', fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#09090b' }}>
                  ₹{rec.totalAmount.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              borderTop: '1px solid #e4e4e7',
              paddingTop: 12,
              fontSize: 12,
            }}
          >
            <div>
              <div style={{ color: '#52525b' }}>
                Payment Mode: <strong style={{ color: '#09090b' }}>{rec.paymentMethod}</strong>
              </div>
              <div style={{ color: '#52525b' }}>
                Ref / TXN: <span style={{ fontFamily: 'var(--font-mono)' }}>{rec.transactionReference || 'N/A'}</span>
              </div>
              <div style={{ color: '#10b981', fontWeight: 700, marginTop: 4 }}>PAID IN FULL</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, color: '#52525b' }}>Total Amount Paid</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#09090b', fontFamily: 'var(--font-mono)' }}>
                ₹{rec.totalAmount.toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
