'use client';

import { useMemo, useState, useCallback, useRef } from 'react';

const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

const COLORS = {
  c1: '#2d3e50',
  c2: '#6c9bcf',
  c3: '#FCDDA6',
  c4: '#A3d2ca',
  other: '#94a3b8',
};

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
    gap: 10,
  },
  cardTitle: {
    fontFamily: "'Source Sans 3', system-ui, sans-serif",
    fontSize: 16,
    fontWeight: 700,
    color: '#0f172a',
    letterSpacing: '-0.02em',
  },
  monthSelect: {
    fontSize: 13,
    fontWeight: 600,
    color: '#1e293b',
    border: '1px solid #cbd5e1',
    borderRadius: 8,
    padding: '6px 10px',
    background: '#f8fafc',
    cursor: 'pointer',
    minWidth: 140,
  },
  menuDots: { color: '#94a3b8', fontSize: 18, lineHeight: 1, cursor: 'default', userSelect: 'none' },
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
    backgroundImage:
      'linear-gradient(to top, rgba(148,163,184,0.25) 1px, transparent 1px)',
    backgroundSize: '100% 20%',
    backgroundPosition: 'bottom',
  },
  barCol: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', minWidth: 0 },
  barFill: {
    width: '100%',
    maxWidth: 36,
    borderRadius: 6,
    background: '#B8D9EF',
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
    width: 22,
    textAlign: 'right',
    marginBottom: 22,
  },
  barRow: { display: 'flex', flex: 1, gap: 4 },
  donutWrap: { display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1, justifyContent: 'center' },
  donutOuter: { position: 'relative', display: 'inline-block' },
  tooltip: {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: 5,
    background: '#0f172a',
    color: '#fff',
    fontSize: 12,
    fontWeight: 600,
    padding: '8px 10px',
    borderRadius: 8,
    boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
    whiteSpace: 'nowrap',
    transform: 'translate(-50%, -100%)',
    marginTop: -8,
  },
  legend: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px 16px',
    marginTop: 16,
    width: '100%',
  },
  legItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#1e293b', cursor: 'pointer' },
  legDot: { width: 10, height: 10, borderRadius: 999, flexShrink: 0 },
  sliceHint: { fontSize: 12, color: '#64748b', marginTop: 8, textAlign: 'center', maxWidth: 280 },
};

function formatInr(amount) {
  const v = Number(amount);
  if (!Number.isFinite(v)) return '—';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: v % 1 === 0 ? 0 : 2,
    }).format(v);
  } catch {
    return `₹${Math.round(v).toLocaleString('en-IN')}`;
  }
}

function formatCount(count) {
  const v = Number(count);
  if (!Number.isFinite(v)) return '—';
  return String(v);
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function donutArcPath(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const startOuter = polarToCartesian(cx, cy, rOuter, endAngle);
  const endOuter = polarToCartesian(cx, cy, rOuter, startAngle);
  const startInner = polarToCartesian(cx, cy, rInner, startAngle);
  const endInner = polarToCartesian(cx, cy, rInner, endAngle);
  const large = endAngle - startAngle <= 180 ? 0 : 1;
  return [
    'M', startOuter.x, startOuter.y,
    'A', rOuter, rOuter, 0, large, 0, endOuter.x, endOuter.y,
    'L', startInner.x, startInner.y,
    'A', rInner, rInner, 0, large, 1, endInner.x, endInner.y,
    'Z',
  ].join(' ');
}

/**
 * @param {object} props
 * @param {{ key: string, label: string, value: number, color: string }[]} props.segments
 * @param {{ line1: string, line2?: string }} props.centerLines
 * @param {(key: string | null) => void} props.onSliceClick
 * @param {string | null} props.selectedKey
 */
function DonutChart({ segments, centerLines, onSliceClick, selectedKey }) {
  const wrapRef = useRef(null);
  const [hoverTip, setHoverTip] = useState(null);
  const cx = 100;
  const cy = 100;
  const rOuter = 88;
  const rInner = 52;

  const total = segments.reduce((s, x) => s + x.value, 0);

  // ── FIX: when all categories are 0, show a grey placeholder ring ──────────
  const hasData = total > 0;
  const effectiveSegments = hasData
    ? segments
    : [{ key: '__no_data__', label: 'No data yet', value: 1, color: '#e2e8f0' }];
  const effectiveTotal = hasData ? total : 1;
  // ─────────────────────────────────────────────────────────────────────────

  let angle = 0;

  const handleMove = useCallback((e, seg) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    setHoverTip({
      label: seg.label,
      amount: formatCount(seg.value),
      x: e.clientX - r.left,
      y: e.clientY - r.top,
    });
  }, []);

  const handleLeave = useCallback(() => {
    setHoverTip(null);
  }, []);

  return (
    <div ref={wrapRef} style={S.donutOuter} onMouseLeave={handleLeave}>
      <svg width={200} height={200} viewBox="0 0 200 200" aria-label="Member categories distribution chart">
        {effectiveSegments.map((seg, i) => {
          const slice = (seg.value / effectiveTotal) * 360;
          const start = angle;
          const end = angle + slice;
          angle = end;

          // For a full 360° ring (only happens with the placeholder), use a
          // circle instead of an arc path to avoid the degenerate-arc issue.
          const isFullCircle = Math.abs(slice - 360) < 0.01;
          const isNoData = seg.key === '__no_data__';
          const selected = selectedKey != null && seg.key === selectedKey;
          const titleText = isNoData ? 'No data yet' : `${seg.label}: ${formatCount(seg.value)}`;

          if (isFullCircle) {
            return (
              <g key={seg.key || i}>
                <circle cx={cx} cy={cy} r={rOuter} fill={seg.color} stroke="#fff" strokeWidth={1} />
                <circle cx={cx} cy={cy} r={rInner} fill="#fff" />
              </g>
            );
          }

          if (slice < 0.1) return null;

          const d = donutArcPath(cx, cy, rOuter, rInner, start, end);
          return (
            <path
              key={seg.key || i}
              d={d}
              fill={seg.color}
              stroke="#fff"
              strokeWidth={selected ? 3 : 1}
              opacity={selectedKey && !selected && !isNoData ? 0.45 : 1}
              style={{ cursor: isNoData ? 'default' : 'pointer' }}
              title={titleText}
              onMouseMove={(e) => !isNoData && handleMove(e, seg)}
              onMouseEnter={(e) => !isNoData && handleMove(e, seg)}
              onClick={() => {
                if (isNoData) return;
                onSliceClick(selected ? null : seg.key);
              }}
            />
          );
        })}

        {/* Center text */}
        <text
          x={cx}
          y={cy - (centerLines.line2 ? 6 : 0)}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="#0f172a"
          fontSize="13"
          fontWeight="700"
        >
          {centerLines.line1}
        </text>
        {centerLines.line2 ? (
          <text
            x={cx}
            y={cy + 12}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#475569"
            fontSize="11"
            fontWeight="600"
          >
            {centerLines.line2}
          </text>
        ) : null}
      </svg>

      {hoverTip ? (
        <div style={{ ...S.tooltip, left: hoverTip.x, top: hoverTip.y }}>
          <div>{hoverTip.label}</div>
          <div style={{ opacity: 0.9, fontWeight: 500 }}>{hoverTip.amount}</div>
        </div>
      ) : null}
    </div>
  );
}

export default function SuperAdminExecutiveCharts({ members = [], loading }) {
  const year = new Date().getFullYear();

  const [selectedCategoryKey, setSelectedCategoryKey] = useState(null);

  const monthlyMemberAdds = useMemo(() => {
    const counts = Array(12).fill(0);
    for (const m of members) {
      const raw = m.createdAt;
      if (!raw) continue;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) continue;
      if (d.getFullYear() !== year) continue;
      counts[d.getMonth()] += 1;
    }
    return counts;
  }, [members, year]);

  const maxMonthly = useMemo(() => Math.max(1, ...monthlyMemberAdds), [monthlyMemberAdds]);

  const memberCategories = useMemo(() => {
    const categories = {
      males: 0,
      females: 0,
      maleChildren: 0,
      femaleChildren: 0,
      other: 0,
    };

    for (const m of members) {
      const gender = (m.gender || '').toString().toLowerCase().trim();
      const status = (m.status || '').toString().toLowerCase().trim();

      if (status === 'children' || status === 'child') {
        if (gender === 'male') {
          categories.maleChildren++;
        } else if (gender === 'female') {
          categories.femaleChildren++;
        } else {
          categories.other++;
        }
      } else {
        if (gender === 'male') {
          categories.males++;
        } else if (gender === 'female') {
          categories.females++;
        } else {
          categories.other++;
        }
      }
    }

    const palette = [COLORS.c1, COLORS.c2, COLORS.c3, COLORS.c4, COLORS.other];
    return [
      { key: 'males',         label: 'Male',           value: categories.males,         color: palette[0] },
      { key: 'females',       label: 'Female',         value: categories.females,       color: palette[1] },
      { key: 'maleChildren',  label: 'Male Children',  value: categories.maleChildren,  color: palette[2] },
      { key: 'femaleChildren',label: 'Female Children',value: categories.femaleChildren, color: palette[3] },
    ];
  }, [members]);

  const donutLegend = useMemo(() => {
    return memberCategories.map((s) => ({ ...s, count: s.value }));
  }, [memberCategories]);

  const categoryTotal = useMemo(
    () => memberCategories.reduce((s, x) => s + x.value, 0),
    [memberCategories]
  );

  const categoryTotalLabel = useMemo(() => {
    const t = categoryTotal;
    if (t <= 0) return '0';           // ← was '—', now shows 0 so centre text is visible
    if (t >= 100000) return `${(t / 100000).toFixed(1)}L`;
    if (t >= 1000) return `${(t / 1000).toFixed(1)}k`;
    return String(Math.round(t));
  }, [memberCategories, categoryTotal]);

  const selectedRow = useMemo(
    () => donutLegend.find((r) => r.key === selectedCategoryKey),
    [donutLegend, selectedCategoryKey]
  );

  const centerLines = useMemo(() => {
    if (selectedRow) {
      return { line1: formatCount(selectedRow.count), line2: selectedRow.label };
    }
    return { line1: categoryTotalLabel, line2: 'Total' };
  }, [selectedRow, categoryTotalLabel]);

  if (loading) {
    return (
      <div style={{ ...S.row, gridTemplateColumns: '1fr' }}>
        <div style={{ ...S.card, minHeight: 120, justifyContent: 'center', alignItems: 'center', color: '#64748b' }}>
          Loading charts…
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        @media (max-width: 900px) {
          .sa-exec-charts-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
      <div className="sa-exec-charts-grid" style={S.row}>

        {/* ── Monthly Submissions bar chart ──────────────────────────────── */}
        <div style={S.card}>
          <div style={S.cardHead}>
            <span style={S.cardTitle}>Monthly Submissions</span>
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '-8px 0 12px' }}>
            New member registrations by month ({year}) — distinct from summary totals above.
          </p>
          <div style={S.barArea}>
            <div style={S.barRow}>
              <div style={S.yAxis}>
                {[100, 80, 60, 40, 20, 0].map((t) => (
                  <span key={t}>{Math.round((t / 100) * maxMonthly)}</span>
                ))}
              </div>
              <div style={{ ...S.barGrid, flex: 1, height: 310 }}>
                {MONTH_SHORT.map((label, i) => {
                  const h = Math.max(2, (monthlyMemberAdds[i] / maxMonthly) * 100);
                  return (
                    <div key={label} style={{ ...S.barCol, height: '100%' }}>
                      <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                        <div
                          style={{ ...S.barFill, height: `${h}%`, maxHeight: '100%' }}
                          title={`${monthlyMemberAdds[i]} in ${label}`}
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

        {/* ── Member Categories donut chart ──────────────────────────────── */}
        <div style={S.card}>
          <div style={S.cardHead}>
            <span style={S.cardTitle}>Member Categories</span>
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '-8px 0 12px' }}>
            Distribution of members by gender and age group. Hover a slice for the count; click a slice or legend row for its share of the chart total.
          </p>
          <div style={S.donutWrap}>
            <DonutChart
              segments={memberCategories}
              centerLines={centerLines}
              selectedKey={selectedCategoryKey}
              onSliceClick={(key) => setSelectedCategoryKey(key)}
            />
            <div style={S.legend}>
              {donutLegend.map((row, idx) => {
                const selected = selectedCategoryKey === row.key;
                return (
                  <div
                    key={`${row.key}-${idx}`}
                    role="button"
                    tabIndex={0}
                    style={{
                      ...S.legItem,
                      fontWeight: selected ? 700 : 400,
                      opacity: selectedCategoryKey && !selected ? 0.55 : 1,
                    }}
                    onClick={() => setSelectedCategoryKey(selected ? null : row.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedCategoryKey(selected ? null : row.key);
                      }
                    }}
                  >
                    <span style={{ ...S.legDot, background: row.color }} />
                    <span>{row.label} ({row.count})</span>
                  </div>
                );
              })}
            </div>

            {/* ── FIX: show "no data" hint instead of blank when empty ── */}
            {categoryTotal === 0 ? (
              <p style={{ ...S.sliceHint, color: '#94a3b8' }}>
                No member data yet. The chart will fill in as members are added.
              </p>
            ) : selectedRow ? (
              <p style={S.sliceHint}>
                {selectedRow.label}: <strong>{selectedRow.count}</strong> of total {categoryTotal}.
              </p>
            ) : (
              <p style={S.sliceHint}>Click a colour slice or legend row to pin its count in the centre.</p>
            )}
          </div>
        </div>

      </div>
    </>
  );
}