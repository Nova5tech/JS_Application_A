import React from 'react';
import { Search, RefreshCw, X } from 'lucide-react';
import { Button } from './Button';

export interface EnterpriseToolbarProps {
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  filters?: React.ReactNode;
  summaryText?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  primaryAction?: {
    label: string;
    icon?: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
    variant?: 'primary' | 'secondary' | 'outline' | 'gold' | 'danger';
  };
  secondaryActions?: React.ReactNode;
  className?: string;
}

export const EnterpriseToolbar: React.FC<EnterpriseToolbarProps> = ({
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  filters,
  summaryText,
  onRefresh,
  isRefreshing = false,
  primaryAction,
  secondaryActions,
  className = ''
}) => {
  return (
    <div
      className={`p-3 bg-white rounded-lg border border-qbgray-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 select-none ${className}`}
    >
      {/* Left Zone: Search and Operational Filters */}
      <div className="flex-1 flex items-center gap-2 flex-wrap min-w-0">
        {onSearchChange !== undefined && (
          <div className="relative flex items-center min-w-[200px] max-w-sm flex-1">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={searchValue || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs text-charcoal-900 placeholder-gray-400 bg-gray-50 border border-qbgray-border rounded-md focus:bg-white focus:outline-none focus:border-gold focus:ring-1 focus:ring-gold transition duration-150"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 text-gray-400 hover:text-gray-600 p-0.5"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {filters && <div className="flex items-center gap-2 flex-wrap">{filters}</div>}
      </div>

      {/* Right Zone: Summary Metrics, Unified Refresh & Primary Action */}
      <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
        {summaryText && (
          <span className="text-[11px] font-medium text-qbgray-muted px-2 py-1 bg-gray-50 rounded border border-gray-200">
            {summaryText}
          </span>
        )}

        {secondaryActions}

        {onRefresh && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            loading={isRefreshing}
            className="text-xs"
            title="Refresh current data"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        )}

        {primaryAction && (
          <Button
            type="button"
            variant={primaryAction.variant || 'primary'}
            size="sm"
            onClick={primaryAction.onClick}
            disabled={primaryAction.disabled}
            icon={primaryAction.icon}
            className="text-xs font-bold"
          >
            {primaryAction.label}
          </Button>
        )}
      </div>
    </div>
  );
};
export default EnterpriseToolbar;
