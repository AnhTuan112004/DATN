/**
 * [Xác thực & Phiên] Hộp thoại gửi mã OTP qua email SMTP để đặt lại mật khẩu khi quên.
 */
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Lock, Mail, Eye, EyeOff, X, CheckCircle2, ArrowRight, ShieldCheck, KeyRound, RefreshCw } from 'lucide-react';
import { authApi } from '../../api/client';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
  onSuccess: (newEmail: string, newPass: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  initialEmail = '',
  onClose,
  onSuccess,
}) => {
  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen, onClose);
  const [step, setStep] = useState<1 | 2>(1); // 1: Nhập email gửi OTP, 2: Nhập OTP & Mật khẩu mới
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [debugOtp, setDebugOtp] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialEmail) {
        setEmail(initialEmail);
      }
      setStep(1);
      setOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      setSuccessMsg(null);
      setDebugOtp(null);
    }
  }, [isOpen, initialEmail]);

  if (!isOpen) return null;

  // Bước 1: Gửi yêu cầu OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập email doanh nghiệp.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await authApi.forgotPassword(email.trim());
      if (res?.success) {
        if (res.debugOtp) {
          setDebugOtp(res.debugOtp);
        }
        setSuccessMsg(res.message || 'Mã OTP đã được tạo.');
        setStep(2);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || 'Có lỗi khi gửi yêu cầu.');
    } finally {
      setLoading(false);
    }
  };

  // Bước 2: Đặt lại mật khẩu
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (otp.trim().length !== 6) {
      setErrorMsg('Mã OTP phải có đúng 6 chữ số.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu mới và xác nhận mật khẩu không khớp.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.resetPassword(email.trim(), otp.trim(), newPassword);
      if (res?.success) {
        setSuccessMsg(res.message || 'Đặt lại mật khẩu thành công!');
        setTimeout(() => {
          onSuccess(email.trim(), newPassword);
          onClose();
        }, 1500);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.error || err.response?.data?.message || 'Đặt lại mật khẩu thất bại.');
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
                {step === 1 ? 'Quên Mật Khẩu' : 'Đặt Lại Mật Khẩu Mới'}
              </h3>
              <p className="text-[11px] text-muted font-medium">
                {step === 1 ? 'Xác thực tài khoản qua mã OTP' : 'Nhập mã OTP 6 số và mật khẩu mới'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ khôi phục mật khẩu"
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

          {/* Gợi ý OTP trong môi trường thử nghiệm / đồ án */}
          {debugOtp && step === 2 && (
            <div className="p-3.5 rounded-2xl bg-amber-400/20 border border-line text-fg text-xs font-medium space-y-1 shadow-xs animate-fadeIn">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-700" />
                <span>Mã OTP thử nghiệm (Dev Mode):</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xl font-black tracking-widest text-fg">{debugOtp}</span>
                <button
                  type="button"
                  onClick={() => setOtp(debugOtp)}
                  className="px-2.5 py-1 rounded-lg bg-surface border border-line text-[11px] font-bold text-fg hover:bg-surface-2 cursor-pointer shadow-xs"
                >
                  Tự động điền
                </button>
              </div>
            </div>
          )}

          {step === 1 ? (
            /* BƯỚC 1: NHẬP EMAIL */
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  Email doanh nghiệp <span className="text-rose-500">*</span>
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
                  Hệ thống sẽ cấp mã OTP xác thực có thời hạn 15 phút đến tài khoản này.
                </p>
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
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-white font-black text-xs border border-line shadow-sm transition cursor-pointer disabled:opacity-50 uppercase tracking-wider font-display"
                >
                  {loading ? 'Đang tạo mã…' : 'Gửi mã OTP'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            /* BƯỚC 2: NHẬP OTP & ĐẶT LẠI MẬT KHẨU */
            <form onSubmit={handleResetPassword} className="space-y-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                    Mã xác thực OTP (6 chữ số) <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleRequestOtp}
                      className="text-[11px] text-muted hover:text-accent font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Gửi lại mã OTP mới về email"
                    >
                      <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                      Gửi lại mã
                    </button>
                    <span className="text-muted/40">•</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="text-[11px] text-muted hover:text-accent font-bold cursor-pointer"
                    >
                      Đổi email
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
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-fg uppercase tracking-wider font-mono">
                  Mật khẩu mới <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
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
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-xl border border-line hover:bg-surface-2 text-fg font-bold text-xs cursor-pointer shadow-xs transition"
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-black text-xs border border-line shadow-sm transition cursor-pointer disabled:opacity-50 uppercase tracking-wider font-display"
                >
                  {loading ? 'Đang cập nhật…' : 'Xác nhận đặt lại'}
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

