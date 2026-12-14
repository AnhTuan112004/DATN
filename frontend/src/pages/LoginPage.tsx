/**
 * [Xác thực & Phiên] Màn hình đăng nhập hệ thống hỗ trợ tài khoản demo 1-click cho Hội đồng chấm và khôi phục mật khẩu.
 */
import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePWAInstall } from '../context/PWAInstallContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { PWAInstallAction } from '../components/common/PWAInstallAction';
import { ForgotPasswordModal } from '../components/auth/ForgotPasswordModal';
import { PeopleAIOrb } from '../components/common/PeopleAIOrb';
import { BrandWallpaper } from '../components/common/BrandWallpaper';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  Zap,
  ArrowRight,
  Globe,
  CircleAlert,
  Crown,
  Users,
  Code2,
  UserRound,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { isInstalled } = usePWAInstall();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, from, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ Email và Mật khẩu.');
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setErrorMsg(error.response?.data?.error || 'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Admin@123456');
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-bg text-white flex flex-col justify-center items-center p-4 sm:p-6 lg:p-10 font-sans selection:bg-primary selection:text-white">
      {/* Container Chính Chia Đôi (Split-Screen) Phong cách Giấy & Mực Neobrutalism */}
      <div className="w-full max-w-5xl rounded-3xl overflow-hidden border border-line bg-surface shadow-md grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        {/* =========================================================================
            CỘT TRÁI: FORM ĐĂNG NHẬP GIẤY & MỰC (7 CỘT)
            ========================================================================= */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6 bg-surface">
          <div>
            {/* Header: Logo, Nút xem trang ngoài & Nút đổi Theme */}
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-line">
              <button
                type="button"
                className="flex items-center gap-3 rounded-xl text-left cursor-pointer group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                onClick={() => { if (!isInstalled) navigate('/careers'); }}
                aria-label={isInstalled ? 'PeopleInsight AI' : 'PeopleInsight AI — quay lại trang giới thiệu'}
              >
                <img src="/images/px18/brand-logos/logo-mark-color.svg" alt="" width="44" height="44" loading="eager" decoding="async" className="h-11 w-11 shrink-0 object-contain" />
                <div>
                  <div className="font-extrabold text-base tracking-tight text-fg flex items-center gap-1.5 font-display">
                    PeopleInsight{' '}
                    <span className="bg-primary text-white px-1.5 py-0.2 rounded border border-line text-xs font-mono font-bold">
                      AI
                    </span>
                  </div>
                  <div className="text-[10px] text-muted font-medium tracking-wide">Nền tảng Quản trị Nhân sự</div>
                </div>
              </button>

              <div className="flex items-center gap-2">
                <PWAInstallAction />
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => navigate('/careers')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-fg hover:bg-surface-2 transition py-2 px-3 rounded-xl border border-line shadow-xs cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
                    title="Xem trang giới thiệu"
                  >
                    <Globe className="w-3.5 h-3.5 text-fg dark:text-lime" />
                    <span className="hidden sm:inline">Trang giới thiệu</span>
                  </button>
                )}
                <ThemeToggle />
              </div>
            </div>

            {/* Tiêu đề Đăng nhập */}
            <div className="mb-6 space-y-1">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-fg font-display">
                Đăng nhập tài khoản
              </h1>
              <p className="text-xs text-muted">
                Nhập thông tin xác thực để truy cập không gian làm việc nội bộ
              </p>
            </div>

            {/* Thông báo lỗi */}
            {errorMsg && (
              <div id="login-error" role="alert" className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-start gap-2.5 shadow-xs animate-fadeIn">
                <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span className="leading-relaxed">{errorMsg}</span>
              </div>
            )}

            {/* Form đăng nhập */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-bold text-fg uppercase tracking-wider mb-1.5 font-mono">
                  Email doanh nghiệp
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-describedby={errorMsg ? 'login-error' : undefined}
                    placeholder="ceo@peopleinsight.vn"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-ink dark:focus:border-lime shadow-xs transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-bold text-fg uppercase tracking-wider font-mono">
                    Mật khẩu
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setIsForgotOpen(true);
                    }}
                    className="text-xs text-muted hover:text-accent font-bold hover:underline cursor-pointer transition"
                  >
                    Quên mật khẩu?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-describedby={errorMsg ? 'login-error' : undefined}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-ink dark:focus:border-lime shadow-xs transition font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition p-1"
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-primary text-white border border-line font-black text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50 mt-3 cursor-pointer uppercase tracking-wider font-display"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-ink border-t-transparent rounded-full animate-spin" />
                    <span>Đang xác thực thông tin...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập hệ thống</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Khối Chọn Nhanh Tài Khoản Thử Nghiệm (Demo Accounts 1-Click) */}
          <div className="pt-4 border-t border-line">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-[11px] font-bold text-muted uppercase tracking-wider flex items-center gap-1.5 font-mono">
                <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>Tài khoản 1-Click (Hội đồng chấm)</span>
              </span>
              <span className="text-[10px] text-muted font-mono bg-surface-2 px-2 py-0.5 rounded border border-line">
                Pass: Admin@123456
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickDemo('ceo@peopleinsight.vn')}
                className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface border border-line hover:border-ink dark:hover:border-lime text-left transition flex items-center gap-2.5 group cursor-pointer shadow-xs active:translate-x-0.5 active:translate-y-0.5"
              >
                <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-fg border border-line font-bold text-xs flex items-center justify-center shrink-0">
                  <Crown aria-hidden="true" className="h-4 w-4" />
                </div>
                <div className="truncate">
                  <div className="font-bold text-fg group-hover:text-primary truncate">Ban Giám Đốc (CEO)</div>
                  <div className="text-[10px] text-muted font-mono truncate">ceo@peopleinsight.vn</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('hr.huong@peopleinsight.vn')}
                className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface border border-line hover:border-ink dark:hover:border-lime text-left transition flex items-center gap-2.5 group cursor-pointer shadow-xs active:translate-x-0.5 active:translate-y-0.5"
              >
                <div className="w-7 h-7 rounded-lg bg-primary text-white border border-line font-bold text-xs flex items-center justify-center shrink-0">
                  <Users aria-hidden="true" className="h-4 w-4" />
                </div>
                <div className="truncate">
                  <div className="font-bold text-fg group-hover:text-primary truncate">Trưởng phòng HR</div>
                  <div className="text-[10px] text-muted font-mono truncate">hr.huong@...</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('mgr.it@peopleinsight.vn')}
                className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface border border-line hover:border-ink dark:hover:border-lime text-left transition flex items-center gap-2.5 group cursor-pointer shadow-xs active:translate-x-0.5 active:translate-y-0.5"
              >
                <div className="w-7 h-7 rounded-lg bg-violet-50 dark:bg-violet-950/30 text-fg border border-line font-bold text-xs flex items-center justify-center shrink-0">
                  <Code2 aria-hidden="true" className="h-4 w-4" />
                </div>
                <div className="truncate">
                  <div className="font-bold text-fg group-hover:text-primary truncate">Trưởng phòng IT</div>
                  <div className="text-[10px] text-muted font-mono truncate">mgr.it@...</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('huy.do@peopleinsight.vn')}
                className="p-2.5 rounded-xl bg-surface-2 hover:bg-surface border border-line hover:border-ink dark:hover:border-lime text-left transition flex items-center gap-2.5 group cursor-pointer shadow-xs active:translate-x-0.5 active:translate-y-0.5"
              >
                <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/30 text-fg border border-line font-bold text-xs flex items-center justify-center shrink-0">
                  <UserRound aria-hidden="true" className="h-4 w-4" />
                </div>
                <div className="truncate">
                  <div className="font-bold text-fg group-hover:text-primary truncate">Nhân viên (Employee)</div>
                  <div className="text-[10px] text-muted font-mono truncate">huy.do@...</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* =========================================================================
            CỘT PHẢI: PANEL NGHỆ THUẬT PEOPLEAI ĐỘC QUYỀN (HÌNH D2 - MASTER DESIGN)
            ========================================================================= */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#172554] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
          <BrandWallpaper variant="midnight" className="absolute inset-0 opacity-35" />
          <div className="relative z-10 space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-white">
              Thấu hiểu con người
            </h2>
            <p className="text-xl sm:text-2xl font-bold tracking-tight font-display text-[#818CF8]">
              Quản trị thông minh
            </p>
          </div>

          {/* Quả cầu PeopleAI trung tâm */}
          <div className="relative z-10 my-10 flex items-center justify-center">
            <div className="relative flex items-center justify-center">
              <div
                className="absolute w-52 h-52 rounded-full blur-2xl opacity-35"
                style={{ background: 'radial-gradient(circle, #635BFF 0%, transparent 70%)' }}
              />
              <PeopleAIOrb size="xl" state="idle" className="w-40 h-40 sm:w-44 sm:h-44" />
              {/* Ngôi sao AI 4 cánh phát sáng ở tâm */}
              <svg
                viewBox="0 0 64 64"
                className="w-16 h-16 text-white absolute pointer-events-none drop-shadow-[0_0_16px_rgba(255,255,255,0.8)]"
                fill="currentColor"
              >
                <path d="M32 6 L37.5 26.5 L58 32 L37.5 37.5 L32 58 L26.5 37.5 L6 32 L26.5 26.5 Z" />
              </svg>
            </div>
          </div>

          <div className="relative z-10 text-center text-xs sm:text-sm font-medium text-slate-300 tracking-wide">
            Nhân sự &nbsp;•&nbsp; Kết nối &nbsp;•&nbsp; Trí tuệ AI
          </div>
        </div>
      </div>

      {/* Modal Quên mật khẩu & Đặt lại mật khẩu */}
      <ForgotPasswordModal
        isOpen={isForgotOpen}
        initialEmail={forgotEmail}
        onClose={() => setIsForgotOpen(false)}
        onSuccess={(resetEmail, newPass) => {
          setEmail(resetEmail);
          setPassword(newPass);
          setErrorMsg(null);
        }}
      />
    </div>
  );
};

export default LoginPage;
