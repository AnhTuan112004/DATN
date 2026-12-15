/**
 * [Đơn từ 2 cấp] Nhãn màu hiển thị trạng thái duyệt đơn (Chờ Manager, Chờ HR, Đã duyệt, Từ chối).
 * @author nat
 */
import React from 'react';
import { ApprovalStatus } from '../../types/leave';
import { Clock, ShieldCheck, CheckCircle2, XCircle, Ban } from 'lucide-react';

interface LeaveStatusBadgeProps {
  status: ApprovalStatus;
  showStepInfo?: boolean;
}

export const LeaveStatusBadge: React.FC<LeaveStatusBadgeProps> = ({
  status,
  showStepInfo = false,
}) => {
  switch (status) {
    case 'PENDING':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
          title="Đơn đang chờ Trưởng phòng / Quản lý trực tiếp xem xét và phê duyệt (Cấp 1)"
        >
          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Chờ Quản lý (C1)</span>
          {showStepInfo && <span className="text-[10px] opacity-75 font-mono">(Cấp 1/2)</span>}
        </span>
      );

    case 'MANAGER_APPROVED':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
          title="Trưởng phòng đã phê duyệt Cấp 1. Đang chờ Ban Giám Đốc / HR Manager phê duyệt chính thức (Cấp 2)"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>Chờ HR duyệt (C2)</span>
          {showStepInfo && <span className="text-[10px] opacity-75 font-mono">(Cấp 2/2)</span>}
        </span>
      );

    case 'HR_APPROVED':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
          title="Đơn đã được HR/CEO phê duyệt chính thức và đã quyết toán trừ phép"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Đã phê duyệt (C2)</span>
        </span>
      );

    case 'REJECTED':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60"
          title="Đơn đã bị từ chối"
        >
          <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>Bị từ chối</span>
        </span>
      );

    case 'CANCELLED':
      return (
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
          title="Đơn đã được người lao động chủ động rút lại hoặc hủy bỏ"
        >
          <Ban className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span>Đã rút đơn</span>
        </span>
      );

    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
          <span>{status}</span>
        </span>
      );
  }
};
