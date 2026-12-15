/**
 * [Đơn từ 2 cấp] Hộp thoại dành cho Trưởng phòng / HR phê duyệt hoặc từ chối đơn kèm ghi chú.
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
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  User,
  Calendar,
  Clock,
  ShieldAlert,
  ArrowRight,
  ExternalLink,
  FileText,
} from 'lucide-react';

interface LeaveApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  request: LeaveRequest | null;
  onSuccess: () => void;
}

export const LeaveApprovalModal: React.FC<LeaveApprovalModalProps> = ({
  isOpen,
  onClose,
  request,
  onSuccess,
}) => {
  const { user } = useAuth();
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen && Boolean(request), onClose);

  if (!isOpen || !request) return null;

  const currentUserId = user?._id || '';
  const applicantId = request.userId?._id || '';
  const isSelf = currentUserId.toString() === applicantId.toString();

  // Xác định cấp duyệt hiện tại:
  // Nếu status === 'PENDING': Đang ở Cấp 1 (Trưởng phòng)
  // Nếu status === 'MANAGER_APPROVED': Đang ở Cấp 2 (HR Manager / CEO)
  const isStage1 = request.status === 'PENDING';
  const isStage2 = request.status === 'MANAGER_APPROVED';

  // Kiểm tra quyền hạn theo vai trò:
  // Cấp 1: Bắt buộc Trưởng phòng trực tiếp (MANAGER) xem xét và phê duyệt sơ bộ
  const canApproveStage1 =
    isStage1 && user?.role === 'MANAGER' && !isSelf;

  // Cấp 2: Chỉ HR Manager hoặc CEO được duyệt chính thức và quyết toán trừ phép
  const canApproveStage2 =
    isStage2 && (user?.role === 'HR_MANAGER' || user?.role === 'CEO') && !(isSelf && user?.role !== 'CEO');

  const canAction = canApproveStage1 || canApproveStage2;

  const handleAction = async (decision: 'APPROVE' | 'REJECT') => {
    setError(null);
    setLoading(true);

    try {
      if (isStage1) {
        await leaveApi.approveStage1(request._id, {
          decision,
          comment: comment.trim(),
        });
      } else if (isStage2) {
        await leaveApi.approveStage2(request._id, {
          decision,
          comment: comment.trim(),
        });
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { error?: string; message?: string } }; message?: string };
      const rawError =
        axiosError.response?.data?.error ||
        axiosError.response?.data?.message ||
        axiosError.message ||
        '';

      let friendlyError = 'Có lỗi xảy ra trong quá trình xử lý phê duyệt.';
      if (rawError.includes('Cast to Number') || rawError.includes('Cast to ObjectId') || rawError.includes('E11000')) {
        friendlyError = 'Không thể cập nhật số dư phép hoặc dữ liệu không đồng nhất. Vui lòng thử lại.';
      } else if (rawError) {
        friendlyError = rawError;
      }

      setError(friendlyError);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div ref={dialogRef} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn" role="dialog" aria-modal="true" aria-labelledby="leave-approval-dialog-title">
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-surface border border-line rounded-3xl shadow-md p-6 text-fg custom-scrollbar">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-line flex items-center justify-center text-fg shadow-sm">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="leave-approval-dialog-title" className="text-lg font-black text-fg font-display">Xem Xét & Phê Duyệt Đơn Từ</h2>
              <p className="text-xs text-muted font-medium mt-0.5">
                {isStage1 ? 'Phê duyệt Cấp 1 (Trưởng phòng trực tiếp)' : 'Phê duyệt Cấp 2 (HR Manager / CEO cấp cuối)'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng phê duyệt đơn từ"
            className="p-1.5 rounded-xl text-fg hover:bg-surface-2 border border-line shadow-sm transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chống tự duyệt đơn (Anti-Self-Approval) khi không có quyền action */}
        {isSelf && !canAction && (
          <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2.5 text-xs text-amber-300">
            <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Cảnh Báo An Toàn: Chống Tự Duyệt Đơn (Anti-Self-Approval)</p>
              <p className="mt-0.5 text-slate-400">
                Bạn là người tạo đơn này. Theo quy chế quản trị nhân sự Fail-Closed, đơn của bạn cần được cấp trên hoặc Ban Giám Đốc xem xét phê duyệt.
              </p>
            </div>
          </div>
        )}

        {/* Thông báo quyền hạn nếu là CEO phê duyệt đơn của chính mình */}
        {isSelf && canAction && user?.role === 'CEO' && (
          <div className="mt-4 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-start gap-2.5 text-xs text-indigo-300">
            <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Thẩm Quyền Phê Duyệt Cấp Cuối (CEO)</p>
              <p className="mt-0.5 text-slate-300">
                Với vai trò Tổng Giám Đốc (CEO), bạn có toàn quyền phê duyệt quyết toán cho đơn của chính mình.
              </p>
            </div>
          </div>
        )}

        {/* Khi đơn đang PENDING và người xem là HR/CEO: Báo rõ đơn đang ở Cấp 1 của Trưởng phòng */}
        {isStage1 && (user?.role === 'HR_MANAGER' || user?.role === 'CEO') && !isSelf && (
          <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-start gap-2.5 text-xs text-amber-300">
            <Clock className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Đơn Đang Chờ Trưởng Phòng Duyệt (Cấp 1)</p>
              <p className="mt-0.5 text-slate-400">
                Theo quy trình 2 cấp, đơn này cần được Trưởng phòng trực tiếp xem xét và phê duyệt trước. Sau khi Trưởng phòng duyệt, đơn sẽ tự động chuyển lên để bạn phê duyệt chính thức (Cấp 2).
              </p>
            </div>
          </div>
        )}

        {/* Khi đơn đã MANAGER_APPROVED và người xem là Trưởng phòng: Báo rõ đơn đã xong Cấp 1 */}
        {isStage2 && user?.role === 'MANAGER' && !isSelf && (
          <div className="mt-4 p-3 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-start gap-2.5 text-xs text-indigo-300">
            <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Đã Hoàn Tất Phê Duyệt Cấp 1</p>
              <p className="mt-0.5 text-slate-400">
                Bạn đã phê duyệt Cấp 1 cho đơn này. Đơn hiện đang chờ phòng Nhân sự (HR) / Ban Giám Đốc phê duyệt quyết toán cấp cuối.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start gap-2.5 text-xs text-rose-300">
            <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 space-y-4">
          {/* Card Thông tin nhân sự */}
          <div className="p-4 bg-surface-2 border border-line rounded-2xl flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-primary border border-line overflow-hidden flex items-center justify-center font-black text-white shadow-sm">
                {request.userId?.avatarUrl ? (
                  <img
                    src={request.userId.avatarUrl}
                    alt={request.userId.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-current" />
                )}
              </div>
              <div>
                <p className="text-sm font-black text-fg font-display">{request.userId?.fullName || 'Nhân viên'}</p>
                <p className="text-xs text-muted font-medium mt-0.5">
                  Mã NV: <span className="text-fg font-mono font-bold">{request.userId?.employeeCode}</span> •{' '}
                  {request.userId?.email}
                </p>
              </div>
            </div>
            <div>
              <LeaveTypeBadge type={request.type} />
            </div>
          </div>

          {/* Chi tiết nội dung đơn */}
          <div className="p-4 bg-surface-2 border border-line rounded-2xl space-y-3.5 shadow-sm">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-muted font-bold block mb-1">Thời gian đề xuất:</span>
                <span className="text-fg font-black flex items-center gap-1.5 text-xs">
                  <Calendar className="w-4 h-4 text-accent" />
                  {new Date(request.startDate).toLocaleDateString('vi-VN')}
                  {request.startDate !== request.endDate && (
                    <>
                      <ArrowRight className="w-3.5 h-3.5 text-muted" />
                      {new Date(request.endDate).toLocaleDateString('vi-VN')}
                    </>
                  )}
                </span>
              </div>
              <div>
                <span className="text-muted font-bold block mb-1">Tổng thời lượng:</span>
                <span className="text-white font-black bg-primary px-2 py-0.5 rounded-md border border-line text-xs inline-block">
                  {request.type === 'OT' ? `${request.otHoursRequested} giờ OT` : `${request.durationDays} ngày`}
                </span>
              </div>
            </div>

            {request.type === 'FORGOT_CHECKIN' && request.forgotDetails && (
              <div className="p-3 bg-surface border border-line rounded-xl text-xs space-y-1 shadow-sm">
                <p className="text-fg font-black">Chi tiết giải trình công:</p>
                <p className="text-muted font-medium">
                  Ngày quên công: <span className="font-mono font-bold text-fg">{request.forgotDetails.targetDate}</span> •{' '}
                  Trường hợp: <span className="font-bold text-fg">{request.forgotDetails.checkType}</span> • Giờ đề xuất:{' '}
                  <span className="font-bold text-fg">{request.forgotDetails.requestedTime}</span>
                </p>
              </div>
            )}

            <div>
              <span className="text-fg font-bold text-xs block mb-1">Lý do trình bày:</span>
              <p className="text-xs text-fg bg-surface p-3 rounded-xl border border-line leading-relaxed font-medium shadow-sm">
                {request.reason}
              </p>
            </div>

            {request.attachmentUrl && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-line rounded-2xl space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-fg font-black flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-current" />
                    Văn bản / Đơn đính kèm của nhân viên:
                  </span>
                  <a
                    href={request.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white border border-line font-black text-xs transition shadow-sm hover:translate-x-0.5 hover:translate-y-0.5 cursor-pointer uppercase tracking-wider"
                  >
                    <span>Mở / Tải văn bản</span>
                    <ExternalLink className="w-3.5 h-3.5 text-fg" />
                  </a>
                </div>
                <div className="text-[11px] text-fg font-mono font-bold truncate">
                  {request.attachmentName || request.attachmentUrl.split('/').pop()}
                </div>
              </div>
            )}
          </div>

          {/* Tiến trình 2 Cấp (Timeline) */}
          <div className="p-4 bg-surface-2 border border-line rounded-2xl space-y-3.5 shadow-sm">
            <h4 className="text-xs font-black uppercase tracking-wider text-fg font-display">
              Quy Trình Phê Duyệt 2 Cấp
            </h4>
            <div className="space-y-3">
              {/* Cấp 1: Quản lý */}
              <div className="flex items-start gap-3 text-xs bg-surface p-3 rounded-xl border border-line shadow-sm">
                <div className="mt-0.5">
                  {request.managerApproval?.decision === 'MANAGER_APPROVED' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 font-bold" />
                  ) : request.managerApproval?.decision === 'REJECTED' ? (
                    <XCircle className="w-4 h-4 text-rose-600 font-bold" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-600 animate-pulse font-bold" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-black text-fg">Cấp 1: Quản Lý Trực Tiếp</p>
                    <LeaveStatusBadge
                      status={request.managerApproval?.decision || 'PENDING'}
                    />
                  </div>
                  {request.managerApproval?.comment && (
                    <p className="text-fg text-xs mt-1.5 bg-surface-2 p-2 rounded-lg border border-line font-medium">
                      "{request.managerApproval.comment}"
                    </p>
                  )}
                  {request.managerApproval?.decidedAt && (
                    <p className="text-[10px] text-muted font-bold mt-1">
                      Đã duyệt lúc: {new Date(request.managerApproval.decidedAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              </div>

              {/* Cấp 2: HR Manager */}
              <div className="flex items-start gap-3 text-xs bg-surface p-3 rounded-xl border border-line shadow-sm">
                <div className="mt-0.5">
                  {request.hrApproval?.decision === 'HR_APPROVED' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 font-bold" />
                  ) : request.hrApproval?.decision === 'REJECTED' ? (
                    <XCircle className="w-4 h-4 text-rose-600 font-bold" />
                  ) : (
                    <Clock className="w-4 h-4 text-muted font-bold" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-black text-fg">Cấp 2: Phòng Nhân Sự (HR Manager)</p>
                    <LeaveStatusBadge
                      status={request.hrApproval?.decision || (request.status === 'MANAGER_APPROVED' ? 'PENDING' : 'PENDING')}
                    />
                  </div>
                  {request.hrApproval?.comment && (
                    <p className="text-fg text-xs mt-1.5 bg-surface-2 p-2 rounded-lg border border-line font-medium">
                      "{request.hrApproval.comment}"
                    </p>
                  )}
                  {request.hrApproval?.decidedAt && (
                    <p className="text-[10px] text-muted font-bold mt-1">
                      Quyết toán lúc: {new Date(request.hrApproval.decidedAt).toLocaleString('vi-VN')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Nhận xét phê duyệt */}
          {canAction && (
            <div>
              <label className="block text-xs font-black text-fg mb-1.5 font-display">
                Nhận xét / Ý kiến phê duyệt (tùy chọn)
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={2}
                placeholder="Ghi chú thêm cho người nộp đơn hoặc lý do từ chối..."
                className="w-full bg-surface-2 border border-line rounded-2xl px-3.5 py-2.5 text-xs text-fg placeholder:text-muted focus:outline-none focus:border-accent font-medium shadow-sm resize-none"
              />
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-xs font-bold text-fg border border-line rounded-xl hover:bg-surface-2 transition-colors cursor-pointer shadow-sm"
            >
              Đóng
            </button>

            {canAction && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAction('REJECT')}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 border border-line rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                  Từ Chối Đơn
                </button>
                <button
                  type="button"
                  onClick={() => handleAction('APPROVE')}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 text-xs font-black text-white bg-primary border border-line rounded-xl shadow-sm transition-all cursor-pointer uppercase tracking-wider disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-fg" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-fg" />
                  )}
                  {isStage1 ? 'Duyệt Cấp 1 (Chuyển lên HR/CEO)' : 'Phê Duyệt Cấp Cuối (Quyết toán)'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
