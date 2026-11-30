import React from 'react';
import { Loader2 } from 'lucide-react';

export interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  icon?: React.ReactNode;
  variant?: 'lime' | 'primary';
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  loading = false,
  icon,
  disabled,
  variant = 'lime',
  className = '',
  ...props
}) => {
  const variantStyles =
    variant === 'lime'
      ? 'bg-primary text-white'
      : 'bg-primary text-on-primary';

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-line shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${variantStyles} ${className}`}
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : icon}
      <span>{children}</span>
    </button>
  );
};
