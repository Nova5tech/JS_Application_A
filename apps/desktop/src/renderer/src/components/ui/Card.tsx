import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  headerVariant?: 'default' | 'section';
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  actions,
  headerVariant = 'default',
  children,
  className = '',
  ...props
}) => {
  const isSection = headerVariant === 'section';

  return (
    <div
      className={`bg-white rounded-xl border border-erp-border shadow-sm overflow-hidden ${
        isSection ? '' : 'p-4 sm:p-5 space-y-4'
      } ${className}`}
      {...props}
    >
      {(title || actions) && (
        <div
          className={
            isSection
              ? 'px-4 py-3 bg-[#F8FAFC] border-b border-erp-border flex items-center justify-between gap-2'
              : 'flex items-center justify-between border-b border-erp-border pb-3'
          }
        >
          <div className="flex items-center gap-2 min-w-0">
            {isSection && <span className="w-2.5 h-2.5 rounded-sm bg-primary shrink-0" />}
            <div className="min-w-0">
              {title && (
                <h3
                  className={
                    isSection
                      ? 'text-xs font-bold uppercase tracking-wider text-erp-text truncate'
                      : 'text-[15px] font-semibold text-erp-text truncate'
                  }
                >
                  {title}
                </h3>
              )}
              {!isSection && subtitle && (
                <p className="text-xs text-erp-secondary mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          {isSection && subtitle && !actions && (
            <span className="text-xs text-erp-secondary shrink-0">{subtitle}</span>
          )}
        </div>
      )}
      <div className={isSection ? 'p-4' : ''}>{children}</div>
    </div>
  );
};
