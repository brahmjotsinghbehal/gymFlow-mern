import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Api } from '../api';
import { Icons } from '../components/Icons';
import { RevenueChart, AttendanceBars } from '../components/Charts';
import { RushHeatmap } from '../components/RushHeatmap';
import { useToast } from '../components/Toast';

export function ReportsView() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const toast = useToast();

  useEffect(() => {
    Api.get('/reports')
      .then((res) => {
        if (res.success) setData(res.data);
      })
      .catch((err) => toast.error('Failed to load reports: ' + err.message));
  }, []);

  const exportCSV = () => {
    if (!data) {
      toast.error('No report data available to export.');
      return;
    }

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += '--- GYMFLOW EXECUTIVE SUMMARY REPORT ---\r\n\r\n';
    csvContent += 'MEMBER METRICS\r\n';
    csvContent += `Total Members,${data.members.total}\r\n`;
    csvContent += `Active Members,${data.members.active}\r\n`;
    csvContent += `Expiring Soon,${data.members.expiringSoon}\r\n`;
    csvContent += `Expired,${data.members.expired}\r\n`;
    csvContent += `Retention Rate,${data.members.retentionRate}%\r\n\r\n`;

    csvContent += 'MONTHLY REVENUE\r\n';
    csvContent += 'Month,Revenue (INR)\r\n';
    data.monthlyRevenue.forEach((r) => {
      csvContent += `${r.month},${r.revenue}\r\n`;
    });
    csvContent += '\r\n';

    csvContent += 'PAYMENT CHANNELS\r\n';
    csvContent += 'Method,Transactions,Amount (INR)\r\n';
    data.revenueByMethod.forEach((m) => {
      csvContent += `${m.method},${m.count},${m.amount}\r\n`;
    });

    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `gymflow_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('CSV Report downloaded successfully.');
  };

  const m = data?.members;
  const totalRev = data?.revenueByMethod?.reduce((acc, x) => acc + x.amount, 0) || 0;

  return (
    <div className="page-shell page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">Executive Reports</h1>
          <p className="page-subtitle">Actionable unit economics, member retention, and attendance dynamics.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary btn-sm" onClick={exportCSV}>
            <Icons.Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        {!data ? (
          [1, 2, 3, 4].map((i) => (
            <div key={i} className="kpi-card dash-skeleton-card">
              <div className="skeleton-line" style={{ width: '48%', height: 11 }} />
              <div className="skeleton-line" style={{ width: '58%', height: 24 }} />
              <div className="skeleton-line" style={{ width: '52%', height: 11 }} />
            </div>
          ))
        ) : (
          <>
            <div className="kpi-card">
              <span className="kpi-title">Total Enrolled</span>
              <div className="kpi-value number-tabular">{m?.total ?? 0}</div>
              <div className="kpi-subtext">Lifetime roster</div>
            </div>
            <div className="kpi-card">
              <span className="kpi-title">Active Retention</span>
              <div className="kpi-value number-tabular" style={{ color: 'var(--accent)' }}>
                {m ? `${m.retentionRate}%` : '0%'}
              </div>
              <div className="kpi-subtext"><span className="indicator-positive">Active vs Lapsed ratio</span></div>
            </div>
            <div className="kpi-card">
              <span className="kpi-title">Expiring / At-Risk</span>
              <div className="kpi-value number-tabular" style={{ color: 'var(--warning)' }}>{m?.expiringSoon ?? 0}</div>
              <div className="kpi-subtext">Requires follow-up</div>
            </div>
            <div className="kpi-card">
              <span className="kpi-title">Churned / Expired</span>
              <div className="kpi-value number-tabular" style={{ color: 'var(--danger)' }}>{m?.expired ?? 0}</div>
              <div className="kpi-subtext">Past due date</div>
            </div>
          </>
        )}
      </div>

      <div className="dashboard-grid">
        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">Revenue by Month</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Last 6 billing cycles</div>
            </div>
          </div>
          <div style={{ minHeight: 180, width: '100%' }}>
            <RevenueChart data={data?.monthlyRevenue || []} />
          </div>
        </div>

        <div className="chart-card">
          <div className="chart-header">
            <div>
              <div className="chart-title">Daily Attendance Trends</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Past 7 days turnstile counts</div>
            </div>
          </div>
          <div style={{ minHeight: 180, width: '100%' }}>
            <AttendanceBars data={data?.attendanceTrend || []} />
          </div>
        </div>
      </div>

      <div className="table-container" style={{ marginTop: 20 }}>
        <div className="table-toolbar">
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Revenue Breakdown by Payment Channel</div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Payment Channel</th>
                <th>Transactions</th>
                <th>Total Collected</th>
                <th style={{ textAlign: 'right' }}>Share of Total</th>
              </tr>
            </thead>
            <tbody>
              {!data ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    Loading breakdown...
                  </td>
                </tr>
              ) : !data.revenueByMethod.length ? (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    No revenue data recorded yet.
                  </td>
                </tr>
              ) : (
                data.revenueByMethod.map((item) => {
                  const sharePct = totalRev > 0 ? Math.round((item.amount / totalRev) * 100) : 0;
                  return (
                    <tr key={item.method}>
                      <td><strong>{item.method}</strong></td>
                      <td className="number-tabular">{item.count}</td>
                      <td className="number-tabular" style={{ fontWeight: 700 }}>₹{item.amount.toLocaleString('en-IN')}</td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="badge badge-neutral">{sharePct}%</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ML Peak Rush Heatmap */}
      <div className="section-card" style={{ marginTop: 24 }}>
        <div className="section-card-header">
          <div>
            <div className="section-card-title">Peak Rush Hours Heatmap</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
              Busiest gym floor hours computed by Python Flask analytics service
            </div>
          </div>
          <span className={`badge ${data?.mlOnline ? 'badge-success' : 'badge-neutral'}`}>
            {data?.mlOnline ? 'ML Service Online' : 'ML Offline'}
          </span>
        </div>
        <RushHeatmap heatmap={data?.rushHeatmap} />
      </div>

      {/* ML Renewal & Churn Forecast Table */}
      <div className="table-container" style={{ marginTop: 24 }}>
        <div className="table-toolbar">
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>Member Renewal Probability Forecast</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Logistic Regression predictions ranked by churn risk
            </div>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Renewal Chance</th>
                <th>Risk Level</th>
                <th>Key Factors</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {!data?.renewalPredictions?.length ? (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>
                    {data?.mlOnline === false
                      ? 'Start the Flask ML microservice (npm run ml) to view renewal predictions.'
                      : 'Loading predictions...'}
                  </td>
                </tr>
              ) : (
                data.renewalPredictions.slice(0, 10).map((p) => {
                  const badgeClass =
                    p.renewalProbability >= 70
                      ? 'badge-success'
                      : p.renewalProbability >= 45
                      ? 'badge-warning'
                      : 'badge-danger';
                  return (
                    <tr key={p.memberId}>
                      <td><strong style={{ color: 'var(--text)' }}>{p.name}</strong></td>
                      <td className="number-tabular">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 64, height: 5, background: 'var(--surface-hover)', borderRadius: 3, overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${p.renewalProbability}%`,
                                height: '100%',
                                background:
                                  p.renewalProbability >= 70
                                    ? 'var(--accent)'
                                    : p.renewalProbability >= 45
                                    ? 'var(--warning)'
                                    : 'var(--danger)',
                              }}
                            />
                          </div>
                          <span style={{ fontWeight: 700 }}>{p.renewalProbability}%</span>
                        </div>
                      </td>
                      <td><span className={`badge ${badgeClass}`}>{p.riskLevel}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {(p.factors || []).join(' • ')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/members/${p.memberId}`)}
                        >
                          View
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
    </div>
  );
}
