import React, { useEffect, useState, useCallback } from 'react';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { useToast } from '../components/Toast';

export function AttendanceView() {
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, currentlyInGym: 0, completed: 0 });
  const [allMembers, setAllMembers] = useState([]);
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadAttendance = useCallback(async (showToast = false) => {
    try {
      setLoading(true);
      const res = await Api.get('/attendance');
      if (res.success) {
        setRecords(res.data);
        setSummary(res.summary);
        if (showToast) toast.info('Attendance refreshed.');
      }
    } catch (err) {
      toast.error('Failed to load attendance: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAttendance();
    Api.get('/members')
      .then((res) => {
        if (res.success) setAllMembers(res.data);
      })
      .catch(() => {});
  }, [loadAttendance]);

  const handleToggle = async (memberId) => {
    setDropdownOpen(false);
    setQuery('');
    try {
      const res = await Api.post('/attendance/toggle', { memberId });
      if (res.success) {
        toast.success(res.message);
        loadAttendance();
      }
    } catch (err) {
      toast.error(err.message || 'Attendance action failed.');
    }
  };

  const handleCheckOut = async (attendanceId, name) => {
    try {
      const res = await Api.post('/attendance/check-out', { attendanceId });
      if (res.success) {
        toast.success(`${name} checked out.`);
        loadAttendance();
      }
    } catch (err) {
      toast.error(err.message || 'Check out failed.');
    }
  };

  const handleReCheckIn = async (memberId, name) => {
    try {
      const res = await Api.post('/attendance/check-in', { memberId });
      if (res.success) {
        toast.success(`${name} checked in.`);
        loadAttendance();
      }
    } catch (err) {
      toast.error(err.message || 'Check in failed.');
    }
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const val = query.toLowerCase().trim();
  const matches = val
    ? allMembers
        .filter(
          (m) =>
            m.name.toLowerCase().includes(val) ||
            m.phone.includes(val) ||
            (m.memberCode && m.memberCode.toLowerCase().includes(val))
        )
        .slice(0, 6)
    : [];

  return (
    <div className="page-enter" style={{ padding: '24px 0 0' }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance Desk</h1>
          <p className="page-subtitle">{formattedDate}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => loadAttendance(true)}>
            Refresh Desk
          </button>
        </div>
      </div>

      {/* Fast Check-in Bar */}
      <div className="section-card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              className="form-input"
              placeholder="Type member name or phone to check in instantly..."
              autoComplete="off"
              style={{ paddingLeft: 36, height: 42, fontSize: 14 }}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(Boolean(e.target.value.trim()));
              }}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
              onFocus={() => query.trim() && setDropdownOpen(true)}
            />
            <div style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
              <Icons.Search size={15} />
            </div>

            {dropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  right: 0,
                  background: 'var(--surface-elevated)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  maxHeight: 240,
                  overflowY: 'auto',
                  zIndex: 50,
                  boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                }}
              >
                {!matches.length ? (
                  <div style={{ padding: '10px 14px', fontSize: 12, color: 'var(--text-muted)' }}>
                    No matching members found.
                  </div>
                ) : (
                  matches.map((m) => (
                    <div
                      key={m._id}
                      onMouseDown={() => handleToggle(m._id)}
                      style={{
                        padding: '10px 14px',
                        borderBottom: '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong style={{ color: 'var(--text)', fontSize: 13 }}>{m.name}</strong>
                        <span style={{ color: 'var(--text-muted)', fontSize: 11, marginLeft: 6 }}>{m.phone}</span>
                      </div>
                      <span className={`badge ${m.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                        {m.status}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <button
            className="btn btn-primary"
            style={{ height: 42, padding: '0 20px' }}
            onClick={() => matches[0] && handleToggle(matches[0]._id)}
          >
            <Icons.Attendance size={15} /> Fast Check-In
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 20 }}>
        <div className="kpi-card">
          <span className="kpi-title">Checked In Today</span>
          <div className="kpi-value number-tabular">{summary.total}</div>
          <div className="kpi-subtext">Total entries today</div>
        </div>
        <div className="kpi-card">
          <span className="kpi-title">Currently in Gym</span>
          <div className="kpi-value number-tabular" style={{ color: 'var(--accent)' }}>{summary.currentlyInGym}</div>
          <div className="kpi-subtext" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="pulse-dot" /> Live on floor
          </div>
        </div>
        <div className="kpi-card">
          <span className="kpi-title">Completed Workouts</span>
          <div className="kpi-value number-tabular">{summary.completed}</div>
          <div className="kpi-subtext">Finished sessions</div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="table-container">
        <div className="table-toolbar">
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Today's Presence Log</div>
          <span className="badge badge-neutral">Live</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Member Name</th>
                <th>Phone</th>
                <th>Check-In Time</th>
                <th>Check-Out Time</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    Loading today's attendance logs...
                  </td>
                </tr>
              ) : !records.length ? (
                <tr>
                  <td colSpan="6">
                    <div className="empty-state">
                      <div className="empty-state-icon"><Icons.Attendance size={40} /></div>
                      <div className="empty-state-title">No members checked in yet today</div>
                      <div className="empty-state-subtitle">
                        Use the search box above to quickly check in arriving members.
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                records.map((r) => {
                  const isInGym = r.status === 'in_gym';
                  return (
                    <tr key={r._id}>
                      <td>
                        <div className="member-cell">
                          <div className="member-avatar">{r.memberName.charAt(0)}</div>
                          <span className="member-name">{r.memberName}</span>
                        </div>
                      </td>
                      <td className="number-tabular" style={{ color: 'var(--text-secondary)' }}>
                        {r.memberPhone || '—'}
                      </td>
                      <td className="number-tabular" style={{ fontWeight: 500 }}>
                        {new Date(r.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="number-tabular" style={{ color: 'var(--text-muted)' }}>
                        {r.checkOutTime
                          ? new Date(r.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </td>
                      <td>
                        <span className={`badge ${isInGym ? 'badge-success' : 'badge-neutral'}`}>
                          {isInGym ? 'In Gym' : 'Completed'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {isInGym ? (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleCheckOut(r._id, r.memberName)}
                          >
                            Check Out
                          </button>
                        ) : (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleReCheckIn(r.memberId, r.memberName)}
                          >
                            Re-enter
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
