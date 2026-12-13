import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { RevenueChart, AttendanceBars } from '../components/Charts';
import { CommandCenter } from '../components/CommandCenter';
import { useToast } from '../components/Toast';

const PROJECT_CREATORS = [
  { name: 'Yash Makkar', id: '2410992919' },
  { name: 'Brahmjot Singh', id: '2410993153' },
  { name: 'Tiya Garg', id: '2410992572' },
  { name: 'Paras Dhiman', id: '2410992554' },
  { name: 'Parnika Nagpal' },
];

function parseTrendPercent(label) {
  if (typeof label !== 'string') return null;
  const match = label.match(/[+-]?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function DashboardView({ navigate }) {
  const [data, setData] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [attendanceTrend, setAttendanceTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [activityFilter, setActivityFilter] = useState('all');
  const toast = useToast();

  const loadDashboard = useCallback(async (showToast = false) => {
    try {
      if (showToast) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const [dashResult, reportResult] = await Promise.allSettled([
        Api.get('/dashboard'),
        Api.get('/reports'),
      ]);

      if (dashResult.status === 'fulfilled' && dashResult.value?.success) {
        setData(dashResult.value.data);
        if (showToast) toast.info('Dashboard refreshed.');
      } else {
        const reason =
          dashResult.status === 'rejected'
            ? dashResult.reason?.message
            : 'Unable to load dashboard metrics.';
        throw new Error(reason);
      }

      if (reportResult.status === 'fulfilled' && reportResult.value?.success) {
        setReportData(reportResult.value.data);
        if (Array.isArray(reportResult.value.data?.attendanceTrend)) {
          setAttendanceTrend(reportResult.value.data.attendanceTrend);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
      toast.error('Failed to load dashboard data: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const now = new Date();
  const hour = now.getHours();
  const greetingTime = hour >= 17 ? 'Good evening' : hour >= 12 ? 'Good afternoon' : 'Good morning';
  const todayFormatted = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const kpis = data?.kpis;
  const revenueChangeLabel = kpis?.monthlyRevenue?.changeLabel || '';
  const revenueChangeNum = parseTrendPercent(revenueChangeLabel);
  const revenueDirection =
    revenueChangeNum === null || revenueChangeNum === 0
      ? 'neutral'
      : revenueChangeNum < 0
      ? 'negative'
      : 'positive';

  const sixMonthTotal = useMemo(() => {
    if (!data?.chartData?.length) return 0;
    return data.chartData.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0);
  }, [data?.chartData]);

  const attendanceChartData = useMemo(() => {
    if (attendanceTrend.length) return attendanceTrend;
    if (!kpis) return [];
    return [
      {
        day: 'Today',
        date: now.toISOString().split('T')[0],
        count: kpis.todayAttendance?.value ?? 0,
      },
    ];
  }, [attendanceTrend, kpis]);

  const sevenDayCheckins = useMemo(
    () => attendanceChartData.reduce((sum, item) => sum + (Number(item.count) || 0), 0),
    [attendanceChartData]
  );

  const filteredActivity = useMemo(() => {
    const list = data?.recentActivity || [];
    if (activityFilter === 'all') return list;
    return list.filter((item) => item.type === activityFilter);
  }, [data?.recentActivity, activityFilter]);

  const activeRate =
    kpis?.activeMembers?.totalMembers > 0
      ? Math.round((kpis.activeMembers.value / kpis.activeMembers.totalMembers) * 100)
      : null;

  return (
    <div className="dash-page page-enter">
      {/* Executive Header */}
      <header className="dash-header">
        <div className="dash-header-copy">
          <div className="dash-eyebrow">
            <span className="pulse-dot" aria-hidden="true" />
            <span>{data?.gymName || 'GymFlow Workspace'}</span>
            <span className="dash-eyebrow-sep" aria-hidden="true">•</span>
            <span>{todayFormatted}</span>
          </div>
          <h1 className="dash-title">
            {data ? `${greetingTime}, ${data.userName}` : 'Overview'}
          </h1>
          <p className="dash-subtitle">
            {data
              ? `Live operations, revenue trajectory, and renewal priorities for ${data.gymName}.`
              : "Fetching today's live operational metrics..."}
          </p>
        </div>

        <div className="dash-header-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => loadDashboard(true)}
            disabled={refreshing || loading}
          >
            <Icons.Refresh size={14} className={refreshing ? 'icon-spin' : undefined} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigate('#/attendance')}
          >
            <Icons.Attendance size={14} />
            <span>Fast Check-In</span>
          </button>
        </div>
      </header>

      {/* Error Recovery Banner */}
      {error && !data && !loading && (
        <div className="section-card dash-error-card" role="alert">
          <div className="dash-error-copy">
            <strong>Unable to load dashboard metrics</strong>
            <span>{error}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadDashboard(true)}>
            <Icons.Refresh size={14} /> Try Again
          </button>
        </div>
      )}

      {/* GymFlow Command Center */}
      <CommandCenter
        data={data}
        reportData={reportData}
        loading={loading}
        navigate={navigate}
      />

      {/* KPI Metric Row */}
      <section className="kpi-grid dash-kpi-grid" aria-label="Key performance indicators">
        {loading && !kpis ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="kpi-card dash-kpi-card dash-skeleton-card">
              <div className="skeleton-line" style={{ width: '48%', height: 11 }} />
              <div className="skeleton-line" style={{ width: '62%', height: 28 }} />
              <div className="skeleton-line" style={{ width: '54%', height: 12 }} />
            </div>
          ))
        ) : kpis ? (
          <>
            <button
              type="button"
              className="kpi-card dash-kpi-card dash-kpi-interactive"
              onClick={() => navigate('#/members')}
            >
              <div className="kpi-header">
                <span className="kpi-title">Active Members</span>
                <span className="kpi-icon-badge">
                  <Icons.Members size={15} />
                </span>
              </div>
              <div className="dash-kpi-value-row">
                <span className="kpi-value number-tabular">{kpis.activeMembers.value}</span>
                {kpis.activeMembers.totalMembers > 0 && (
                  <span className="dash-kpi-denom number-tabular">
                    / {kpis.activeMembers.totalMembers}
                  </span>
                )}
              </div>
              <div className="kpi-subtext dash-kpi-footer">
                <span className="dash-trend-pill is-positive">
                  <Icons.TrendingUp size={12} />
                  {kpis.activeMembers.changeLabel}
                </span>
                {activeRate !== null && (
                  <span className="dash-kpi-meta number-tabular">{activeRate}% active</span>
                )}
              </div>
            </button>

            <button
              type="button"
              className="kpi-card dash-kpi-card dash-kpi-interactive"
              onClick={() => navigate('#/attendance')}
            >
              <div className="kpi-header">
                <span className="kpi-title">Today's Attendance</span>
                <span className="kpi-icon-badge is-accent">
                  <Icons.Attendance size={15} />
                </span>
              </div>
              <div className="dash-kpi-value-row">
                <span className="kpi-value number-tabular">{kpis.todayAttendance.value}</span>
                <span className="dash-kpi-denom">check-ins</span>
              </div>
              <div className="kpi-subtext dash-kpi-footer">
                <span className="dash-live-chip">
                  <span className="pulse-dot" aria-hidden="true" />
                  {kpis.todayAttendance.changeLabel}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="kpi-card dash-kpi-card dash-kpi-interactive"
              onClick={() => navigate('#/payments')}
            >
              <div className="kpi-header">
                <span className="kpi-title">Monthly Revenue</span>
                <span className={`kpi-icon-badge ${revenueDirection === 'negative' ? 'is-danger' : 'is-accent'}`}>
                  <Icons.Payments size={15} />
                </span>
              </div>
              <div className="dash-kpi-value-row">
                <span className="kpi-value number-tabular">{kpis.monthlyRevenue.formatted}</span>
              </div>
              <div className="kpi-subtext dash-kpi-footer">
                <span
                  className={`dash-trend-pill ${
                    revenueDirection === 'negative'
                      ? 'is-negative'
                      : revenueDirection === 'positive'
                      ? 'is-positive'
                      : 'is-neutral'
                  }`}
                >
                  {revenueDirection === 'negative' ? (
                    <Icons.TrendingDown size={12} />
                  ) : revenueDirection === 'positive' ? (
                    <Icons.TrendingUp size={12} />
                  ) : null}
                  {revenueChangeLabel}
                </span>
              </div>
            </button>

            <button
              type="button"
              className="kpi-card dash-kpi-card dash-kpi-interactive"
              onClick={() => navigate('#/members')}
            >
              <div className="kpi-header">
                <span className="kpi-title">Expiring Soon</span>
                <span
                  className={`kpi-icon-badge ${
                    kpis.expiringMemberships.value > 0 ? 'is-warning' : ''
                  }`}
                >
                  <Icons.Plans size={15} />
                </span>
              </div>
              <div className="dash-kpi-value-row">
                <span
                  className="kpi-value number-tabular"
                  style={kpis.expiringMemberships.value > 0 ? { color: 'var(--warning)' } : undefined}
                >
                  {kpis.expiringMemberships.value}
                </span>
                <span className="dash-kpi-denom">members</span>
              </div>
              <div className="kpi-subtext dash-kpi-footer">
                <span
                  className={`dash-trend-pill ${
                    kpis.expiringMemberships.value > 0 ? 'is-warning' : 'is-positive'
                  }`}
                >
                  {kpis.expiringMemberships.value > 0
                    ? kpis.expiringMemberships.changeLabel
                    : 'All plans healthy'}
                </span>
              </div>
            </button>
          </>
        ) : null}
      </section>

      {/* Primary Analytics Grid: Revenue & 7-Day Attendance */}
      <section className="dashboard-grid dash-charts-grid" aria-label="Revenue and attendance analytics">
        <div className="chart-card dash-chart-card">
          <div className="chart-header dash-chart-header">
            <div>
              <div className="chart-title">Revenue Trajectory</div>
              <div className="dash-chart-headline">
                <span className="chart-big-number number-tabular">
                  {kpis?.monthlyRevenue?.formatted || '₹0'}
                </span>
                {sixMonthTotal > 0 && (
                  <span className="dash-chart-caption number-tabular">
                    6-mo total ₹{sixMonthTotal.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
            </div>
            {revenueChangeLabel && (
              <span
                className={`badge ${
                  revenueDirection === 'negative'
                    ? 'badge-danger'
                    : revenueDirection === 'positive'
                    ? 'badge-success'
                    : 'badge-neutral'
                }`}
              >
                {revenueDirection === 'negative' ? (
                  <Icons.TrendingDown size={12} />
                ) : revenueDirection === 'positive' ? (
                  <Icons.TrendingUp size={12} />
                ) : null}
                <span>{revenueChangeLabel}</span>
              </span>
            )}
          </div>
          <div className="dash-chart-body">
            {loading && !data ? (
              <div className="dash-chart-skeleton">
                <div className="skeleton-line" style={{ width: '100%', height: 165 }} />
              </div>
            ) : (
              <RevenueChart data={data?.chartData || []} />
            )}
          </div>
        </div>

        <div className="chart-card dash-chart-card">
          <div className="chart-header dash-chart-header">
            <div>
              <div className="chart-title">7-Day Attendance</div>
              <div className="dash-chart-headline">
                <span className="chart-big-number number-tabular">
                  {kpis ? kpis.todayAttendance.value : 0}
                </span>
                <span className="dash-chart-caption number-tabular">
                  today • {sevenDayCheckins} past 7d
                </span>
              </div>
            </div>
            <div className="dash-chart-badges">
              {data?.peakRush && (
                <button
                  type="button"
                  className="badge badge-success dash-badge-btn"
                  onClick={() => navigate('#/reports')}
                  title="Inspect full peak rush heatmap in Reports"
                >
                  Peak: {data.peakRush.summary}
                </button>
              )}
              <span className="badge badge-neutral">
                {kpis ? `${kpis.todayAttendance.currentlyInGym} in gym` : '0 inside'}
              </span>
            </div>
          </div>
          <div className="dash-chart-body">
            {loading && !data ? (
              <div className="dash-chart-skeleton">
                <div className="skeleton-line" style={{ width: '100%', height: 165 }} />
              </div>
            ) : (
              <AttendanceBars data={attendanceChartData} />
            )}
          </div>
        </div>
      </section>

      {/* Operations Feed: Recent Activity & Expiring Memberships */}
      <section className="dashboard-grid dash-ops-grid" aria-label="Live activity and renewals">
        <div className="section-card dash-panel-card">
          <div className="section-card-header dash-panel-header">
            <div className="dash-panel-title-wrap">
              <h2 className="section-card-title">Recent Activity</h2>
              <span className="badge badge-neutral">Live Feed</span>
            </div>
            <div className="filter-tabs dash-activity-tabs" role="tablist" aria-label="Filter activity">
              {[
                { key: 'all', label: 'All' },
                { key: 'payment', label: 'Payments' },
                { key: 'attendance', label: 'Check-ins' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activityFilter === tab.key}
                  className={`filter-tab ${activityFilter === tab.key ? 'active' : ''}`}
                  onClick={() => setActivityFilter(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="activity-list dash-activity-list">
            {loading && !data ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="activity-item">
                  <div className="activity-left" style={{ width: '70%' }}>
                    <div className="skeleton-line" style={{ width: 32, height: 32, borderRadius: '50%' }} />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="skeleton-line" style={{ width: '42%', height: 12 }} />
                      <div className="skeleton-line" style={{ width: '78%', height: 11 }} />
                    </div>
                  </div>
                  <div className="skeleton-line" style={{ width: 48, height: 11 }} />
                </div>
              ))
            ) : !filteredActivity.length ? (
              <div className="dash-empty-inline">
                <Icons.Attendance size={18} />
                <span>
                  {activityFilter === 'all'
                    ? 'No recent activity recorded yet.'
                    : `No recent ${activityFilter === 'payment' ? 'payments' : 'check-ins'} found.`}
                </span>
              </div>
            ) : (
              filteredActivity.map((act) => {
                const isPayment = act.type === 'payment';
                return (
                  <div key={act.id} className="activity-item dash-activity-item">
                    <div className="activity-left">
                      <div
                        className={`dash-activity-icon ${isPayment ? 'is-payment' : 'is-attendance'}`}
                        aria-hidden="true"
                      >
                        {isPayment ? <Icons.Receipt size={14} /> : <Icons.Attendance size={14} />}
                      </div>
                      <div className="dash-activity-copy">
                        <div className="dash-activity-top">
                          <span className="activity-name">{act.title}</span>
                          <span className={`dash-activity-tag ${isPayment ? 'is-payment' : 'is-attendance'}`}>
                            {isPayment ? 'Payment' : 'Check-in'}
                          </span>
                        </div>
                        <div className="activity-subtitle">{act.subtitle}</div>
                      </div>
                    </div>
                    <time className="activity-time number-tabular">{act.time}</time>
                  </div>
                );
              })
            )}
          </div>

          <div className="dash-panel-footer">
            <button type="button" className="dash-link-btn" onClick={() => navigate('#/payments')}>
              <span>Billing ledger</span>
              <Icons.ArrowUpRight size={13} />
            </button>
            <button type="button" className="dash-link-btn" onClick={() => navigate('#/attendance')}>
              <span>Attendance desk</span>
              <Icons.ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        <div className="section-card dash-panel-card">
          <div className="section-card-header dash-panel-header">
            <div className="dash-panel-title-wrap">
              <h2 className="section-card-title">Memberships Expiring</h2>
            </div>
            <span
              className={`badge ${
                data?.expiringMembers?.length ? 'badge-warning' : 'badge-success'
              }`}
            >
              {data?.expiringMembers?.length ? 'Action Required' : 'All Clear'}
            </span>
          </div>

          <div className="expiring-list dash-expiring-list">
            {loading && !data ? (
              [1, 2, 3].map((i) => (
                <div key={i} className="expiring-item">
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="skeleton-line" style={{ width: '52%', height: 12 }} />
                    <div className="skeleton-line" style={{ width: '68%', height: 11 }} />
                  </div>
                  <div className="skeleton-line" style={{ width: 58, height: 26 }} />
                </div>
              ))
            ) : !data?.expiringMembers?.length ? (
              <div className="dash-empty-inline">
                <Icons.Check size={18} />
                <span>No memberships expiring in the next 7 days.</span>
              </div>
            ) : (
              data.expiringMembers.map((m) => (
                <div key={m.id} className="expiring-item dash-expiring-item">
                  <div className="dash-expiring-left">
                    <div className="dash-expiring-avatar" aria-hidden="true">
                      {getInitials(m.name)}
                    </div>
                    <div className="expiring-info">
                      <div className="dash-expiring-name-row">
                        <span className="expiring-name">{m.name}</span>
                        {m.renewalProbability !== null && m.renewalProbability !== undefined && (
                          <span
                            className={`badge dash-ml-pill ${
                              m.renewalProbability >= 70
                                ? 'badge-success'
                                : m.renewalProbability >= 45
                                ? 'badge-warning'
                                : 'badge-danger'
                            }`}
                            title={m.riskLevel ? `ML forecast: ${m.riskLevel}` : 'Predicted renewal likelihood'}
                          >
                            {m.renewalProbability}% renew
                          </span>
                        )}
                      </div>
                      <span className="expiring-plan">
                        <span>{m.planName}</span>
                        <span aria-hidden="true">•</span>
                        <span>{m.label}</span>
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate(`#/members/${m.id}`)}
                  >
                    Renew
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Quick Operational Actions */}
      <section className="dash-quick-section" aria-label="Quick operational actions">
        <div className="dash-quick-label">Quick Operational Actions</div>
        <div className="dash-quick-grid">
          <button type="button" className="dash-quick-card" onClick={() => navigate('#/members?new=1')}>
            <span className="dash-quick-icon is-accent">
              <Icons.Plus size={15} />
            </span>
            <span className="dash-quick-copy">
              <strong>Add Member</strong>
              <span>Enroll new profile & plan</span>
            </span>
            <Icons.ArrowUpRight size={14} className="dash-quick-arrow" />
          </button>

          <button type="button" className="dash-quick-card" onClick={() => navigate('#/payments?new=1')}>
            <span className="dash-quick-icon">
              <Icons.Receipt size={15} />
            </span>
            <span className="dash-quick-copy">
              <strong>Record Payment</strong>
              <span>Log invoice & GST receipt</span>
            </span>
            <Icons.ArrowUpRight size={14} className="dash-quick-arrow" />
          </button>

          <button type="button" className="dash-quick-card" onClick={() => navigate('#/attendance')}>
            <span className="dash-quick-icon">
              <Icons.Attendance size={15} />
            </span>
            <span className="dash-quick-copy">
              <strong>Mark Attendance</strong>
              <span>Front-desk check-in toggle</span>
            </span>
            <Icons.ArrowUpRight size={14} className="dash-quick-arrow" />
          </button>

          <button type="button" className="dash-quick-card" onClick={() => navigate('#/plans?new=1')}>
            <span className="dash-quick-icon">
              <Icons.Plans size={15} />
            </span>
            <span className="dash-quick-copy">
              <strong>Create Plan</strong>
              <span>Add membership tier</span>
            </span>
            <Icons.ArrowUpRight size={14} className="dash-quick-arrow" />
          </button>
        </div>
      </section>

      {/* Project Team Credits */}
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
