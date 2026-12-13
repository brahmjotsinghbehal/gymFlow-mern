import React, { useId, useState } from 'react';

function formatCompactCurrency(value, symbol = '₹') {
  if (value <= 0) return `${symbol}0`;
  if (value >= 100000) return `${symbol}${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (value >= 1000) return `${symbol}${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return `${symbol}${Math.round(value)}`;
}

function getNiceCeiling(rawMax, floor = 1000) {
  const target = Math.max(rawMax, floor);
  const magnitude = Math.pow(10, Math.floor(Math.log10(target)));
  const normalized = target / magnitude;
  let nice;
  if (normalized <= 1.2) nice = 1.2;
  else if (normalized <= 1.5) nice = 1.5;
  else if (normalized <= 2) nice = 2;
  else if (normalized <= 2.5) nice = 2.5;
  else if (normalized <= 3) nice = 3;
  else if (normalized <= 4) nice = 4;
  else if (normalized <= 5) nice = 5;
  else if (normalized <= 6) nice = 6;
  else if (normalized <= 8) nice = 8;
  else nice = 10;
  return nice * magnitude;
}

export function RevenueChart({ data = [], currencySymbol = '₹' }) {
  const [activeIndex, setActiveIndex] = useState(null);
  const gradientId = useId();

  if (!data.length) {
    return (
      <div className="chart-empty">
        No monthly revenue data recorded yet.
      </div>
    );
  }

  const width = 620;
  const height = 200;
  const padding = { top: 18, right: 18, bottom: 30, left: 50 };

  const revenues = data.map((d) => Number(d.revenue) || 0);
  const rawMax = Math.max(...revenues, 0);
  const maxVal = getNiceCeiling(rawMax > 0 ? rawMax * 1.12 : 10000, 1000);
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const points = data.map((d, i) => {
    const rev = Number(d.revenue) || 0;
    const x = padding.left + (data.length > 1 ? (i / (data.length - 1)) * chartW : chartW / 2);
    const y = padding.top + chartH - (rev / maxVal) * chartH;
    const prevRev = i > 0 ? Number(data[i - 1].revenue) || 0 : null;
    const deltaPct =
      prevRev !== null && prevRev > 0
        ? Number((((rev - prevRev) / prevRev) * 100).toFixed(1))
        : null;
    return { x, y, revenue: rev, month: d.month, deltaPct };
  });

  const pathD = points.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`;
  const yTicks = [0, 0.5, 1].map((ratio) => ({
    value: maxVal * ratio,
    y: padding.top + chartH - ratio * chartH,
  }));

  const activePoint = activeIndex !== null ? points[activeIndex] : null;
  const hitSlotWidth = data.length > 1 ? chartW / (data.length - 1) : chartW;

  return (
    <div className="interactive-chart-wrap" onMouseLeave={() => setActiveIndex(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="interactive-chart-svg"
        role="img"
        aria-label="Monthly revenue trajectory chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-line)" stopOpacity="0.24" />
            <stop offset="75%" stopColor="var(--chart-line)" stopOpacity="0.04" />
            <stop offset="100%" stopColor="var(--chart-line)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines & Y-axis labels */}
        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padding.left}
              y1={tick.y}
              x2={width - padding.right}
              y2={tick.y}
              stroke={idx === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)'}
              strokeDasharray={idx === 0 ? undefined : '3,3'}
              strokeWidth="1"
            />
            <text
              x={padding.left - 10}
              y={tick.y + 3.5}
              fontSize="10"
              fontWeight="500"
              fill="var(--chart-tick)"
              textAnchor="end"
              fontFamily="var(--font-mono)"
            >
              {formatCompactCurrency(tick.value, currencySymbol)}
            </text>
          </g>
        ))}

        {/* Area & curve */}
        <path d={areaD} fill={`url(#${gradientId})`} />
        <path
          d={pathD}
          fill="none"
          stroke="var(--chart-line)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="svg-line-animate"
        />

        {/* Active vertical crosshair */}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={padding.top}
            x2={activePoint.x}
            y2={padding.top + chartH}
            stroke="var(--chart-crosshair)"
            strokeDasharray="3,3"
            strokeWidth="1"
          />
        )}

        {/* Data points & X-axis labels */}
        {points.map((p, i) => {
          const isActive = activeIndex === i;
          const isLast = i === points.length - 1;
          const slotX = Math.max(padding.left, p.x - hitSlotWidth / 2);
          const slotW = Math.min(width - padding.right - slotX, hitSlotWidth);

          return (
            <g key={`${p.month}-${i}`} className="chart-point">
              {isActive && (
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="9"
                  fill="var(--chart-halo)"
                />
              )}
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? '5' : isLast ? '4' : '3.25'}
                fill={isActive ? 'var(--chart-line)' : 'var(--chart-point-fill)'}
                stroke="var(--chart-line)"
                strokeWidth="2"
                style={{ transition: 'r 120ms ease, fill 120ms ease' }}
              />
              <text
                x={p.x}
                y={height - 8}
                fontSize="11"
                fontWeight={isActive || isLast ? '600' : '500'}
                fill={isActive ? 'var(--chart-label-active)' : 'var(--chart-tick)'}
                textAnchor="middle"
                fontFamily="var(--font-sans)"
              >
                {p.month}
              </text>
              <rect
                x={slotX}
                y={padding.top - 6}
                width={Math.max(24, slotW)}
                height={chartH + 26}
                fill="transparent"
                className="chart-hit-area"
                tabIndex={0}
                role="button"
                aria-label={`${p.month}: ${currencySymbol}${p.revenue.toLocaleString('en-IN')}`}
                onMouseEnter={() => setActiveIndex(i)}
                onFocus={() => setActiveIndex(i)}
                onBlur={() => setActiveIndex(null)}
              />
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="chart-tooltip"
          style={{
            left: `${Math.min(82, Math.max(18, (activePoint.x / width) * 100))}%`,
            top: `${Math.max(6, (activePoint.y / height) * 100 - 12)}%`,
          }}
        >
          <div className="chart-tooltip-label">{activePoint.month} Revenue</div>
          <div className="chart-tooltip-value number-tabular">
            {currencySymbol}{activePoint.revenue.toLocaleString('en-IN')}
          </div>
          {activePoint.deltaPct !== null && (
            <div
              className={`chart-tooltip-delta ${
                activePoint.deltaPct < 0 ? 'is-negative' : 'is-positive'
              }`}
            >
              {activePoint.deltaPct > 0 ? '+' : ''}
              {activePoint.deltaPct}% vs prev mo
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AttendanceBars({ data = [] }) {
  const [activeIndex, setActiveIndex] = useState(null);

  if (!data.length) {
    return (
      <div className="chart-empty">
        No attendance logs recorded for this period.
      </div>
    );
  }

  const width = 360;
  const height = 200;
  const padding = { top: 22, right: 14, bottom: 30, left: 32 };

  const counts = data.map((d) => Number(d.count) || 0);
  const rawMax = Math.max(...counts, 0);
  const maxVal = getNiceCeiling(rawMax > 0 ? rawMax * 1.2 : 10, 4);
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const slotW = chartW / data.length;
  const barWidth = Math.min(28, slotW * 0.56);

  const yTicks = [0, 0.5, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: padding.top + chartH - ratio * chartH,
  }));

  const bars = data.map((d, i) => {
    const count = Number(d.count) || 0;
    const centerX = padding.left + (i + 0.5) * slotW;
    const x = centerX - barWidth / 2;
    const barH = count > 0 ? Math.max(4, (count / maxVal) * chartH) : 2;
    const y = padding.top + chartH - barH;
    const isLatest = i === data.length - 1;
    return { ...d, count, x, y, barH, centerX, isLatest };
  });

  const activeBar = activeIndex !== null ? bars[activeIndex] : null;

  return (
    <div className="interactive-chart-wrap" onMouseLeave={() => setActiveIndex(null)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="interactive-chart-svg"
        role="img"
        aria-label="Daily attendance check-ins bar chart"
      >
        {/* Gridlines & Y-axis labels */}
        {yTicks.map((tick, idx) => (
          <g key={idx}>
            <line
              x1={padding.left}
              y1={tick.y}
              x2={width - padding.right}
              y2={tick.y}
              stroke={idx === 0 ? 'var(--chart-axis)' : 'var(--chart-grid)'}
              strokeDasharray={idx === 0 ? undefined : '3,3'}
              strokeWidth="1"
            />
            <text
              x={padding.left - 8}
              y={tick.y + 3.5}
              fontSize="10"
              fontWeight="500"
              fill="var(--chart-tick)"
              textAnchor="end"
              fontFamily="var(--font-mono)"
            >
              {tick.value}
            </text>
          </g>
        ))}

        {bars.map((b, i) => {
          const isActive = activeIndex === i;
          const fill = b.isLatest
            ? isActive
              ? 'var(--chart-bar-latest-hover)'
              : 'var(--chart-bar-latest)'
            : isActive
            ? 'var(--chart-bar-hover)'
            : b.count > 0
            ? 'var(--chart-bar)'
            : 'var(--chart-bar-empty)';

          return (
            <g key={`${b.day}-${i}`} className="bar-group">
              <rect
                x={b.x}
                y={b.y}
                width={barWidth}
                height={b.barH}
                rx="4"
                fill={fill}
                className="svg-bar-animate"
                style={{
                  animationDelay: `${i * 40}ms`,
                  transition: 'fill 140ms ease',
                }}
              />
              {(b.count > 0 || isActive || b.isLatest) && (
                <text
                  x={b.centerX}
                  y={b.y - 6}
                  fontSize="10"
                  fontWeight={isActive || b.isLatest ? '700' : '600'}
                  fill={isActive || b.isLatest ? 'var(--chart-label-active)' : 'var(--chart-value-label)'}
                  textAnchor="middle"
                  fontFamily="var(--font-mono)"
                >
                  {b.count}
                </text>
              )}
              <text
                x={b.centerX}
                y={height - 8}
                fontSize="11"
                fontWeight={isActive || b.isLatest ? '600' : '500'}
                fill={isActive ? 'var(--chart-label-active)' : b.isLatest ? 'var(--chart-line)' : 'var(--chart-tick)'}
                textAnchor="middle"
                fontFamily="var(--font-sans)"
              >
                {b.isLatest ? 'Today' : b.day}
              </text>
              <rect
                x={padding.left + i * slotW}
                y={padding.top - 8}
                width={slotW}
                height={chartH + 30}
                fill="transparent"
                className="chart-hit-area"
                tabIndex={0}
                role="button"
                aria-label={`${b.date || b.day}: ${b.count} check-ins`}
                onMouseEnter={() => setActiveIndex(i)}
                onFocus={() => setActiveIndex(i)}
                onBlur={() => setActiveIndex(null)}
              />
            </g>
          );
        })}
      </svg>

      {activeBar && (
        <div
          className="chart-tooltip"
          style={{
            left: `${Math.min(78, Math.max(22, (activeBar.centerX / width) * 100))}%`,
            top: `${Math.max(6, (activeBar.y / height) * 100 - 12)}%`,
          }}
        >
          <div className="chart-tooltip-label">
            {activeBar.isLatest ? 'Today' : activeBar.day}
            {activeBar.date ? ` • ${activeBar.date}` : ''}
          </div>
          <div className="chart-tooltip-value number-tabular">
            {activeBar.count} {activeBar.count === 1 ? 'check-in' : 'check-ins'}
          </div>
        </div>
      )}
    </div>
  );
}
