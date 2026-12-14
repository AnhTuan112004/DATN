/**
 * [Giao diện dùng chung] Các trạng thái giao diện chuẩn: đang tải (Skeleton/Spinner), danh sách trống và thông báo lỗi.
 */
import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center flex flex-col items-center justify-center ${className}`}
  >
    <div className="h-12 w-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
      {icon || <Inbox size={22} />}
    </div>
    <h3 className="text-sm font-bold text-fg">{title}</h3>
    {description && <p className="text-xs text-muted mt-1 max-w-md leading-relaxed">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = 'h-24 w-full' }) => (
  <div className={`animate-pulse rounded-2xl bg-surface-2/80 border border-line/60 ${className}`} />
);

export const SkeletonCardGrid: React.FC<{ count?: number; cols?: string }> = ({
  count = 4,
  cols = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
}) => (
  <div className={`grid ${cols} gap-4`}>
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="app-surface p-5 space-y-3 animate-pulse">
        <div className="h-3.5 w-24 rounded-full bg-surface-2" />
        <div className="h-7 w-32 rounded-lg bg-surface-2" />
        <div className="h-3 w-40 rounded-full bg-surface-2" />
      </div>
    ))}
  </div>
);
