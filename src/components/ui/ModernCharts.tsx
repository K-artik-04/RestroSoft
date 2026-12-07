'use client';

import React, { useState } from 'react';
import { money, niceMax } from '@/lib/billing';

export interface SplinePoint {
  label: string;
  value: number;
}

export function RevenueAreaChart({
  data,
  height = 175,
}: {
  data: SplinePoint[];
  height?: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 560;
  const padL = 52;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxVal = niceMax(Math.max(100, ...data.map((d) => d.value)));
  const ticks = [0, 0.33, 0.66, 1].map((r) => Math.round(maxVal * r));

  const pts = data.map((d, idx) => {
    const x =
      padL + (data.length > 1 ? (idx / (data.length - 1)) * plotW : plotW / 2);
    const y = padT + plotH - (maxVal ? (d.value / maxVal) * plotH : 0);
    return { x, y, ...d };
  });

  const buildSmoothPath = () => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = Math.min(padT + plotH, Math.max(padT, p1.y + (p2.y - p0.y) / 6));
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = Math.min(padT + plotH, Math.max(padT, p2.y - (p3.y - p1.y) / 6));

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(
        1
      )} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  const linePath = buildSmoothPath();
  const areaPath = pts.length
    ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(
        padT + plotH
      ).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
    : '';

  const hovered = hoverIdx !== null ? pts[hoverIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal dashed grid & Y labels */}
        {ticks.map((t, i) => {
          const y = padT + plotH - (maxVal ? (t / maxVal) * plotH : 0);
          return (
            <g key={i}>
              <line
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-line"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3.5}
                textAnchor="end"
                className="fill-muted text-[10px] font-mono"
              >
                {t >= 1000 ? `${(t / 1000).toFixed(t % 1000 ? 1 : 0)}k` : t}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill="url(#revAreaGrad)" />}

        {/* Smooth spline */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#10b981"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* X axis labels + invisible hover columns */}
        {pts.map((p, idx) => (
          <g key={idx}>
            {p.label && (
              <text
                x={p.x}
                y={height - 6}
                textAnchor="middle"
                className="fill-muted text-[10px] font-mono"
              >
                {p.label}
              </text>
            )}
            <rect
              x={p.x - plotW / Math.max(pts.length * 2, 2)}
              y={padT}
              width={plotW / Math.max(pts.length, 1)}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
              className="cursor-crosshair"
            />
          </g>
        ))}

        {/* Active hover indicator */}
        {hovered && (
          <g>
            <line
              x1={hovered.x}
              x2={hovered.x}
              y1={padT}
              y2={padT + plotH}
              stroke="#10b981"
              strokeDasharray="3 3"
              strokeWidth="1"
              opacity={0.7}
            />
            <circle
              cx={hovered.x}
              cy={hovered.y}
              r={4.5}
              fill="#10b981"
              stroke="#ffffff"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute top-1 right-2 px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-[11px] font-mono shadow-md"
        >
          <span className="text-muted">{hovered.label}: </span>
          <b className="text-accent-ink">{money(hovered.value)}</b>
        </div>
      )}
    </div>
  );
}

export interface DonutSlice {
  name: string;
  value: number;
  pct: number;
  color: string;
}

export function DonutChart({ slices }: { slices: DonutSlice[] }) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const r = 60;
  const strokeW = 22;
  const circumference = 2 * Math.PI * r;

  const total = slices.reduce((acc, s) => acc + s.value, 0) || 1;
  const arcs = slices.reduce<
    Array<
      DonutSlice & {
        len: number;
        offset: number;
        lx: number;
        ly: number;
        idx: number;
      }
    >
  >((acc, s, idx) => {
    const prevSum = acc.reduce((sum, item) => sum + item.value, 0);
    const frac = s.value / total;
    const len = frac * circumference;
    const offset = -(prevSum / total) * circumference;
    const midAngle =
      ((prevSum + s.value / 2) / total) * Math.PI * 2 - Math.PI / 2;
    const labelR = r + 28;
    const lx = cx + Math.cos(midAngle) * labelR;
    const ly = cy + Math.sin(midAngle) * labelR;
    acc.push({ ...s, len, offset, lx, ly, idx });
    return acc;
  }, []);

  const activeSlice = activeIdx !== null ? slices[activeIdx] : null;

  return (
    <div className="relative flex items-center justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-[210px] h-[210px]">
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="currentColor"
          className="text-surface-2"
          strokeWidth={strokeW}
        />

        <g transform={`rotate(-90 ${cx} ${cy})`}>
          {arcs.map((a) => (
            <circle
              key={a.name}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={a.color}
              strokeWidth={activeIdx === a.idx ? strokeW + 4 : strokeW}
              strokeDasharray={`${Math.max(0, a.len - 1.5)} ${circumference}`}
              strokeDashoffset={a.offset}
              className="transition-all duration-150 cursor-pointer"
              onMouseEnter={() => setActiveIdx(a.idx)}
              onMouseLeave={() => setActiveIdx(null)}
            />
          ))}
        </g>

        {arcs.map((a) =>
          a.pct >= 4 ? (
            <text
              key={a.name}
              x={a.lx}
              y={a.ly + 3.5}
              textAnchor="middle"
              className="fill-ink-2 text-[10px] font-mono font-semibold"
            >
              {a.pct.toFixed(2)}
            </text>
          ) : null
        )}

        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          className="fill-muted text-[10px] font-semibold"
        >
          {activeSlice ? activeSlice.name.slice(0, 11) : 'Top Share'}
        </text>
        <text
          x={cx}
          y={cy + 14}
          textAnchor="middle"
          className="fill-ink text-[12px] font-mono font-extrabold"
        >
          {activeSlice
            ? `${activeSlice.pct.toFixed(1)}%`
            : `${slices.reduce((s, x) => s + x.pct, 0).toFixed(0)}%`}
        </text>
      </svg>
    </div>
  );
}
