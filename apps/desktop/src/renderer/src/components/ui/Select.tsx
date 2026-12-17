import React from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
  children?: React.ReactNode;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  error,
  options,
  placeholder,
  className = '',
  id,
  required,
  children,
  ...props
}, ref) => {
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-[14.5px] font-semibold text-[#101828]">
          {label} {required && <span className="text-qbdanger">*</span>}
        </label>
      )}

      <div
        className={`relative rounded-[8px] border bg-white shadow-sm ${
          error
            ? 'border-red-500 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/20'
            : 'border-erp-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'
        }`}
      >
        <select
          id={selectId}
          ref={ref}
          className={`w-full h-[42px] px-3 py-2 text-[15px] text-[#101828] bg-transparent focus:outline-none disabled:bg-gray-50 disabled:text-gray-400 cursor-pointer ${className}`}
          required={required}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options && options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          {children}
        </select>
      </div>

      {error && <p className="text-[11px] text-qbdanger font-medium">{error}</p>}
    </div>
  );
});

Select.displayName = 'Select';
