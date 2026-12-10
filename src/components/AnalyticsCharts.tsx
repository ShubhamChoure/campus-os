'use client';

import type { CollegeDimensionScores, PlacementTrendPoint } from '@/lib/capstone-engine';

const SERIES_COLORS = [
  { stroke: '#2563eb', fill: 'rgba(37, 99, 235, 0.16)', dot: 'bg-blue-600' },
  { stroke: '#059669', fill: 'rgba(5, 150, 105, 0.14)', dot: 'bg-emerald-600' },
  { stroke: '#7c3aed', fill: 'rgba(124, 58, 237, 0.14)', dot: 'bg-violet-600' },
];

const AXES: Array<{ key: keyof Pick<CollegeDimensionScores, 'placements' | 'roi' | 'reality' | 'faculty' | 'campus'>; label: string }> = [
  { key: 'placements', label: 'Placements' },
  { key: 'roi', label: '4-Yr ROI' },
  { key: 'reality', label: 'Reality Score' },
  { key: 'faculty', label: 'Faculty Ratio' },
  { key: 'campus', label: 'Campus Size' },
];

export function CollegeRadarChart({ items }: { items: CollegeDimensionScores[] }) {
  const cx = 175;
  const cy = 148;
  const maxR = 96;
  const levels = [25, 50, 75, 100];

  const getPoint = (axisIdx: number, score: number) => {
    const angle = (Math.PI * 2 * axisIdx) / AXES.length - Math.PI / 2;
    const r = (Math.max(0, Math.min(100, score)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 350 295"
        className="w-full max-w-[360px] h-auto"
        role="img"
        aria-label={`5-axis performance radar chart comparing ${items.map((i) => i.collegeName).join(', ')}`}
      >
        {/* Concentric pentagons */}
        {levels.map((lvl) => {
          const pts = AXES.map((_, idx) => {
            const p = getPoint(idx, lvl);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth={lvl === 100 ? 1.2 : 0.9}
              strokeDasharray={lvl === 100 ? undefined : '2 2'}
            />
          );
        })}

        {/* Axis spokes & labels */}
        {AXES.map((axis, idx) => {
          const edge = getPoint(idx, 100);
          const labelPos = getPoint(idx, 121);
          const anchor =
            labelPos.x < cx - 18 ? 'end' : labelPos.x > cx + 18 ? 'start' : 'middle';
          return (
            <g key={axis.key}>
              <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke="#cbd5e1" strokeWidth="1" />
              <text
                x={labelPos.x}
                y={labelPos.y + 4}
                textAnchor={anchor}
                className="fill-slate-600 text-[11px] font-medium"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        {/* College polygons */}
        {items.slice(0, 3).map((item, sIdx) => {
          const palette = SERIES_COLORS[sIdx % SERIES_COLORS.length];
          const pts = AXES.map((axis, aIdx) => {
            const p = getPoint(aIdx, item[axis.key]);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <g key={`${item.collegeId}-${sIdx}`}>
              <polygon
                points={pts}
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {AXES.map((axis, aIdx) => {
                const p = getPoint(aIdx, item[axis.key]);
                return (
                  <circle
                    key={`${item.collegeId}-${sIdx}-${axis.key}`}
                    cx={p.x}
                    cy={p.y}
                    r="3.2"
                    fill={palette.stroke}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-1 text-xs text-slate-700">
        {items.slice(0, 3).map((item, sIdx) => {
          const palette = SERIES_COLORS[sIdx % SERIES_COLORS.length];
          return (
            <div key={`${item.collegeId}-${sIdx}`} className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-sm ${palette.dot}`} aria-hidden="true" />
              <span className="font-medium truncate max-w-[160px]">{item.collegeName}</span>
              <span className="font-mono tabular-nums text-slate-500">({item.composite})</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlacementTrendChart({
  data,
  collegeName,
}: {
  data: PlacementTrendPoint[];
  collegeName: string;
}) {
  const maxPkg = Math.max(...data.map((d) => d.avgPackage), 10) * 1.18;
  const chartW = 420;
  const chartH = 195;
  const padL = 34;
  const padR = 20;
  const padT = 26;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const slotW = innerW / Math.max(data.length, 1);

  return (
    <svg
      viewBox={`0 0 ${chartW} ${chartH}`}
      className="w-full h-auto"
      role="img"
      aria-label={`4-year placement package trend for ${collegeName}`}
    >
      {/* Horizontal gridlines */}
      {[0, 0.5, 1].map((frac) => {
        const y = padT + innerH * (1 - frac);
        const val = (maxPkg * frac).toFixed(1);
        return (
          <g key={frac}>
            <line
              x1={padL}
              y1={y}
              x2={chartW - padR}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray={frac === 0 ? undefined : '3 3'}
            />
            <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
              {val}
            </text>
          </g>
        );
      })}

      {/* Bars for Avg Package */}
      {data.map((point, idx) => {
        const barW = Math.min(44, slotW * 0.45);
        const cx = padL + slotW * idx + slotW / 2;
        const barH = (point.avgPackage / maxPkg) * innerH;
        const y = padT + innerH - barH;
        const isLatest = idx === data.length - 1;
        return (
          <g key={point.year}>
            <rect
              x={cx - barW / 2}
              y={y}
              width={barW}
              height={Math.max(barH, 2)}
              rx="4"
              fill={isLatest ? '#2563eb' : '#93c5fd'}
            />
            <text
              x={cx}
              y={y - 6}
              textAnchor="middle"
              className="fill-slate-800 text-[11px] font-mono font-semibold"
            >
              ₹{point.avgPackage}L
            </text>
            <text x={cx} y={chartH - 16} textAnchor="middle" className="fill-slate-600 text-[11px] font-medium">
              {point.year}
            </text>
            <text x={cx} y={chartH - 3} textAnchor="middle" className="fill-emerald-700 text-[10px] font-mono">
              {point.placementRate}% placed
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SgpaTrajectoryChart({
  points,
}: {
  points: Array<{ semester: number; sgpa: number }>;
}) {
  if (points.length === 0) return null;

  const chartW = 440;
  const chartH = 175;
  const padL = 38;
  const padR = 24;
  const padT = 26;
  const padB = 30;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const plotPadX = 28;
  const usableW = Math.max(innerW - plotPadX * 2, 1);
  const lowestSgpa = Math.min(...points.map((p) => p.sgpa));
  const minVal = lowestSgpa < 5.5 ? Math.max(0, Math.floor(lowestSgpa - 0.5)) : 5;
  const maxVal = 10;
  const tickStep = (maxVal - minVal) / 3;
  const ticks = [0, 1, 2, 3].map((i) => Number((minVal + tickStep * i).toFixed(1)));

  const toX = (idx: number) =>
    points.length === 1 ? padL + innerW / 2 : padL + plotPadX + (usableW * idx) / (points.length - 1);
  const toY = (val: number) =>
    padT + innerH - ((Math.max(minVal, Math.min(maxVal, val)) - minVal) / Math.max(maxVal - minVal, 1)) * innerH;

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(idx).toFixed(1)} ${toY(pt.sgpa).toFixed(1)}`)
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${chartW} ${chartH}`}
      className="w-full h-auto"
      role="img"
      aria-label="Semester-wise SGPA progression chart"
    >
      {ticks.map((tick) => {
        const y = toY(tick);
        return (
          <g key={tick}>
            <line
              x1={padL}
              y1={y}
              x2={chartW - padR}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-400 text-[10px] font-mono">
              {tick.toFixed(1)}
            </text>
          </g>
        );
      })}

      {points.length > 1 && (
        <path d={linePath} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      )}

      {points.map((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.sgpa);
        return (
          <g key={pt.semester}>
            <circle cx={x} cy={y} r="4.5" fill="#ffffff" stroke="#2563eb" strokeWidth="2.5" />
            <text x={x} y={y - 10} textAnchor="middle" className="fill-slate-900 text-[11px] font-mono font-bold">
              {pt.sgpa.toFixed(2)}
            </text>
            <text x={x} y={chartH - 8} textAnchor="middle" className="fill-slate-600 text-[11px] font-medium">
              Sem {pt.semester}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
