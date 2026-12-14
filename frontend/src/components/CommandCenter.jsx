import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icons } from './Icons';

export function parseTrendPercent(label) {
  if (typeof label !== 'string') return null;
  const match = label.match(/[+-]?\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

export function CommandCenter({ data, reportData, loading }) {
  const navigate = useNavigate();
  const kpis = data?.kpis;
  const memberBreakdown = reportData?.members;

  const stats = useMemo(() => {
    const activeMembers = kpis?.activeMembers?.value ?? 0;
    const totalMembers = memberBreakdown?.total ?? kpis?.activeMembers?.totalMembers ?? activeMembers;
    const todayCheckins = kpis?.todayAttendance?.value ?? 0;
    const inGym = kpis?.todayAttendance?.currentlyInGym ?? 0;
    const completedToday = Math.max(0, todayCheckins - inGym);
    const turnoutPct = activeMembers > 0 ? Math.min(100, Math.round((todayCheckins / activeMembers) * 100)) : 0;

    const expiringCount = memberBreakdown?.expiringSoon ?? kpis?.expiringMemberships?.value ?? 0;
    const expiredCount = memberBreakdown?.expired ?? Math.max(0, totalMembers - activeMembers);
    const healthyActive = memberBreakdown?.active ?? Math.max(0, activeMembers - expiringCount);
    const retentionRate =
      memberBreakdown?.retentionRate ??
      (totalMembers > 0 ? Math.round((activeMembers / totalMembers) * 100) : 0);

    const activeShare = totalMembers > 0 ? (healthyActive / totalMembers) * 100 : 0;
    const expiringShare = totalMembers > 0 ? (expiringCount / totalMembers) * 100 : 0;
    const expiredShare = totalMembers > 0 ? (expiredCount / totalMembers) * 100 : 0;

    const revLabel = kpis?.monthlyRevenue?.changeLabel || '';
    const revNum = parseTrendPercent(revLabel);
    const revDirection =
      revNum === null || revNum === 0 ? 'neutral' : revNum < 0 ? 'negative' : 'positive';
    const sixMonthTotal = (data?.chartData || []).reduce(
      (sum, item) => sum + (Number(item.revenue) || 0),
      0
    );

    return {
      activeMembers,
      totalMembers,
      todayCheckins,
      inGym,
      completedToday,
      turnoutPct,
      healthyActive,
      expiringCount,
      expiredCount,
      retentionRate,
      activeShare,
      expiringShare,
      expiredShare,
      revLabel,
      revDirection,
      sixMonthTotal,
    };
  }, [data, kpis, memberBreakdown]);

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stats.turnoutPct / 100) * circumference;

  const urgentMember = data?.expiringMembers?.[0] || null;
  const dailyEvents = (data?.recentActivity || []).slice(0, 4);

  if (loading && !data) {
    return (
      <section className="cmd-center" aria-label="GymFlow Command Center loading">
        <div className="cmd-center-top">
          <div className="skeleton-line" style={{ width: 210, height: 16 }} />
          <div className="skeleton-line" style={{ width: 240, height: 28 }} />
        </div>
        <div className="cmd-center-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="cmd-tile" style={{ minHeight: 112, justifyContent: 'center', gap: 10 }}>
              <div className="skeleton-line" style={{ width: '48%', height: 11 }} />
              <div className="skeleton-line" style={{ width: '78%', height: 22 }} />
              <div className="skeleton-line" style={{ width: '62%', height: 11 }} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!data || !kpis) return null;

  return (
    <section className="cmd-center" aria-labelledby="cmd-center-heading">
      {/* Header & Quick Operational Shortcuts */}
      <div className="cmd-center-top">
        <div className="cmd-center-brand">
          <span className="cmd-center-badge">
            <span className="pulse-dot" aria-hidden="true" />
            Live
          </span>
          <div>
            <h2 id="cmd-center-heading" className="cmd-center-title">
              GymFlow Command Center
            </h2>
            <p className="cmd-center-subtitle">
              Real-time floor turnout, membership health, and revenue pulse
            </p>
          </div>
        </div>

        <div className="cmd-shortcuts" role="group" aria-label="Command center shortcuts">
          <button
            type="button"
            className="cmd-shortcut-btn is-primary"
            onClick={() => navigate('/attendance')}
          >
            <Icons.Attendance size={13} />
            <span>Check-In</span>
          </button>
          <button
            type="button"
            className="cmd-shortcut-btn"
            onClick={() => navigate('/members?new=1')}
          >
            <Icons.Plus size={13} />
            <span>Member</span>
          </button>
          <button
            type="button"
            className="cmd-shortcut-btn"
            onClick={() => navigate('/payments?new=1')}
          >
            <Icons.Receipt size={13} />
            <span>Payment</span>
          </button>
          <button
            type="button"
            className="cmd-shortcut-btn"
            onClick={() => navigate('/reports')}
          >
            <Icons.Reports size={13} />
            <span>Reports</span>
          </button>
        </div>
      </div>

      {/* 3 Core Operational Telemetry Tiles */}
      <div className="cmd-center-grid">
        {/* Tile 1: Attendance Progress Gauge */}
        <button
          type="button"
          className="cmd-tile cmd-tile-interactive"
          onClick={() => navigate('/attendance')}
        >
          <div className="cmd-tile-head">
            <span className="cmd-tile-label">Today's Attendance Progress</span>
            <Icons.ArrowUpRight size={13} className="cmd-tile-arrow" />
          </div>

          <div className="cmd-attendance-body">
            <div className="cmd-ring-wrap" aria-hidden="true">
              <svg width="60" height="60" viewBox="0 0 60 60" className="cmd-ring-svg">
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="5"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 30 30)"
                  className="cmd-ring-progress"
                />
              </svg>
              <span className="cmd-ring-value number-tabular">{stats.turnoutPct}%</span>
            </div>

            <div className="cmd-attendance-metrics">
              <div className="cmd-metric-main number-tabular">
                {stats.todayCheckins}
                <span>of {stats.activeMembers} active</span>
              </div>
              <div className="cmd-mini-pills">
                <span className="cmd-mini-pill is-accent number-tabular">
                  {stats.inGym} on floor
                </span>
                <span className="cmd-mini-pill number-tabular">
                  {stats.completedToday} completed
                </span>
              </div>
            </div>
          </div>
        </button>

        {/* Tile 2: Member Health & Expiry Breakdown */}
        <div className="cmd-tile">
          <div className="cmd-tile-head">
            <button
              type="button"
              className="cmd-tile-label-btn"
              onClick={() => navigate('/members')}
            >
              <span>Membership Health</span>
              <Icons.ArrowUpRight size={13} className="cmd-tile-arrow" />
            </button>
            <span className="badge badge-success number-tabular">
              {stats.retentionRate}% retained
            </span>
          </div>

          {stats.totalMembers > 0 ? (
            <>
              <div
                className="cmd-health-bar"
                role="img"
                aria-label={`${stats.healthyActive} active, ${stats.expiringCount} expiring soon, ${stats.expiredCount} expired`}
              >
                {stats.activeShare > 0 && (
                  <span className="cmd-health-seg is-active" style={{ width: `${stats.activeShare}%` }} />
                )}
                {stats.expiringShare > 0 && (
                  <span className="cmd-health-seg is-expiring" style={{ width: `${stats.expiringShare}%` }} />
                )}
                {stats.expiredShare > 0 && (
                  <span className="cmd-health-seg is-expired" style={{ width: `${stats.expiredShare}%` }} />
                )}
              </div>

              <div className="cmd-health-legend number-tabular">
                <span><i className="cmd-dot is-active" />{stats.healthyActive} active</span>
                <span><i className="cmd-dot is-expiring" />{stats.expiringCount} expiring</span>
                <span><i className="cmd-dot is-expired" />{stats.expiredCount} expired</span>
              </div>
            </>
          ) : (
            <div className="cmd-inline-empty">No members enrolled yet.</div>
          )}

          {urgentMember ? (
            <button
              type="button"
              className="cmd-urgent-link"
              onClick={() => navigate(`/members/${urgentMember.id}`)}
            >
              <span className="cmd-urgent-text">
                <strong>Next expiry:</strong> {urgentMember.name} ({urgentMember.label})
              </span>
              <span className="cmd-urgent-cta">Renew</span>
            </button>
          ) : (
            <div className="cmd-all-clear">
              <Icons.Check size={13} />
              <span>No memberships expiring within 7 days</span>
            </div>
          )}
        </div>

        {/* Tile 3: Revenue Performance & Peak Load */}
        <div className="cmd-tile">
          <div className="cmd-tile-head">
            <button
              type="button"
              className="cmd-tile-label-btn"
              onClick={() => navigate('/payments')}
            >
              <span>Revenue Performance</span>
              <Icons.ArrowUpRight size={13} className="cmd-tile-arrow" />
            </button>
            {stats.revLabel && (
              <span
                className={`dash-trend-pill ${
                  stats.revDirection === 'negative'
                    ? 'is-negative'
                    : stats.revDirection === 'positive'
                    ? 'is-positive'
                    : 'is-neutral'
                }`}
              >
                {stats.revDirection === 'negative' ? (
                  <Icons.TrendingDown size={11} />
                ) : stats.revDirection === 'positive' ? (
                  <Icons.TrendingUp size={11} />
                ) : null}
                {stats.revLabel}
              </span>
            )}
          </div>

          <div className="cmd-revenue-row">
            <span className="cmd-revenue-amount number-tabular">
              {kpis.monthlyRevenue.formatted}
            </span>
            {stats.sixMonthTotal > 0 && (
              <span className="cmd-revenue-sub number-tabular">
                6-mo ₹{stats.sixMonthTotal.toLocaleString('en-IN')}
              </span>
            )}
          </div>

          <div className="cmd-revenue-foot">
            {data.peakRush ? (
              <button
                type="button"
                className="cmd-peak-link"
                onClick={() => navigate('/reports')}
              >
                <span>Peak floor hour:</span>
                <strong>{data.peakRush.summary}</strong>
                <Icons.ArrowUpRight size={12} />
              </button>
            ) : (
              <button
                type="button"
                className="cmd-peak-link"
                onClick={() => navigate('/reports')}
              >
                <span>View revenue & retention reports</span>
                <Icons.ArrowUpRight size={12} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Visual Daily Activity Pulse Strip */}
      <div className="cmd-timeline-bar">
        <div className="cmd-timeline-label">Daily Pulse</div>
        {!dailyEvents.length ? (
          <div className="cmd-timeline-empty">
            No check-ins or payments logged yet today.
          </div>
        ) : (
          <div className="cmd-timeline-items">
            {dailyEvents.map((ev) => {
              const isPayment = ev.type === 'payment';
              return (
                <button
                  key={ev.id}
                  type="button"
                  className="cmd-pulse-chip"
                  onClick={() => navigate(isPayment ? '/payments' : '/attendance')}
                  title={`${ev.title}: ${ev.subtitle}`}
                >
                  <span className={`cmd-dot ${isPayment ? 'is-active' : 'is-info'}`} />
                  <span className="cmd-pulse-name">{ev.title}</span>
                  <span className="cmd-pulse-action">
                    {isPayment ? 'Payment' : 'Check-in'}
                  </span>
                  <span className="cmd-pulse-time number-tabular">{ev.time}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
