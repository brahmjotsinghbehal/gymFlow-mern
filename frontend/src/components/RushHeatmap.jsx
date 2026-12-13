import React, { useState } from 'react';

export function RushHeatmap({ heatmap }) {
  const [hovered, setHovered] = useState(null);

  if (!heatmap || !heatmap.matrix) {
    return (
      <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        Python ML microservice offline. Start <code style={{ color: 'var(--text-secondary)' }}>npm run ml</code> to view peak rush heatmap.
      </div>
    );
  }

  const { hours, matrix, peak, quietest } = heatmap;

  return (
    <div>
      {/* Summary Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <span className="badge badge-success">Busiest: {peak.summary}</span>
          <span className="badge badge-neutral">Quietest: {quietest.summary}</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', minHeight: 18 }}>
          {hovered ? (
            <span>
              <strong style={{ color: 'var(--text)' }}>{hovered.day} • {hovered.hourLabel}</strong> — {hovered.count} avg check-ins
            </span>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>Hover any cell to inspect hourly traffic</span>
          )}
        </div>
      </div>

      {/* Heatmap Grid */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 560 }}>
          {/* Hour labels */}
          <div style={{ display: 'grid', gridTemplateColumns: `44px repeat(${hours.length}, 1fr)`, gap: 4, marginBottom: 6 }}>
            <div />
            {hours.map((h) => (
              <div key={h.hour} style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', fontFamily: 'var(--font-mono)' }}>
                {h.short}
              </div>
            ))}
          </div>

          {/* Day rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {matrix.map((row, rIdx) => (
              <div key={rIdx} style={{ display: 'grid', gridTemplateColumns: `44px repeat(${hours.length}, 1fr)`, gap: 4, alignItems: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {row[0]?.day}
                </div>
                {row.map((cell) => {
                  const alpha = Math.max(0.06, Math.min(0.95, cell.intensity));
                  const isPeak = cell.day === peak.day && cell.hourLabel === peak.hourLabel;
                  return (
                    <div
                      key={`${cell.day}-${cell.hour}`}
                      onMouseEnter={() => setHovered(cell)}
                      onMouseLeave={() => setHovered(null)}
                      style={{
                        height: 22,
                        borderRadius: 3,
                        backgroundColor: `rgba(var(--heatmap-rgb), ${alpha})`,
                        border: isPeak
                          ? '1px solid var(--heatmap-peak-border)'
                          : '1px solid var(--heatmap-border)',
                        cursor: 'pointer',
                        transition: 'transform 120ms ease, border-color 120ms ease',
                      }}
                      title={`${cell.day} ${cell.hourLabel}: ${cell.count} check-ins`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
