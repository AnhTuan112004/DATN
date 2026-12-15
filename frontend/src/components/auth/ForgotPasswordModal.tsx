import { copyText } from '../common/usePublicLanguage';
import { usePublicLanguage } from '../common/usePublicLanguage';
/**
 * [Xác thực & Phiên] Hộp thoại gửi mã OTP qua email SMTP để đặt lại mật khẩu khi quên.
 */
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Mail, Eye, EyeOff, X, CheckCircle2, ArrowRight, KeyRound, RefreshCw } from 'lucide-react';
import { authApi } from '../../api/client';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  resetToken?: string;
  onClose: () => void;
  onSuccess: (newEmail: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  initialEmail = '', resetToken = '',
  onClose,
  onSuccess,
}) => {
  const { t } = usePublicLanguage();
  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen, onClose);
  const [step, setStep] = useState<1 | 2>(1); // 1: Nhập email gửi OTP, 2: Nhập OTP & Mật khẩu mới
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialEmail) {
        setEmail(initialEmail);
      }
      setStep(resetToken ? 2 : 1);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      setSuccessMsg(null);

    }
  }, [isOpen, initialEmail, resetToken]);

  if (!isOpen) return null;

  // Bước 1: Gửi yêu cầu OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg(copyText("Vui lòng nhập email doanh nghiệp.","Enter your work email."));
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await authApi.forgotPassword(email.trim());
      if (res?.success) {
        setSuccessMsg(res.message || copyText("Mã OTP đã được tạo.","A one-time code was created."));
        setStep(2);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || copyText("Có lỗi khi gửi yêu cầu.","Could not send request."));
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Đặt lại mật khẩu
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!resetToken && otp.trim().length !== 6) {
      setErrorMsg(copyText("Mã OTP phải có đúng 6 chữ số.","Enter a six-digit code."));
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg(copyText("Mật khẩu mới phải có tối thiểu 6 ký tự.","The new password must be at least six characters long."));
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg(copyText("Mật khẩu mới và xác nhận mật khẩu không khớp.","Passwords do not match."));
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.resetPassword(email.trim(), resetToken || otp.trim(), newPassword);
      if (res?.success) {
        setSuccessMsg(res.message || copyText("Đặt lại mật khẩu thành công!","Password reset successfully."));
        setTimeout(() => {
          onSuccess(email.trim());
          onClose();
        }, 1500);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || copyText("Đặt lại mật khẩu thất bại.","Password reset failed."));
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn text-fg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-dialog-title"
      ref={dialogRef}
    >
      <div className="w-full max-w-md bg-surface border border-line rounded-3xl shadow-md overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-primary text-white border border-line flex items-center justify-center shadow-xs">
              <KeyRound className="w-4 h-4 text-current" />
            </div>
            <div>
              <h3 id="forgot-password-dialog-title" className="text-base font-black text-fg font-display">
                {step === 1 ? copyText("Quên Mật Khẩu","Forgot password") : copyText("Đặt Lại Mật Khẩu Mới","Reset password")}
              </h3>
              <p className="text-[11px] text-muted font-medium">
                {step === 1 ? copyText("Xác thực tài khoản qua mã OTP","Verify your account by email code") : resetToken ? copyText("Nhập mật khẩu mới","New password") : copyText("Nhập mã OTP 6 số và mật khẩu mới","Enter your six-digit code and new password.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copyText("Đóng cửa sổ khôi phục mật khẩu","Close password recovery")}
            className="p-1.5 rounded-xl border border-line hover:bg-surface text-fg cursor-pointer transition shadow-xs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500 text-rose-700 dark:text-rose-300 text-xs font-bold shadow-xs animate-fadeIn flex items-start gap-2">
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-line text-fg text-xs font-bold shadow-xs animate-fadeIn flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-current shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {step === 1 ? (
            /* BƯỚC 1: NHẬP EMAIL */
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  {t("Email doanh nghiệp", "Work email")} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ceo@peopleinsight.vn"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-accent shadow-xs"
                  />
                </div>
                <p className="text-[11px] text-muted">
                  {t("Hệ thống sẽ cấp mã OTP xác thực có thời hạn 15 phút đến tài khoản này.", "If this account exists, check your email for the link or code.")}
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-line">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold text-xs cursor-pointer shadow-xs transition"
                >
                  {t("Hủy", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-white font-black text-xs border border-line shadow-sm transition cursor-pointer disabled:opacity-50 uppercase tracking-wider font-display"
                >
                  {loading ? copyText("Đang tạo mã…","Creating code…") : copyText("Gửi mã OTP","Send code")}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            /* BƯỚC 2: NHẬP OTP & ĐẶT LẠI MẬT KHẨU */
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              {!resetToken && <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                    {t("Mã xác thực OTP (6 chữ số)", "Six-digit code")} <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleRequestOtp}
                      className="text-[11px] text-muted hover:text-accent font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title={copyText("Gửi lại mã OTP mới về email","Email another code")}
                    >
                      <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                      {t("Gửi lại mã", "Resend")}
                    </button>
                    <span className="text-muted/40">•</span>
                    <button
                      type="button"
                      onClick={() => resetToken ? onClose() : setStep(1)}
                      className="text-[11px] text-muted hover:text-accent font-bold cursor-pointer"
                    >
                      {t("Đổi email", "Change email")}
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full px-4 py-2.5 rounded-xl border border-line bg-surface-2 text-lg text-center font-mono font-black tracking-widest text-fg focus:outline-none focus:border-accent shadow-xs"
                />
              </div>}

              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  {t("Mật khẩu mới", "New password")} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={copyText("Tối thiểu 6 ký tự","At least six characters")}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-accent shadow-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg p-1 cursor-pointer"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  {t("Xác nhận mật khẩu mới", "Confirm password")} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={copyText("Nhập lại mật khẩu mới","Confirm new password")}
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
                  onClick={() => resetToken ? onClose() : setStep(1)}
                  className="px-4 py-2 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold text-xs cursor-pointer shadow-xs transition"
                >
                  {t("Quay lại", "Back")}
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-black text-xs border border-line shadow-sm transition cursor-pointer disabled:opacity-50 uppercase tracking-wider font-display"
                >
                  {loading ? copyText("Đang cập nhật…","Updating…") : copyText("Xác nhận đặt lại","Reset password")}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

