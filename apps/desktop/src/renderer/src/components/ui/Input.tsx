import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  prefixText?: string;
  suffixText?: string;
  tabular?: boolean;
  children?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  prefixText,
  suffixText,
  tabular = false,
  className = '',
  id,
  required,
  children,
  ...props
}, ref) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-[14.5px] font-semibold text-[#101828]">
          {label} {required && <span className="text-qbdanger">*</span>}
        </label>
      )}

      <div
        className={`relative flex items-center rounded-[8px] border bg-white shadow-sm overflow-hidden ${
          error
            ? 'border-red-500 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20'
            : 'border-erp-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
        }`}
      >
        {prefixText && (
          <span className="px-2.5 py-1.5 bg-gray-50 border-r border-qbgray-border text-xs text-qbgray-muted font-medium select-none">
            {prefixText}
          </span>
        )}

        {children && (
          <div className="pl-2.5 flex items-center pointer-events-none text-gray-400 shrink-0">
            {children}
          </div>
        )}

        <input
          id={inputId}
          ref={ref}
          className={`w-full h-[42px] px-3 py-2 text-[15px] text-[#101828] placeholder-[#667085] bg-transparent focus:outline-none disabled:bg-gray-50 disabled:text-gray-400 ${
            tabular ? 'font-tabular' : ''
          } ${className}`}
          required={required}
          {...props}
        />

        {suffixText && (
          <span className="px-2.5 py-1.5 bg-gray-50 border-l border-qbgray-border text-xs text-qbgray-muted font-medium select-none">
            {suffixText}
          </span>
        )}
      </div>

      {error ? (
        <p className="text-[11px] text-qbdanger font-medium">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-qbgray-muted">{helperText}</p>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';
