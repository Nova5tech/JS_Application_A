import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'gold' | 'charcoal';
  size?: 'sm' | 'md';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  className = ''
}) => {
  const sizeStyles = {
    sm: 'px-1.5 py-0.5 text-[10px]',
    md: 'px-2 py-0.5 text-xs'
  };

  const variantStyles = {
    gold: 'bg-amber-100/70 text-charcoal-900 border-gold/40 border font-bold',
    charcoal: 'bg-charcoal-800 text-white border-charcoal-700 border',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200 border',
    warning: 'bg-amber-50 text-amber-900 border-amber-300 border',
    danger: 'bg-red-50 text-red-800 border-red-200 border',
    info: 'bg-amber-50 text-charcoal-800 border-gold/30 border',
    neutral: 'bg-gray-100 text-gray-700 border-gray-200 border'
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded select-none ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
export default Badge;
