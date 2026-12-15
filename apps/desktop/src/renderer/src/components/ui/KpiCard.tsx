import React from 'react';

export interface KpiCardProps {
  title?: string;
  label?: string;
  value: string | number;
  subtitle?: string;
  subtext?: string;
  icon?: React.ReactNode;
  variant?: 'gold' | 'default' | 'success' | 'warning' | 'danger' | 'info' | 'blue' | 'amber' | 'purple';
  indicatorColor?: 'gold' | 'emerald' | 'charcoal' | 'amber' | 'blue' | 'purple' | string;
  trend?: string | { value: string | number; isPositive?: boolean };
  isPositiveTrend?: boolean;
  onClick?: () => void;
  className?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  label,
  value,
  subtitle,
  subtext,
  icon,
  variant = 'blue',
  indicatorColor,
  trend,
  isPositiveTrend = true,
  onClick,
  className = ''
}) => {
  const displayTitle = title || label || '';
  const displaySubtitle = subtitle || subtext || '';

  let effectiveVariant = variant;
  if (indicatorColor) {
    if (indicatorColor === 'emerald') effectiveVariant = 'success';
    else if (indicatorColor === 'charcoal') effectiveVariant = 'default';
    else if (indicatorColor === 'amber') effectiveVariant = 'warning';
    else if (indicatorColor === 'gold') effectiveVariant = 'warning';
    else if (indicatorColor === 'blue') effectiveVariant = 'blue';
    else if (indicatorColor === 'purple') effectiveVariant = 'purple';
  }

  let trendDisplay: string | number | null = null;
  let effectivePositive = isPositiveTrend;

  if (trend) {
    if (typeof trend === 'object' && trend !== null) {
      trendDisplay = trend.value;
      if (typeof trend.isPositive === 'boolean') {
        effectivePositive = trend.isPositive;
      }
    } else {
      trendDisplay = trend;
    }
  }

  const iconBgStyles: Record<string, string> = {
    blue: 'bg-[#EAF3FF] text-[#1765BD]',
    info: 'bg-[#EAF3FF] text-[#1765BD]',
    purple: 'bg-[#F3EEFF] text-[#6D28D9]',
    success: 'bg-[#ECFDF5] text-[#16B981]',
    warning: 'bg-[#FEF3C7] text-[#D97706]',
    gold: 'bg-[#FEF3C7] text-[#D97706]',
    amber: 'bg-[#FEF3C7] text-[#D97706]',
    danger: 'bg-[#FEE2E2] text-[#DC2626]',
    default: 'bg-[#F1F5F9] text-[#475569]'
  };

  const iconBgClass = iconBgStyles[effectiveVariant] || iconBgStyles.blue;

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left p-4 rounded-xl border border-erp-border bg-white shadow-sm flex items-start gap-3.5 transition ${
        onClick ? 'hover:border-primary/40 hover:shadow cursor-pointer' : ''
      } ${className}`}
    >
      {icon && (
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconBgClass}`}>
          {icon}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-erp-secondary truncate">
            {displayTitle}
          </span>
          {trendDisplay !== null && trendDisplay !== undefined && (
            <span
              className={`text-[11px] font-semibold font-tabular shrink-0 ${
                effectivePositive ? 'text-[#16B981]' : 'text-[#DC2626]'
              }`}
            >
              {trendDisplay}
            </span>
          )}
        </div>

        <div className="text-[22px] font-bold font-tabular text-erp-text tracking-tight leading-snug mt-0.5">
          {value}
        </div>

        {displaySubtitle && (
          <p className="text-xs text-erp-muted truncate mt-0.5">{displaySubtitle}</p>
        )}
      </div>
    </Wrapper>
  );
};

export default KpiCard;
