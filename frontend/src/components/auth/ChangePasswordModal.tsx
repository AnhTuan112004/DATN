/**
 * [Xác thực & Phiên] Hộp thoại cho phép người dùng tự đổi mật khẩu tài khoản hiện tại.
 * @author nat
 */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Eye, EyeOff, X, CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// [nat] Component giao diện ChangePasswordModal (Change mật khẩu hộp thoại)
export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen, onClose);
  const { logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }

    if (currentPassword === newPassword) {
      setErrorMsg('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      if (res?.success) {
        setSuccessMsg(res.message || 'Đổi mật khẩu thành công! Hệ thống sẽ tự động đăng xuất sau 3 giây...');
        setTimeout(async () => {
          onClose();
          await logout();
        }, 3000);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || 'Có lỗi xảy ra khi đổi mật khẩu.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-password-dialog-title"
      ref={dialogRef}
    >
      <div className="w-full max-w-md bg-surface border border-line rounded-3xl shadow-md overflow-hidden flex flex-col text-fg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary text-white border border-line flex items-center justify-center shadow-xs">
              <KeyRound className="w-4 h-4 text-current" />
            </div>
            <div>
              <h3 id="change-password-dialog-title" className="text-base font-black text-fg font-display">Đổi Mật Khẩu Tài Khoản</h3>
              <p className="text-[11px] text-muted font-medium">Bảo vệ an toàn tài khoản và phiên đăng nhập</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ đổi mật khẩu"
            className="p-1.5 rounded-xl border border-line hover:bg-surface text-fg cursor-pointer transition shadow-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500 text-rose-700 dark:text-rose-300 text-xs font-bold shadow-xs animate-fadeIn flex items-start gap-2">
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-line text-fg text-xs font-bold shadow-xs animate-fadeIn text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-fg mx-auto" />
              <div className="font-black text-sm">{successMsg}</div>
            </div>
          )}

          {!successMsg && (
            <>
              {/* Mật khẩu hiện tại */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  Mật khẩu hiện tại <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-accent shadow-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg p-1 cursor-pointer"
                  >
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Mật khẩu mới */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  Mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-accent shadow-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg p-1 cursor-pointer"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Xác nhận mật khẩu mới */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu mới"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-accent shadow-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg p-1 cursor-pointer"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-line">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold text-xs cursor-pointer shadow-xs transition"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-black text-xs border border-line shadow-sm transition cursor-pointer disabled:opacity-50 uppercase tracking-wider font-display"
                >
                  {loading ? 'Đang cập nhật…' : 'Xác nhận đổi mật khẩu'}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>,
    document.body
  );
};

