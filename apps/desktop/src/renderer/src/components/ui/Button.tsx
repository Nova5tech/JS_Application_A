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
  const baseStyles = 'inline-flex items-center justify-center font-display font-semibold rounded-[8px] transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 select-none disabled:opacity-50 disabled:cursor-not-allowed';

  const sizeStyles = {
    sm: 'h-9 px-3.5 text-[13.5px] gap-1.5',
    md: 'h-[42px] px-4 text-[15px] gap-2',
    lg: 'h-[46px] px-5 text-[16px] gap-2.5'
  };

  const variantStyles = {
    primary: 'bg-primary hover:bg-primary-hover text-white font-semibold shadow-sm focus:ring-primary/40 active:bg-primary-dark',
    gold: 'bg-gold hover:bg-gold-hover text-white font-semibold shadow-sm focus:ring-gold/40',
    secondary: 'bg-charcoal-850 hover:bg-charcoal-700 text-white shadow-sm focus:ring-charcoal-600',
    outline: 'border border-erp-border bg-white hover:bg-erp-bg text-erp-text hover:border-slate-300 focus:ring-primary/30',
    danger: 'bg-qbdanger hover:bg-red-700 text-white shadow-sm focus:ring-red-500',
    ghost: 'text-erp-secondary hover:bg-erp-bg hover:text-erp-text focus:ring-slate-300',
    success: 'bg-qbsuccess hover:bg-green-700 text-white shadow-sm focus:ring-green-500'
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
