import { copyText } from '../components/common/usePublicLanguage';
/**
 * [Xác thực & Phiên] Màn hình đăng nhập hệ thống hỗ trợ tài khoản demo 1-click cho Hội đồng chấm và khôi phục mật khẩu.
 */
import { usePublicLanguage } from '../components/common/usePublicLanguage';
import { DeviceLogin } from '../components/auth/DeviceLogin';
import { BrandLogo } from '../components/common/BrandLogo';
import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePWAInstall } from '../context/PWAInstallContext';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { ForgotPasswordModal } from '../components/auth/ForgotPasswordModal';
import { PeopleAIPlanet } from '../components/common/PeopleAIPlanet';
import { BrandWallpaper } from '../components/common/BrandWallpaper';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Globe,
  CircleAlert,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated } = useAuth();
  const { isInstalled } = usePWAInstall();

  const { t, toggleLanguage } = usePublicLanguage();
  const demo = React.useRef<HTMLDialogElement>(null);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t('Chào buổi sáng', 'Good morning') : hour < 18 ? t('Chào buổi chiều', 'Good afternoon') : t('Chào buổi tối', 'Good evening');
  const [email, setEmail] = useState(() => localStorage.getItem('pi-remember') || '');
  const [recentAccounts,setRecentAccounts]=useState<string[]>(()=>{
    try {
      const values=JSON.parse(localStorage.getItem('pi-accounts')||'[]');
      return Array.isArray(values)?values.filter(v=>typeof v==='string').slice(0,3):[];
    } catch { return []; }
  });
  const [remember, setRemember] = useState(!!email);
  const [focus, setFocus] = useState<'idle' | 'email' | 'password'>('idle');
  const [factor, setFactor] = useState<string | null>(null);
  const [caps, setCaps] = useState(false);
  const [server, setServer] = useState<boolean | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const check = () => {
      if (!document.hidden) fetch('/api/health', { cache: 'no-store', signal: controller.signal })
        .then(response => setServer(response.ok)).catch(() => { if (!controller.signal.aborted) setServer(false); });
    };
    check();
    const timer = window.setInterval(check, 45000);
    window.addEventListener('online', check);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('online', check); };
  }, []);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => { window.removeEventListener('online', sync); window.removeEventListener('offline', sync); };
  }, []);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetLink, setResetLink] = useState(() => new URLSearchParams(location.hash.slice(1)));
  const [isForgotOpen, setIsForgotOpen] = useState(() => resetLink.has('reset'));
  const [forgotEmail, setForgotEmail] = useState(() => resetLink.get('email') || '');
  useEffect(() => {
    if (resetLink.has('reset')) history.replaceState(history.state, '', window.location.pathname);
  }, [resetLink]);
  const enterWorkspace = React.useCallback(() => window.location.replace('/'), []);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/';

  useEffect(() => {
    if (isAuthenticated && !isForgotOpen) {
      const timer = window.setTimeout(() => navigate(from, { replace: true }), 650);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, from, navigate, isForgotOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg(copyText("Vui lòng nhập đầy đủ Email và Mật khẩu.","Enter your email and password."));
      return;
    }

    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      await login(email.trim(), password, factor || undefined);
      if (remember) {
        localStorage.setItem('pi-remember', email.trim());
        localStorage.setItem('pi-accounts',JSON.stringify([email.trim(),...recentAccounts.filter(v=>v!==email.trim())].slice(0,3)));
      }
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { error?: string } } };
      if (error.response?.status === 428) setFactor('');
      setErrorMsg(error.response?.data?.error || copyText("Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.","Sign-in failed. Check your credentials."));
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <div onPointerMove={e => { if (e.pointerType === "mouse") e.currentTarget.style.setProperty("--look", (e.clientX / innerWidth - .5) * 25 + "deg"); }} data-period={hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"} className="pi-login min-h-screen bg-bg text-white flex flex-col justify-center items-center p-4 sm:p-6 lg:p-10 font-sans selection:bg-primary selection:text-white">
      {/* Container Chính Chia Đôi (Split-Screen) Phong cách Giấy & Mực Neobrutalism */}
      <div className="w-full max-w-5xl rounded-3xl overflow-hidden border border-line bg-surface shadow-md grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        {/* =========================================================================
            CỘT TRÁI: FORM ĐĂNG NHẬP GIẤY & MỰC (7 CỘT)
            ========================================================================= */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6 bg-surface">
          <div>
            {/* Header: Logo, Nút xem trang ngoài & Nút đổi Theme */}
            <div className="flex items-center justify-between gap-2 mb-8 pb-4 border-b border-line">
              <button
                type="button"
                className="flex items-center gap-3 rounded-xl text-left cursor-pointer group focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                onClick={() => { if (!isInstalled) navigate('/careers'); }}
                aria-label={isInstalled ? 'PeopleInsight AI' : copyText("PeopleInsight AI — quay lại trang giới thiệu","PeopleInsight AI — Back to careers")}
              >
                <div className="min-w-0">
                  <BrandLogo className="w-44 sm:w-52" />
                  <div className="hidden sm:block mt-1 text-[10px] text-muted font-medium tracking-wide">{t('Nền tảng Quản trị Nhân sự','HR management platform')}</div>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => navigate('/careers')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-fg hover:bg-surface-2 transition py-2 px-3 rounded-xl border border-line shadow-xs cursor-pointer active:translate-x-0.5 active:translate-y-0.5"
                    title={copyText("Xem trang giới thiệu","View careers")}
                  >
                    <Globe className="w-3.5 h-3.5 text-fg dark:text-lime" />
                    <span className="hidden sm:inline">{t('Trang giới thiệu','Careers')}</span>
                  </button>
                )}
                <button type="button" className="p-1 text-xs font-semibold text-fg" onClick={toggleLanguage}>{t('EN', 'VI')}</button><ThemeToggle />
              </div>
            </div>

            {/* Tiêu đề Đăng nhập */}
            <div className="mb-6 space-y-1">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-fg font-display">
                {greeting}!
              </h1>
              <p className="text-xs text-muted">
                {t('Đăng nhập để tiếp tục công việc của bạn.', 'Sign in to your workspace.')}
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
                <datalist id="pi-accounts">{recentAccounts.map(account=><option key={account} value={account}/>)}</datalist>
                <label htmlFor="login-email" className="block text-sm font-medium text-fg mb-1.5">
                  {t('Email doanh nghiệp', 'Work email')}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    list="pi-accounts" id="login-email" onFocus={() => setFocus("email")} onBlur={() => setFocus("idle")}
                    type="email"
                    required
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => { setErrorMsg(null); setEmail(e.target.value); setFactor(null); }}
                    aria-describedby={errorMsg ? 'login-error' : undefined}
                    placeholder="ceo@peopleinsight.vn"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-ink dark:focus:border-lime shadow-xs transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-sm font-medium text-fg">
                    {t('Mật khẩu', 'Password')}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setIsForgotOpen(true);
                    }}
                    className="text-xs text-muted hover:text-accent font-bold hover:underline cursor-pointer transition"
                  >
                    {t('Quên mật khẩu?', 'Forgot password?')}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password" onKeyDown={event => setCaps(event.getModifierState("CapsLock"))} onKeyUp={event => setCaps(event.getModifierState("CapsLock"))} onFocus={() => setFocus("password")} onBlur={() => setFocus("idle")}
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setErrorMsg(null); setPassword(e.target.value); }}
                    aria-describedby={errorMsg ? 'login-error' : undefined}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-3 rounded-xl border border-line bg-surface-2 text-sm text-fg placeholder:text-muted focus:outline-none focus:border-ink dark:focus:border-lime shadow-xs transition font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg transition p-1"
                    aria-label={showPassword ? copyText("Ẩn mật khẩu","Hide password") : copyText("Hiện mật khẩu","Show password")}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {factor !== null && <label className="block text-sm text-fg">{t("Authenticator hoặc mã dự phòng","Authenticator or recovery code")}
                <input className="app-input mt-2 w-full" required autoFocus autoComplete="one-time-code" pattern="[0-9]{6}|[a-f0-9]{20}" maxLength={20}
                  value={factor} onChange={e => setFactor(e.target.value.trim().toLowerCase())} />
              </label>}
              {caps && focus === 'password' && <p className="text-sm font-semibold text-primary" role="status">{t('Caps Lock đang bật', 'Caps Lock is on')}</p>}
              <label className="flex min-h-10 items-center gap-2 text-sm text-fg">
                <input type="checkbox" checked={remember} onChange={event => {
                  setRemember(event.target.checked);
                  if (!event.target.checked) {
                    localStorage.removeItem('pi-remember');
                    localStorage.removeItem('pi-accounts');
                    setRecentAccounts([]);
                  }
                }} />{t('Ghi nhớ email trên thiết bị này', 'Remember email on this device')}
              </label>
              <button
                type="submit"
                disabled={isSubmitting || isAuthenticated || !online}
                className="w-full py-3.5 px-4 rounded-xl bg-primary text-white border border-line font-black text-sm shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50 mt-3 cursor-pointer font-display"
              >
                {!online ? t('Mất kết nối', 'Offline') : isAuthenticated ? t('Đăng nhập thành công ✓', 'Signed in ✓') : isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-ink border-t-transparent rounded-full animate-spin" />
                    <span>{t('Đang xác thực…', 'Signing in…')}</span>
                  </>
                ) : (
                  <>
                    <span>{t('Đăng nhập', 'Sign in')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
            <div className="mt-4 text-center text-xs text-muted" role="status">{!online ? t('Ngoại tuyến', 'Offline') : server === false ? t('Chưa kết nối được máy chủ', 'Server unavailable') : server ? t('Đã kết nối máy chủ', 'Server connected') : ''}</div>
            <DeviceLogin key={email} email={email} onSuccess={enterWorkspace} />
          </div>

          {import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE === 'true' && <>
            <button className="text-sm font-semibold text-primary" onClick={() => demo.current?.showModal()}>{t('Trải nghiệm theo vai trò', 'Try a demo account')}</button>
            <dialog ref={demo} className="m-auto w-[min(90vw,440px)] rounded-2xl bg-surface p-6 text-fg backdrop:bg-black/40" aria-label={copyText("Tài khoản demo","Demo accounts")}>
              <button className="mb-3 text-sm" onClick={() => demo.current?.close()}>{copyText("Đóng","Close")}</button>
              {['ceo', 'hr', 'mgr.it', 'huy.do'].map((id, i) => <button key={id} className="block w-full rounded-xl p-3 text-left hover:bg-bg" onClick={() => {
                setEmail(id + '@peopleinsight.vn');
                setPassword(import.meta.env.VITE_DEMO_PASSWORD || '');
                setErrorMsg(null);
                demo.current?.close();
              }}>{['CEO', 'HR', 'IT Manager', 'Employee'][i]}</button>)}
            </dialog>
          </>}
        </div>

        {/* =========================================================================
            CỘT PHẢI: PANEL NGHỆ THUẬT PEOPLEAI ĐỘC QUYỀN (HÌNH D2 - MASTER DESIGN)
            ========================================================================= */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#172554] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
          <BrandWallpaper variant="midnight" className="absolute inset-0 opacity-15" />
          <div className="relative z-10 space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-white">
              {t('Thấu hiểu con người', 'Understand people')}
            </h2>
            <p className="text-xl sm:text-2xl font-bold tracking-tight font-display text-[#818CF8]">
              {t('Quản trị thông minh', 'Manage smarter')}
            </p>
          </div>

          <div className="relative z-10 my-5 flex items-center justify-center">
            <PeopleAIPlanet variant="login" state={!online ? 'offline' : isAuthenticated ? 'success' : isSubmitting ? 'thinking' : errorMsg ? 'error' : focus} />
          </div>

          <div className="relative z-10 text-center text-xs sm:text-sm font-medium text-slate-300 tracking-wide">
            {t('Nhân sự  •  Kết nối  •  Trí tuệ AI','People  •  Connection  •  AI')}
          </div>
        </div>
      </div>

      {/* Modal Quên mật khẩu & Đặt lại mật khẩu */}
      <ForgotPasswordModal
        isOpen={isForgotOpen}
        initialEmail={forgotEmail} resetToken={resetLink.get('reset') || ''}
        onClose={() => { setIsForgotOpen(false); setResetLink(new URLSearchParams()); }}
        onSuccess={(resetEmail) => {
          setEmail(resetEmail);
          setPassword('');
          setErrorMsg(null);
        }}
      />
    </div>
  );
};

export default LoginPage;
