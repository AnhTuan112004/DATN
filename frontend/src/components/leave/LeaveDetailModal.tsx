/**
 * [Đơn từ 2 cấp] Hộp thoại xem chi tiết nội dung và lịch sử duyệt 2 cấp của một đơn từ.
 * @author nat
 */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import { leaveApi } from '../../api/leave';
import { LeaveRequest } from '../../types/leave';
import { LeaveStatusBadge } from './LeaveStatusBadge';
import { LeaveTypeBadge } from './LeaveTypeBadge';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import {
  X,
  Calendar,
  Clock,
  User,
  ArrowRight,
  ExternalLink,
  Ban,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  XCircle,
  FileText,
} from 'lucide-react';

interface LeaveDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: LeaveRequest | null;
  onSuccess: () => void;
}

export const LeaveDetailModal: React.FC<LeaveDetailModalProps> = ({
  isOpen,
  onClose,
  request,
  onSuccess,
}) => {
  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen, onClose);
  const { user } = useAuth();
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !request) return null;

  // Chỉ người tạo đơn, HR hoặc CEO được hủy; đơn đã từ chối/hủy không thể hủy lần nữa.
  const currentUserId = user?._id || '';
  const applicantId = request.userId?._id || '';
  const isOwner = currentUserId.toString() === applicantId.toString();
  const isHRorCEO = user?.role === 'HR_MANAGER' || user?.role === 'CEO';
  const canCancel =
    (isOwner || isHRorCEO) &&
    request.status !== 'CANCELLED' &&
    request.status !== 'REJECTED';

  // Kiểm tra lý do ở giao diện rồi gửi yêu cầu hủy; backend vẫn kiểm tra quyền cuối cùng.
  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellationReason || cancellationReason.trim().length < 3) {
      setError('Vui lòng nhập lý do hủy đơn (tối thiểu 3 ký tự).');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await leaveApi.cancelLeaveRequest(request._id, {
        cancellationReason: cancellationReason.trim(),
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { error?: string } }; message?: string };
      setError(
        axiosError.response?.data?.error ||
        axiosError.message ||
        'Không thể hủy đơn. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leave-detail-modal-title"
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-surface border border-line rounded-3xl shadow-md p-6 text-fg custom-scrollbar"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-line flex items-center justify-center text-fg shadow-sm">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 id="leave-detail-modal-title" className="text-lg font-black text-fg flex items-center gap-2 font-display">
                Chi Tiết Đơn Nghỉ Phép & Đề Xuất
              </h2>
              <p className="text-xs text-muted mt-0.5 font-mono">ID: {request._id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết đơn"
            className="p-1.5 rounded-xl text-fg hover:bg-surface-2 border border-line shadow-sm transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 space-y-4">
          {/* Card Người nộp & Trạng thái */}
          <div className="p-4 bg-slate-800/40 border border-slate-800 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-700 overflow-hidden flex items-center justify-center border border-slate-600">
                {request.userId?.avatarUrl ? (
                  <img
                    src={request.userId.avatarUrl}
                    alt={request.userId.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-white">{request.userId?.fullName}</p>
                <p className="text-[11px] text-slate-400">
                  Mã: <span className="font-mono text-slate-300">{request.userId?.employeeCode}</span> •{' '}
                  {request.userId?.email}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <LeaveStatusBadge status={request.status} showStepInfo={true} />
              <LeaveTypeBadge type={request.type} />
            </div>
          </div>

          {/* Chi tiết nội dung */}
          <div className="p-4 bg-slate-800/20 border border-slate-800 rounded-xl space-y-3">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Thời gian:</span>
                <span className="text-slate-200 font-medium flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  {new Date(request.startDate).toLocaleDateString('vi-VN')}
                  {request.startDate !== request.endDate && (
                    <>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      {new Date(request.endDate).toLocaleDateString('vi-VN')}
                    </>
                  )}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Thời lượng:</span>
                <span className="text-indigo-400 font-bold">
                  {request.type === 'OT' ? `${request.otHoursRequested} giờ OT` : `${request.durationDays} ngày`}
                </span>
              </div>
            </div>

            {request.type === 'FORGOT_CHECKIN' && request.forgotDetails && (
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-xs space-y-1">
                <p className="text-indigo-300 font-medium">Chi tiết giải trình công:</p>
                <p className="text-slate-300">
                  Ngày quên công: <span className="font-mono text-white">{request.forgotDetails.targetDate}</span> •{' '}
                  Trường hợp: <span className="text-white">{request.forgotDetails.checkType}</span> • Giờ đề xuất:{' '}
                  <span className="text-white">{request.forgotDetails.requestedTime}</span>
                </p>
              </div>
            )}

            <div>
              <span className="text-slate-400 text-xs block mb-1">Lý do nộp đơn:</span>
              <p className="text-xs text-slate-200 bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/80 leading-relaxed">
                {request.reason}
              </p>
            </div>

            {request.cancellationReason && (
              <div className="p-2.5 bg-slate-800/80 border border-slate-700 rounded-lg text-xs">
                <span className="text-slate-400 font-medium block mb-0.5">Lý do hủy đơn:</span>
                <p className="text-slate-300 italic">"{request.cancellationReason}"</p>
              </div>
            )}

            {request.attachmentUrl && (
              <div className="p-3 bg-indigo-950/40 border border-indigo-500/40 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-400" />
                    Văn bản / Đơn đính kèm:
                  </span>
                  <a
                    href={request.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition shadow-sm"
                  >
                    <span>Mở / Tải văn bản</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
                <div className="text-[11px] text-slate-400 font-mono truncate">
                  {request.attachmentName || request.attachmentUrl.split('/').pop()}
                </div>
              </div>
            )}
          </div>

          {/* Lịch sử phê duyệt 2 Cấp */}
          <div className="p-4 bg-slate-800/20 border border-slate-800 rounded-xl space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Lịch Sử Phê Duyệt 2 Cấp
            </h4>
            <div className="space-y-3 text-xs">
              {/* Cấp 1 */}
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {request.managerApproval?.decision === 'MANAGER_APPROVED' ? (
                    <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                  ) : request.managerApproval?.decision === 'REJECTED' ? (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-400 animate-pulse" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-200">Cấp 1: Quản Lý Trực Tiếp</p>
                    <LeaveStatusBadge
                      status={request.managerApproval?.decision || 'PENDING'}
                    />
                  </div>
                  {request.managerApproval?.approverId && (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Người duyệt: {request.managerApproval.approverId.fullName} ({request.managerApproval.approverId.employeeCode})
                    </p>
                  )}
                  {request.managerApproval?.comment && (
                    <p className="text-slate-400 text-[11px] mt-1 bg-slate-900/50 p-2 rounded">
                      "{request.managerApproval.comment}"
                    </p>
                  )}
                  {request.managerApproval?.decidedAt && (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Thời gian: {new Date(request.managerApproval.decidedAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              </div>

              {/* Cấp 2 */}
              <div className="flex items-start gap-3 pt-2 border-t border-slate-800/60">
                <div className="mt-0.5">
                  {request.hrApproval?.decision === 'HR_APPROVED' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : request.hrApproval?.decision === 'REJECTED' ? (
                    <XCircle className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Clock className="w-4 h-4 text-slate-400" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-200">Cấp 2: Phòng Nhân Sự (HR Manager)</p>
                    <LeaveStatusBadge
                      status={request.hrApproval?.decision || (request.status === 'MANAGER_APPROVED' ? 'MANAGER_APPROVED' : 'PENDING')}
                    />
                  </div>
                  {request.hrApproval?.approverId && (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Người quyết toán: {request.hrApproval.approverId.fullName} ({request.hrApproval.approverId.employeeCode})
                    </p>
                  )}
                  {request.hrApproval?.comment && (
                    <p className="text-slate-400 text-[11px] mt-1 bg-slate-900/50 p-2 rounded">
                      "{request.hrApproval.comment}"
                    </p>
                  )}
                  {request.hrApproval?.decidedAt && (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Thời gian: {new Date(request.hrApproval.decidedAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Form xác nhận hủy đơn */}
          {showCancelConfirm ? (
            <form onSubmit={handleCancelSubmit} className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
                <Ban className="w-4 h-4 text-rose-400" />
                Xác nhận hủy đơn từ
              </div>
              {request.status === 'HR_APPROVED' && (
                <p className="text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                  Lưu ý: Đơn này đã được duyệt. Khi hủy, hệ thống sẽ tự động hoàn trả lại {request.durationDays} ngày phép vào số dư của bạn.
                </p>
              )}
              <div>
                <label className="block text-xs text-slate-300 mb-1">
                  Lý do hủy đơn <span className="text-rose-400">*</span>
                </label>
                <textarea
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  rows={2}
                  placeholder="Ghi rõ lý do bạn muốn hủy đơn này..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  required
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  disabled={loading}
                  className="px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-lg"
                >
                  Quay Lại
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg shadow-md disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
                  Xác Nhận Hủy
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between pt-3 border-t border-line">
              {canCancel ? (
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-800 hover:underline font-bold cursor-pointer"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>Hủy đơn này</span>
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 text-xs font-black text-white bg-primary border border-line rounded-xl shadow-sm transition-all cursor-pointer uppercase tracking-wider"
              >
                Đóng
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
