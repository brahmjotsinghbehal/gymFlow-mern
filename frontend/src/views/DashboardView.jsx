import React, { useEffect, useState, useCallback } from 'react';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { RevenueChart, AttendanceBars } from '../components/Charts';
import { useToast } from '../components/Toast';

const PROJECT_CREATORS = [
  { name: 'Yash Makkar', id: '2410992919' },
  { name: 'Brahmjot Singh', id: '2410993153' },
  { name: 'Tiya Garg', id: '2410992572' },
  { name: 'Paras Dhiman', id: '2410992554' },
  { name: 'Parnika Nagpal' },
];

export function DashboardView({ navigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const loadDashboard = useCallback(async (showToast = false) => {
    try {
      setLoading(true);
      const res = await Api.get('/dashboard');
      if (res.success) {
        setData(res.data);
        if (showToast) toast.info('Dashboard refreshed.');
      }
    } catch (err) {
      toast.error('Failed to load dashboard data: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const hour = new Date().getHours();
  const greetingTime = hour >= 17 ? 'Good evening' : hour >= 12 ? 'Good afternoon' : 'Good morning';

  const kpis = data?.kpis;
  const revenueChangeLabel = kpis?.monthlyRevenue?.changeLabel || '+14.2%';
  const revenueChangeValue = Number(revenueChangeLabel.replace('%', ''));
  const sampleDays = [
    { day: 'Mon', count: 48 },
    { day: 'Tue', count: 52 },
    { day: 'Wed', count: 45 },
    { day: 'Thu', count: 56 },
    { day: 'Fri', count: 62 },
    { day: 'Sat', count: 70 },
    { day: 'Today', count: kpis?.todayAttendance?.value ?? 0 },
  ];

  return (
    <div className="page-enter" style={{ padding: '24px 0 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>
            {data ? `${greetingTime}, ${data.userName}` : 'Loading dashboard...'}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {data ? `Here's what's happening at ${data.gymName} today.` : "Fetching today's performance metrics..."}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => loadDashboard(true)}>
            Refresh
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('#/attendance')}>
            <Icons.Attendance size={15} /> Fast Check-In
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="kpi-grid">
        {loading && !kpis ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="kpi-card" style={{ minHeight: 100, justifyContent: 'center', gap: 12 }}>
              <div className="skeleton-line" style={{ width: '50%' }} />
              <div className="skeleton-line" style={{ width: '70%', height: 24 }} />
            </div>
          ))
        ) : kpis ? (
          <>
            <div className="kpi-card">
              <div className="kpi-header">
                <span className="kpi-title">Active Members</span>
                <span className="kpi-icon"><Icons.Members size={15} /></span>
              </div>
              <div className="kpi-value number-tabular">{kpis.activeMembers.value}</div>
              <div className="kpi-subtext">
                <span className="indicator-positive">{kpis.activeMembers.changeLabel}</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <span className="kpi-title">Today's Attendance</span>
                <span className="kpi-icon"><Icons.Attendance size={15} /></span>
              </div>
              <div className="kpi-value number-tabular">{kpis.todayAttendance.value}</div>
              <div className="kpi-subtext">
                <span style={{ color: 'var(--text-secondary)' }}>{kpis.todayAttendance.changeLabel}</span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <span className="kpi-title">Monthly Revenue</span>
                <span className="kpi-icon"><Icons.Payments size={15} /></span>
              </div>
              <div className="kpi-value number-tabular">{kpis.monthlyRevenue.formatted}</div>
              <div className="kpi-subtext">
                <span className={Number(kpis.monthlyRevenue.changeLabel.replace('%', '')) >= 0 ? 'indicator-positive' : 'indicator-negative'}>
                  {kpis.monthlyRevenue.changeLabel}
                </span>
              </div>
            </div>

            <div className="kpi-card">
              <div className="kpi-header">
                <span className="kpi-title">Expiring Memberships</span>
                <span className="kpi-icon"><Icons.Plans size={15} /></span>
              </div>
              <div
                className="kpi-value number-tabular"
                style={kpis.expiringMemberships.value > 0 ? { color: 'var(--warning)' } : undefined}
              >
                {kpis.expiringMemberships.value}
              </div>
              <div className="kpi-subtext">
                <span className="indicator-warning">{kpis.expiringMemberships.changeLabel}</span>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Revenue & Attendance Charts */}
      <div className="dashboard-grid">
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">Revenue Trajectory</div>
              <div className="chart-big-number">{kpis?.monthlyRevenue?.formatted || '₹0'}</div>
            </div>
            <span className={`badge ${revenueChangeValue < 0 ? 'badge-danger' : 'badge-success'}`}>
              {revenueChangeLabel}
            </span>
          </div>
          <div style={{ minHeight: 180, width: '100%' }}>
            <RevenueChart data={data?.chartData || []} />
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">Weekly Attendance</div>
              <div className="chart-big-number">{kpis ? `${kpis.todayAttendance.value} Check-ins` : '0'}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {data?.peakRush && (
                <button
                  className="badge badge-success"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate('#/reports')}
                  title="View full rush heatmap in Reports"
                >
                  Peak: {data.peakRush.summary}
                </button>
              )}
              <span className="badge badge-neutral">{kpis ? `${kpis.todayAttendance.currentlyInGym} in gym` : '0 inside'}</span>
            </div>
          </div>
          <div style={{ minHeight: 180, width: '100%' }}>
            <AttendanceBars data={sampleDays} />
          </div>
        </div>
      </div>

      {/* Recent Activity & Expiring Memberships */}
      <div className="dashboard-grid" style={{ marginBottom: 24 }}>
        <div className="section-card">
          <div className="section-card-header">
            <div className="section-card-title">Recent Activity</div>
            <span className="badge badge-neutral">Live Feed</span>
          </div>
          <div className="activity-list">
            {!data?.recentActivity?.length ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 12, padding: '12px 0' }}>
                No recent activity recorded today.
              </div>
            ) : (
              data.recentActivity.map((act) => (
                <div key={act.id} className="activity-item">
                  <div className="activity-left">
                    <div className="activity-avatar">{act.title.charAt(0)}</div>
                    <div>
                      <div className="activity-name">{act.title}</div>
                      <div className="activity-subtitle">{act.subtitle}</div>
                    </div>
                  </div>
                  <div className="activity-time">{act.time}</div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="section-card">
          <div className="section-card-header">
            <div className="section-card-title">Memberships Expiring</div>
            <span className="badge badge-warning">Action Required</span>
          </div>
          <div className="expiring-list">
            {!data?.expiringMembers?.length ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '16px 0', textAlign: 'center' }}>
                No memberships expiring in the next 7 days.
              </div>
            ) : (
              data.expiringMembers.map((m) => (
                <div key={m.id} className="expiring-item">
                  <div className="expiring-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="expiring-name">{m.name}</span>
                      {m.renewalProbability !== null && m.renewalProbability !== undefined && (
                        <span
                          className={`badge ${
                            m.renewalProbability >= 70
                              ? 'badge-success'
                              : m.renewalProbability >= 45
                              ? 'badge-warning'
                              : 'badge-danger'
                          }`}
                          style={{ fontSize: 10, padding: '2px 6px' }}
                        >
                          {m.renewalProbability}% renew
                        </span>
                      )}
                    </div>
                    <span className="expiring-plan">
                      {m.planName} • {m.label}
                    </span>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => navigate(`#/members/${m.id}`)}>
                    Renew
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Operational Actions */}
      <div className="quick-actions-bar">
        <div className="quick-actions-title">Quick Operational Actions</div>
        <div className="quick-actions-btns">
          <button className="btn btn-secondary" onClick={() => navigate('#/members?new=1')}>
            <Icons.Plus size={15} /> Add Member
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('#/payments?new=1')}>
            <Icons.Receipt size={15} /> Record Payment
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('#/attendance')}>
            <Icons.Attendance size={15} /> Mark Attendance
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('#/plans?new=1')}>
            <Icons.Plans size={15} /> Create Plan
          </button>
        </div>
      </div>

      <section className="project-credit-card" aria-labelledby="project-credit-title">
        <div className="project-credit-heading">
          <span className="badge badge-neutral">Project Team</span>
          <h2 id="project-credit-title">Made by</h2>
        </div>
        <ul className="project-credit-list">
          {PROJECT_CREATORS.map((creator) => (
            <li className="project-credit-item" key={creator.name}>
              <span className="project-credit-name">{creator.name}</span>
              {creator.id && <span className="project-credit-id">ID {creator.id}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
