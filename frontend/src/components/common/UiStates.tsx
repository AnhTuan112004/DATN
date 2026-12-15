/**
 * [Giao diện dùng chung] Các trạng thái giao diện chuẩn: đang tải (Skeleton/Spinner), danh sách trống và thông báo lỗi.
 * @author nat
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

// [nat] Component giao diện SkeletonBlock (Skeleton Block)
export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = 'h-24 w-full' }) => (
  <div className={`animate-pulse rounded-2xl bg-surface-2/80 border border-line/60 ${className}`} />
);
