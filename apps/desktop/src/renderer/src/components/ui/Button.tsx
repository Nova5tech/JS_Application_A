import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost' | 'success' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loading = false,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const isSpinning = isLoading || loading;
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-md transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 select-none disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeStyles = {
    sm: 'px-2.5 py-1 text-xs gap-1.5',
    md: 'px-3.5 py-1.5 text-xs gap-2',
    lg: 'px-4 py-2 text-sm gap-2.5'
  };

  const variantStyles = {
    primary: 'bg-gold hover:bg-gold-hover text-charcoal-950 font-semibold shadow-sm focus:ring-gold active:bg-yellow-600',
    gold: 'bg-gold hover:bg-gold-hover text-charcoal-950 font-semibold shadow-sm focus:ring-gold active:bg-yellow-600',
    secondary: 'bg-charcoal-850 hover:bg-charcoal-700 text-white shadow-sm focus:ring-charcoal-600',
    outline: 'border border-qbgray-border bg-white hover:bg-gray-50 text-charcoal-900 hover:border-gray-400 focus:ring-gold',
    danger: 'bg-qbdanger hover:bg-red-700 text-white shadow-sm focus:ring-red-500',
    ghost: 'text-qbgray-muted hover:bg-gray-100 hover:text-charcoal-900 focus:ring-gray-300',
    success: 'bg-qbsuccess hover:bg-emerald-700 text-white shadow-sm focus:ring-emerald-500'
  };

  return (
    <button
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isSpinning}
      {...props}
    >
      {isSpinning ? (
        <svg className="animate-spin -ml-0.5 mr-2 h-3.5 w-3.5 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {children}
    </button>
  );
};
export default Button;
