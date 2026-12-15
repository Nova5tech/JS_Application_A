import React from 'react';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { Button } from './Button';

export interface Column<T> {
  header: string;
  accessor?: keyof T | ((item: T) => React.ReactNode);
  render?: (item: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
  width?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (item: T) => string;
  isLoading?: boolean;
  emptyMessage?: string;
  emptyAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
  // Optional Pagination
  pagination?: {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    totalRecords?: number;
    pageSize?: number;
  };
}

export function formatIndianCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return '₹ 0.00';
  const num = Number(amount);
  if (isNaN(num)) return '₹ ' + String(amount);
  return '₹ ' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatTonnage(mt: number | string | null | undefined): string {
  if (mt === null || mt === undefined || mt === '') return '0.00 MT';
  const num = Number(mt);
  if (isNaN(num)) return String(mt) + ' MT';
  return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MT';
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  isLoading = false,
  emptyMessage = 'No records found matching current criteria.',
  emptyAction,
  className = '',
  pagination
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div className="py-16 text-center text-xs text-qbgray-muted flex flex-col items-center justify-center gap-2.5 bg-white rounded-lg border border-qbgray-border shadow-sm">
        <svg className="animate-spin h-6 w-6 text-gold" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
        <span className="font-medium text-charcoal-700">Loading verified records...</span>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="py-16 px-4 text-center text-xs text-qbgray-muted border border-dashed border-gray-300 rounded-lg bg-gray-50/70 flex flex-col items-center justify-center gap-3">
        <div className="p-3 bg-white rounded-full border border-gray-200 shadow-sm text-gray-400">
          <Inbox className="w-6 h-6 stroke-[1.5]" />
        </div>
        <div>
          <p className="font-semibold text-charcoal-800 text-sm mb-0.5">{emptyMessage}</p>
          <p className="text-[11px] text-gray-500">Adjust active search or category filters to locate records.</p>
        </div>
        {emptyAction && (
          <Button variant="primary" size="sm" onClick={emptyAction.onClick} className="mt-1">
            {emptyAction.label}
          </Button>
        )}
      </div>
    );
  }

  const alignStyles = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right'
  };

  return (
    <div className={`flex flex-col rounded-lg border border-qbgray-border bg-white shadow-sm ${className}`}>
      {/* Scrollable Container with Isolated Horizontal Affordance */}
      <div className="overflow-x-auto min-w-0">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-[#FAFAFA] border-b border-qbgray-border text-charcoal-800 font-bold uppercase tracking-wider text-[10px] select-none">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={col.width ? { width: col.width } : undefined}
                  className={`py-2.5 px-3.5 ${alignStyles[col.align || 'left']} ${col.className || ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-qbgray-border">
            {data.map((item) => (
              <tr
                key={keyExtractor(item)}
                className="hover:bg-amber-50/30 transition-colors duration-100"
              >
                {columns.map((col, cIdx) => {
                  let cellContent: React.ReactNode = null;
                  if (col.render) {
                    cellContent = col.render(item);
                  } else if (typeof col.accessor === 'function') {
                    cellContent = col.accessor(item);
                  } else if (col.accessor) {
                    cellContent = String(item[col.accessor] ?? '');
                  }

                  const isRight = col.align === 'right';

                  return (
                    <td
                      key={cIdx}
                      style={col.width ? { width: col.width } : undefined}
                      className={`py-2.5 px-3.5 text-gray-800 ${alignStyles[col.align || 'left']} ${
                        isRight ? 'font-tabular' : ''
                      } ${col.className || ''}`}
                    >
                      {cellContent}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <div className="px-4 py-2.5 border-t border-qbgray-border bg-gray-50/60 flex items-center justify-between text-xs text-qbgray-muted select-none">
          <div>
            {pagination.totalRecords !== undefined ? (
              <span>
                Total <strong className="text-charcoal-900">{pagination.totalRecords}</strong> records
              </span>
            ) : (
              <span>
                Page <strong className="text-charcoal-900">{pagination.currentPage}</strong> of{' '}
                <strong className="text-charcoal-900">{pagination.totalPages}</strong>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.currentPage <= 1}
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              className="p-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4 text-charcoal-800" />
            </button>
            <span className="px-2 font-medium font-tabular text-charcoal-800">
              {pagination.currentPage} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.currentPage >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              className="p-1 rounded border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4 text-charcoal-800" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
