'use client';

import { useMemo } from 'react';

const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const LOCATION_PALETTE = ['#378ADD', '#E24B4A', '#1D9E75', '#EF9F27', '#7F77DD', '#D85A30', '#639922', '#BA7517', '#94a3b8'];

const TOP_N = 8;

const S = {
  row: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 20,
    marginTop: 24,
    marginBottom: 8,
  },
  card: {
    background: '#fff',
    borderRadius: 16,
    boxShadow: '0 2px 12px rgba(29, 58, 92, 0.08)',
    border: '1px solid rgba(29, 58, 92, 0.08)',
    padding: '18px 20px 22px',
    minHeight: 320,
    display: 'flex',
    flexDirection: 'column',
  },
  cardHead: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    flexWrap: 'wrap',
    gap: 8,
  },
  cardTitle: {
    fontFamily: "'Source Sans 3', system-ui, sans-serif",
    fontSize: 16,
    fontWeight: 700,
    color: '#0f172a',
    letterSpacing: '-0.02em',
  },
  trendBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    fontSize: 13,
    fontWeight: 600,
  },
  barArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'flex-end',
    minHeight: 220,
    paddingTop: 8,
  },
  barGrid: {
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    flex: 1,
    borderLeft: '1px solid #e2e8f0',
    borderBottom: '1px solid #e2e8f0',
    padding: '0 4px 4px 8px',
    backgroundImage: `
      linear-gradient(to right, rgba(148,163,184,0.2) 1px, transparent 1px),
      linear-gradient(to top, rgba(148,163,184,0.25) 1px, transparent 1px)
    `,
    backgroundSize: 'calc(100% / 12) 100%, 100% 20%',
    backgroundPosition: 'bottom',
  },
  barCol: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', minWidth: 0 },
  barFill: {
    width: '100%',
    maxWidth: 36,
    borderRadius: '6px 6px 0 0',
    background: '#9FD4ED',
    minHeight: 4,
    transition: 'height 0.25s ease',
  },
  barLabel: { fontSize: 10, fontWeight: 600, color: '#475569', marginTop: 8, textAlign: 'center' },
  yAxis: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    fontSize: 10,
    color: '#64748b',
    paddingRight: 6,
    width: 28,
    textAlign: 'right',
    marginBottom: 22,
  },
  barRow: { display: 'flex', flex: 1, gap: 4 },
  donutWrap: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    gap: 14,
  },
  legend: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '8px 14px',
    width: '100%',
    maxHeight: 130,
    overflowY: 'auto',
    paddingRight: 2,
  },
  legItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    fontSize: 12,
    color: '#334155',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
  },
  legDot: { width: 9, height: 9, borderRadius: 999, flexShrink: 0 },
};

// ─── Geometry helpers ────────────────────────────────────────────────────────

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function donutArcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const startOuter = polarToCartesian(cx, cy, rOuter, endAngle);
  const endOuter   = polarToCartesian(cx, cy, rOuter, startAngle);
  const startInner = polarToCartesian(cx, cy, rInner, startAngle);
  const endInner   = polarToCartesian(cx, cy, rInner, endAngle);
  const large = endAngle - startAngle <= 180 ? 0 : 1;
  return [
    'M', startOuter.x, startOuter.y,
    'A', rOuter, rOuter, 0, large, 0, endOuter.x, endOuter.y,
    'L', startInner.x, startInner.y,
    'A', rInner, rInner, 0, large, 1, endInner.x, endInner.y,
    'Z',
  ].join(' ');
}

// ─── Donut chart ─────────────────────────────────────────────────────────────

function DonutChart({ segments, centerLabel }) {
  const cx = 100, cy = 100, rOuter = 88, rInner = 52;
  let angle = 0;
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;

  return (
    <svg width={200} height={200} viewBox="0 0 200 200" aria-label="Members by location">
      {segments.map((seg, i) => {
        const slice = (seg.value / total) * 360;
        const start = angle;
        const end = angle + slice;
        angle = end;
        if (slice < 0.1) return null;
        const d = donutArcPath(cx, cy, rOuter, rInner, start, end);
        return (
          <path key={i} d={d} fill={seg.color} stroke="#fff" strokeWidth={1.5} />
        );
      })}
      <text
        x={cx} y={cy - 6}
        textAnchor="middle" dominantBaseline="middle"
        fill="#0f172a" fontSize="14" fontWeight="700"
      >
        {centerLabel}
      </text>
      <text
        x={cx} y={cy + 11}
        textAnchor="middle" dominantBaseline="middle"
        fill="#64748b" fontSize="10"
      >
        members
      </text>
    </svg>
  );
}

// ─── Data processing ─────────────────────────────────────────────────────────

/**
 * Deduplicates locations by merging entries with the same name (case-insensitive),
 * sorts descending by count, keeps top TOP_N, and collapses the rest into "Others".
 */
function processLocations(locations) {
  if (!locations || !locations.length) return [];

  // 1. Merge duplicates
  const map = new Map();
  for (const row of locations) {
    const key = row.label.trim().toUpperCase();
    if (map.has(key)) {
      map.get(key).count += row.count || 0;
    } else {
      map.set(key, { label: row.label.trim(), count: row.count || 0 });
    }
  }

  // 2. Sort descending
  const merged = [...map.values()].sort((a, b) => b.count - a.count);

  // 3. Group tail into "Others"
  const top = merged.slice(0, TOP_N);
  const rest = merged.slice(TOP_N);
  const othersCount = rest.reduce((s, x) => s + x.count, 0);
  const all = othersCount > 0 ? [...top, { label: 'Others', count: othersCount }] : top;

  return all;
}

// ─── Main component ──────────────────────────────────────────────────────────

/**
 * @param {object} props
 * @param {{
 *   monthlyFormSubmissions?: number[],
 *   registrationTrendPct?: number,
 *   membersByLocation?: { label: string, count: number }[],
 *   year?: number
 * } | null} props.chartData
 * @param {boolean} props.loading
 */
export default function SystemAdminExecutiveCharts({ chartData, loading }) {
  const monthly  = chartData?.monthlyFormSubmissions ?? Array(12).fill(0);
  const trend    = chartData?.registrationTrendPct   ?? 0;
  const locations = chartData?.membersByLocation     ?? [];

  const maxMonthly = useMemo(() => Math.max(1, ...monthly), [monthly]);

  // Y-axis tick labels
  const yTicks = useMemo(
    () => [100, 80, 60, 40, 20, 0].map((p) => Math.round((p / 100) * maxMonthly)),
    [maxMonthly],
  );

  const { segments, legend, centerLabel } = useMemo(() => {
    const processed = processLocations(locations);

    if (!processed.length) {
      return {
        segments:    [{ label: 'No data', value: 1, color: '#e2e8f0' }],
        legend:      [{ label: 'No data', value: 1, color: '#e2e8f0', pct: 100 }],
        centerLabel: '—',
      };
    }

    const total = processed.reduce((s, x) => s + x.count, 0) || 1;

    const segs = processed.map((row, i) => ({
      label: row.label.length > 20 ? `${row.label.slice(0, 18)}…` : row.label,
      value: Math.max(0, row.count),
      color: LOCATION_PALETTE[i % LOCATION_PALETTE.length],
    }));

    const leg = segs.map((s) => ({
      ...s,
      pct: Math.round((s.value / total) * 100),
    }));

    const t = segs.reduce((s, x) => s + x.value, 0);
    let cl = '—';
    if (t > 0) {
      if (t >= 100000) cl = `${(t / 100000).toFixed(1)}L`;
      else if (t >= 1000) cl = `${(t / 1000).toFixed(1)}k`;
      else cl = String(Math.round(t));
    }

    return { segments: segs, legend: leg, centerLabel: cl };
  }, [locations]);

  // ── Loading state ──
  if (loading) {
    return (
      <div style={{ ...S.row, gridTemplateColumns: '1fr' }}>
        <div
          style={{
            ...S.card,
            minHeight: 120,
            justifyContent: 'center',
            alignItems: 'center',
            color: '#64748b',
            fontSize: 14,
          }}
        >
          Loading charts…
        </div>
      </div>
    );
  }

  const trendColor = trend < 0 ? '#b91c1c' : '#15803d';
  const trendBg    = trend < 0 ? '#fef2f2' : '#f0fdf4';

  return (
    <>
      <style>{`
        @media (max-width: 900px) {
          .sys-admin-exec-charts { grid-template-columns: 1fr !important; }
        }
        .sys-admin-exec-charts .legend-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .sys-admin-exec-charts .legend-scroll::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 2px;
        }
      `}</style>

      <div className="sys-admin-exec-charts" style={S.row}>

        {/* ── Bar chart card ── */}
        <div style={S.card}>
          <div style={S.cardHead}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span style={S.cardTitle}>Monthly Form Submissions</span>
              <span
                style={{
                  ...S.trendBadge,
                  color: trendColor,
                  background: trendBg,
                  borderRadius: 20,
                  padding: '2px 8px',
                }}
                title="Change vs previous month"
              >
                <span aria-hidden>{trend < 0 ? '↘' : '↗'}</span>
                {trend >= 0 ? '+' : ''}
                {trend}%
              </span>
            </div>
          </div>

          <div style={S.barArea}>
            <div style={S.barRow}>
              {/* Y axis */}
              <div style={S.yAxis}>
                {yTicks.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>

              {/* Bars */}
              <div style={{ ...S.barGrid, flex: 1, height: 308 }}>
                {MONTH_SHORT.map((label, i) => {
                  const hPct = Math.max(1, (monthly[i] / maxMonthly) * 100);
                  return (
                    <div key={label} style={{ ...S.barCol, height: '100%' }}>
                      <div
                        style={{
                          flex: 1,
                          width: '100%',
                          display: 'flex',
                          alignItems: 'flex-end',
                          justifyContent: 'center',
                        }}
                      >
                        <div
                          style={{ ...S.barFill, height: `${hPct}%`, maxHeight: '100%' }}
                          title={`${monthly[i]} in ${label}`}
                        />
                      </div>
                      <span style={S.barLabel}>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* ── Donut chart card ── */}
        <div style={S.card}>
          <div style={S.cardHead}>
            <span style={S.cardTitle}>Distributed by location</span>
          </div>

          <div style={S.donutWrap}>
            <DonutChart segments={segments} centerLabel={centerLabel} />

            {/* Scrollable legend — no overflow even with 20+ locations */}
            <div className="legend-scroll" style={S.legend}>
              {legend.map((row, idx) => (
                <div key={`${row.label}-${idx}`} style={S.legItem} title={row.label}>
                  <span style={{ ...S.legDot, background: row.color }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {row.label.toUpperCase()} ({row.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}