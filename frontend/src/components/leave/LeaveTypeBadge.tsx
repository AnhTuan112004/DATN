/**
 * [Đơn từ 2 cấp] Nhãn màu phân loại đơn (Phép năm, Phép ốm, OT, WFH, Giải trình công).
 * @author nat
 */
import React from 'react';
import { LeaveRequestType } from '../../types/leave';
import { Calendar, HeartPulse, Timer, Home, FileQuestion, FileText } from 'lucide-react';

interface LeaveTypeBadgeProps {
  type: LeaveRequestType;
}

// [nat] Component giao diện LeaveTypeBadge (đơn nghỉ phép Type nhãn trạng thái)
export const LeaveTypeBadge: React.FC<LeaveTypeBadgeProps> = ({ type }) => {
  switch (type) {
    case 'ANNUAL':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
          <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>Nghỉ phép năm</span>
        </span>
      );

    case 'SICK':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800/60">
          <HeartPulse className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
          <span>Nghỉ ốm (BHXH)</span>
        </span>
      );

    case 'OT':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60">
          <Timer className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span>Làm thêm giờ (OT)</span>
        </span>
      );

    case 'WFH':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60">
          <Home className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
          <span>Làm từ xa (WFH)</span>
        </span>
      );

    case 'FORGOT_CHECKIN':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
          <FileQuestion className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Giải trình quên công</span>
        </span>
      );

    case 'CUSTOM':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
          <FileText className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
          <span>Đơn tự do / Văn bản</span>
        </span>
      );

    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700">
          {type}
        </span>
      );
  }
};
