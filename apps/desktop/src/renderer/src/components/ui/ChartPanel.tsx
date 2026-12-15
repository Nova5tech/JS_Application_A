import React from 'react';

export interface TrendDataPoint {
  label: string; // e.g. "Mon", "Tue" or "01 May"
  sales: number;
  collections: number;
}

export interface BarDataPoint {
  grade: string; // e.g. "20mm", "10mm", "M-Sand"
  productionMt: number;
  dispatchMt: number;
}

export interface AgeingSegment {
  label: string;
  amount: number;
  color: string;
}

export interface TargetBarPoint {
  label: string;
  value: number;
  unit?: string;
}

// 1. Multi-line Sales & Collections Trend Chart
export const SalesCollectionsTrendChart: React.FC<{ data: TrendDataPoint[]; height?: number }> = ({
  data,
  height = 200
}) => {
  if (!data || data.length === 0) return null;

  const width = 500;
  const padding = 35;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const maxVal = Math.max(...data.map((d) => Math.max(d.sales, d.collections, 1000)));

  const pointsSales = data.map((d, i) => {
    const x = padding + (i / (data.length - 1)) * chartWidth;
    const y = padding + chartHeight - (d.sales / maxVal) * chartHeight;
    return `${x},${y}`;
  });

  const pointsCollections = data.map((d, i) => {
    const x = padding + (i / (data.length - 1)) * chartWidth;
    const y = padding + chartHeight - (d.collections / maxVal) * chartHeight;
    return `${x},${y}`;
  });

  return (
    <div className="w-full">
      <div className="flex items-center justify-end gap-4 text-xs font-semibold mb-2">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-gold inline-block"></span>
          <span className="text-charcoal-900">Sales Invoiced (₹)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-charcoal-700 inline-block"></span>
          <span className="text-gray-600">Collections Received (₹)</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {/* Horizontal Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding + chartHeight * (1 - ratio);
          const val = Math.round(maxVal * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padding}
                y1={y}
                x2={width - padding}
                y2={y}
                stroke="#EAEAEA"
                strokeDasharray={ratio > 0 && ratio < 1 ? '4 4' : undefined}
                strokeWidth="1"
              />
              <text
                x={padding - 6}
                y={y + 3}
                textAnchor="end"
                className="text-[9px] fill-gray-400 font-mono font-tabular"
              >
                ₹{(val / 1000).toFixed(0)}k
              </text>
            </g>
          );
        })}

        {/* Sales Path (Gold) */}
        <polyline
          fill="none"
          stroke="#F5B400"
          strokeWidth="2.5"
          points={pointsSales.join(' ')}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Collections Path (Charcoal) */}
        <polyline
          fill="none"
          stroke="#303030"
          strokeWidth="2"
          strokeDasharray="5 3"
          points={pointsCollections.join(' ')}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points & X-axis labels */}
        {data.map((d, i) => {
          const x = padding + (i / (data.length - 1)) * chartWidth;
          const ySales = padding + chartHeight - (d.sales / maxVal) * chartHeight;
          const yColl = padding + chartHeight - (d.collections / maxVal) * chartHeight;

          return (
            <g key={i}>
              <circle cx={x} cy={ySales} r="3.5" fill="#F5B400" stroke="#FFFFFF" strokeWidth="1.5" />
              <circle cx={x} cy={yColl} r="3" fill="#303030" stroke="#FFFFFF" strokeWidth="1" />
              <text
                x={x}
                y={height - 8}
                textAnchor="middle"
                className="text-[10px] fill-gray-500 font-medium font-mono"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

// 2. Dual-bar Crushing vs Dispatch Chart
export const CrushingVsDispatchBarChart: React.FC<{ data: BarDataPoint[] }> = ({ data }) => {
  if (!data || data.length === 0) return null;

  const maxVal = Math.max(...data.map((d) => Math.max(d.productionMt, d.dispatchMt, 50)));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end gap-4 text-xs font-semibold">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gold inline-block"></span>
          <span className="text-charcoal-900">Produced Output (MT)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-charcoal-700 inline-block"></span>
          <span className="text-gray-600">Dispatched (MT)</span>
        </div>
      </div>

      <div className="space-y-2.5">
        {data.map((item, idx) => {
          const prodWidth = Math.min(100, Math.round((item.productionMt / maxVal) * 100));
          const dispWidth = Math.min(100, Math.round((item.dispatchMt / maxVal) * 100));

          return (
            <div key={idx} className="space-y-1 text-xs">
              <div className="flex justify-between font-semibold text-charcoal-900">
                <span>{item.grade}</span>
                <span className="font-mono text-gray-500 font-tabular">
                  {item.productionMt} MT prod / {item.dispatchMt} MT disp
                </span>
              </div>
              <div className="flex gap-1 h-3.5 bg-gray-100 rounded overflow-hidden p-0.5">
                <div
                  style={{ width: `${prodWidth}%` }}
                  className="bg-gold rounded-sm transition-all duration-300"
                  title={`Production: ${item.productionMt} MT`}
                ></div>
                <div
                  style={{ width: `${dispWidth}%` }}
                  className="bg-charcoal-700 rounded-sm transition-all duration-300"
                  title={`Dispatch: ${item.dispatchMt} MT`}
                ></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 3. Receivables Ageing Distribution Multi-Segment Bar
export const AgeingDistributionBar: React.FC<{ segments: AgeingSegment[] }> = ({ segments }) => {
  const total = segments.reduce((sum, s) => sum + s.amount, 0);

  return (
    <div className="space-y-2">
      <div className="h-4 w-full rounded-md overflow-hidden flex bg-gray-100 shadow-inner">
        {segments.map((seg, idx) => {
          const pct = total > 0 ? (seg.amount / total) * 100 : 0;
          if (pct === 0) return null;
          return (
            <div
              key={idx}
              style={{ width: `${pct}%`, backgroundColor: seg.color }}
              className="h-full transition-all duration-300 first:rounded-l-md last:rounded-r-md"
              title={`${seg.label}: ₹ ${seg.amount.toLocaleString('en-IN')} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {segments.map((seg, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <div className="truncate">
              <span className="text-[11px] text-gray-500 block truncate">{seg.label}</span>
              <span className="font-mono font-bold text-charcoal-900 font-tabular text-xs">
                ₹ {seg.amount.toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// 4. Reference-style Production / Sales Vertical Bar Chart with Target Line
export const ProductionTargetBarChart: React.FC<{
  data: TargetBarPoint[];
  target?: number;
  unitLabel?: string;
  height?: number;
}> = ({ data, target, unitLabel = 'MT', height = 190 }) => {
  if (!data || data.length === 0) return null;

  const width = 460;
  const padTop = 24;
  const padBottom = 26;
  const padX = 16;
  const chartHeight = height - padTop - padBottom;
  const maxVal = Math.max(target || 0, ...data.map((d) => d.value), 1) * 1.15;

  const slotWidth = (width - padX * 2) / data.length;
  const barWidth = Math.min(44, slotWidth * 0.72);
  const targetY =
    target !== undefined ? padTop + chartHeight - (target / maxVal) * chartHeight : null;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {/* Baseline */}
        <line
          x1={padX}
          y1={padTop + chartHeight}
          x2={width - padX}
          y2={padTop + chartHeight}
          stroke="#E2E6EB"
          strokeWidth="1"
        />

        {/* Bars */}
        {data.map((d, idx) => {
          const barH = Math.max(4, (d.value / maxVal) * chartHeight);
          const x = padX + idx * slotWidth + (slotWidth - barWidth) / 2;
          const y = padTop + chartHeight - barH;
          const meetsTarget = target !== undefined ? d.value >= target : idx === data.length - 1;

          return (
            <g key={d.label} className="group">
              <title>{`${d.label}: ${d.value.toLocaleString('en-IN')} ${d.unit || unitLabel}`}</title>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barH}
                rx="3"
                fill={meetsTarget ? '#1765BD' : '#CBD5E1'}
                className="transition-opacity duration-150 group-hover:opacity-85"
              />
              <text
                x={x + barWidth / 2}
                y={y - 6}
                textAnchor="middle"
                className="text-[10px] fill-[#687385] font-medium font-tabular"
              >
                {d.value.toLocaleString('en-IN')}
              </text>
              <text
                x={x + barWidth / 2}
                y={padTop + chartHeight + 16}
                textAnchor="middle"
                className="text-[10px] fill-[#8A94A4] font-medium"
              >
                {d.label}
              </text>
            </g>
          );
        })}

        {/* Dashed Target Reference Line */}
        {targetY !== null && (
          <line
            x1={padX}
            y1={targetY}
            x2={width - padX}
            y2={targetY}
            stroke="#475569"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
        )}
      </svg>
    </div>
  );
};
