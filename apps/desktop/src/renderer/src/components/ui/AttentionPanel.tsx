import React from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';

export interface AttentionAlertItem {
  id: string;
  title: string;
  subtitle: string;
  amountOrValue?: string;
  dueLabel: string;
  severity: 'late' | 'today' | 'upcoming';
  onClick?: () => void;
}

export interface AttentionPanelProps {
  title?: string;
  lateCount: number;
  todayCount: number;
  upcomingCount: number;
  items: AttentionAlertItem[];
  totalCount?: number;
  onViewAll?: () => void;
  className?: string;
}

export const AttentionPanel: React.FC<AttentionPanelProps> = ({
  title = 'Needs attention',
  lateCount,
  todayCount,
  upcomingCount,
  items,
  totalCount,
  onViewAll,
  className = ''
}) => {
  const total = totalCount ?? items.length;

  const dotColor: Record<AttentionAlertItem['severity'], string> = {
    late: 'bg-[#DC2626]',
    today: 'bg-[#F59E0B]',
    upcoming: 'bg-[#3B82F6]'
  };

  return (
    <section
      className={`bg-white rounded-xl border border-erp-border border-l-[3px] border-l-[#DC2626] shadow-sm overflow-hidden ${className}`}
    >
      {/* Header Row */}
      <div className="px-4 py-3 border-b border-erp-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3.5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-erp-text shrink-0" />
            <h2 className="text-[14px] font-semibold text-erp-text">{title}</h2>
          </div>

          <div className="flex items-center gap-3 text-xs text-erp-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
              <span className="font-medium text-erp-text font-tabular">{lateCount}</span> overdue
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              <span className="font-medium text-erp-text font-tabular">{todayCount}</span> today
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
              <span className="font-medium text-erp-text font-tabular">{upcomingCount}</span> coming up
            </span>
          </div>
        </div>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-erp-border bg-white hover:bg-erp-bg text-xs font-medium text-primary transition"
          >
            <span>See all {total}</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Alert Rows */}
      <div className="divide-y divide-erp-border">
        {items.length === 0 ? (
          <div className="px-4 py-4 text-xs text-erp-secondary">
            All statutory, credit, and operational items are up to date.
          </div>
        ) : (
          items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              disabled={!item.onClick}
              className={`w-full px-4 py-3 flex items-center justify-between gap-4 text-left transition ${
                item.onClick ? 'hover:bg-[#F8FAFC] cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor[item.severity]}`} />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-erp-text truncate">{item.title}</p>
                  <p className="text-xs text-erp-secondary truncate mt-0.5">{item.subtitle}</p>
                </div>
              </div>

              <div className="text-right shrink-0">
                {item.amountOrValue && (
                  <p className="text-[13px] font-bold text-erp-text font-tabular">
                    {item.amountOrValue}
                  </p>
                )}
                <p className="text-[11px] text-erp-secondary mt-0.5">{item.dueLabel}</p>
              </div>
            </button>
          ))
        )}
      </div>
    </section>
  );
};
