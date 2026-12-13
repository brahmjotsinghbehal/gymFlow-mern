import React from 'react';

export function RevenueChart({ data = [] }) {
  if (!data.length) return null;

  const width = 600;
  const height = 180;
  const padding = { top: 20, right: 20, bottom: 30, left: 20 };

  const revenues = data.map((d) => d.revenue);
  const maxVal = Math.max(...revenues, 10000) * 1.15;
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const points = data.map((d, i) => {
    const x = padding.left + (data.length > 1 ? (i / (data.length - 1)) * chartW : chartW / 2);
    const y = padding.top + chartH - (d.revenue / maxVal) * chartH;
    return { x, y, ...d };
  });

  const pathD = points.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${padding.top + chartH} L ${points[0].x} ${padding.top + chartH} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
      <defs>
        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10E57A" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10E57A" stopOpacity="0.0" />
        </linearGradient>
      </defs>

      <line
        x1={padding.left}
        y1={padding.top + chartH}
        x2={width - padding.right}
        y2={padding.top + chartH}
        stroke="#27272A"
        strokeWidth="1"
      />
      <line
        x1={padding.left}
        y1={padding.top + chartH / 2}
        x2={width - padding.right}
        y2={padding.top + chartH / 2}
        stroke="#1E1E22"
        strokeDasharray="3,3"
        strokeWidth="1"
      />

      <path d={areaD} fill="url(#revenueGradient)" />
      <path
        d={pathD}
        fill="none"
        stroke="#10E57A"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="svg-line-animate"
      />

      {points.map((p) => (
        <g key={p.month} className="chart-point">
          <circle cx={p.x} cy={p.y} r="4" fill="#09090B" stroke="#10E57A" strokeWidth="2" />
          <text
            x={p.x}
            y={height - 8}
            fontSize="11"
            fontWeight="500"
            fill="#71717A"
            textAnchor="middle"
            fontFamily="'Inter', sans-serif"
          >
            {p.month}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function AttendanceBars({ data = [] }) {
  if (!data.length) return null;

  const width = 320;
  const height = 140;
  const padding = { top: 15, right: 15, bottom: 25, left: 15 };

  const counts = data.map((d) => d.count);
  const maxVal = Math.max(...counts, 10) * 1.2;
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const barWidth = Math.min(24, (chartW / data.length) * 0.55);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
      {data.map((d, i) => {
        const x = padding.left + (i + 0.5) * (chartW / data.length) - barWidth / 2;
        const barH = Math.max(2, (d.count / maxVal) * chartH);
        const y = padding.top + chartH - barH;
        const isLatest = i === data.length - 1;
        const color = isLatest ? '#10E57A' : '#27272A';

        return (
          <g key={d.day + i} className="bar-group">
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              rx="3"
              fill={color}
              className="svg-bar-animate"
              style={{ animationDelay: `${i * 45}ms` }}
            />
            <text
              x={x + barWidth / 2}
              y={y - 4}
              fontSize="10"
              fontWeight="600"
              fill="#A1A1AA"
              textAnchor="middle"
              fontFamily="'Inter', sans-serif"
            >
              {d.count}
            </text>
            <text
              x={x + barWidth / 2}
              y={height - 6}
              fontSize="11"
              fontWeight="500"
              fill="#71717A"
              textAnchor="middle"
              fontFamily="'Inter', sans-serif"
            >
              {d.day}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
