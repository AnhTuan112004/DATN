/**
 * [Bố cục Hệ thống] Khung giao diện chính của khu vực nội bộ gồm thanh điều hướng trái (Sidebar), thanh trên cùng, thông báo và hộp thoại tài khoản.
 * @author nat
 */
import { AccountSecurity } from '../auth/AccountSecurity';
/**
 * [Giao diện dùng chung] Khung giao diện chính của hệ thống nội bộ gồm thanh menu bên trái (Sidebar), thanh trên cùng, thông báo và Trợ lý AI nổi.
 */
import { BrandLogo } from '../common/BrandLogo';
import React, { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Calculator,
  ChevronDown,
  Clock,
  GraduationCap,
  FileText,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MoreHorizontal,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  ScanFace,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  TrendingDown,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { usePWAInstall } from '../../context/PWAInstallContext';
import { Permission, Role } from '../../types/auth';
import { UserItem } from '../../types/user';
import { usersApi } from '../../api/users';
import { UserDetailModal } from '../users/UserDetailModal';
import { AvatarUploadModal } from '../users/AvatarUploadModal';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { NotificationBell } from '../notifications/NotificationBell';
import { ChatWidget } from '../chat/ChatWidget';
import { CommandPalette } from '../common/CommandPalette';
import { ThemeToggle } from '../common/ThemeToggle';
import { ErrorBoundary } from '../common/ErrorBoundary';

interface NavItem {
  name: string;
  employeeName?: string; // Nhãn riêng cho nhân viên / quản lý không xem lương toàn công ty
  path: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles?: Role[];
  permissions?: Permission[];
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'TỔNG QUAN',
    items: [
      { name: 'Bảng điều khiển', path: '/', icon: LayoutDashboard },
    ],
  },
  {
    label: 'NHÂN SỰ & TỔ CHỨC',
    items: [
      { name: 'Hồ sơ nhân sự', path: '/users', icon: Users, roles: ['CEO', 'HR_MANAGER', 'MANAGER'], permissions: ['USER_READ_SCOPED'] },
      { name: 'Phòng ban', path: '/departments', icon: Building2 },
      { name: 'Tuyển dụng AI', path: '/recruitment', icon: BriefcaseBusiness, roles: ['CEO', 'HR_MANAGER'], permissions: ['RECRUITMENT_READ'] },
      { name: 'Nội dung Web & Tin tức', path: '/recruitment-cms', icon: Newspaper, roles: ['CEO', 'HR_MANAGER'], permissions: ['RECRUITMENT_MANAGE'] },
      { name: 'Nội dung Cổng nhân viên', path: '/employee-hub-cms', icon: CalendarDays, roles: ['CEO', 'HR_MANAGER'] },
    ],
  },
  {
    label: 'CHẤM CÔNG & ĐƠN TỪ',
    items: [
      { name: 'Chấm công', path: '/attendance', icon: Clock },
      { name: 'Đào tạo', path: '/learning', icon: GraduationCap },
      { name: 'Đơn từ', path: '/leave-requests', icon: FileText },
      { name: 'Địa điểm GPS', path: '/locations', icon: MapPin, roles: ['CEO', 'HR_MANAGER'] },
      { name: 'Kiosk FaceID', path: '/kiosk', icon: ScanFace, roles: ['CEO', 'HR_MANAGER'] },
    ],
  },
  {
    label: 'TÀI CHÍNH & PHÂN TÍCH',
    items: [
      { name: 'Bảng lương 2026', employeeName: 'Phiếu lương của tôi', path: '/payrolls', icon: Calculator },
      { name: 'Dự báo thôi việc', path: '/retention', icon: TrendingDown, roles: ['CEO', 'HR_MANAGER'] },
    ],
  },
  {
    label: 'QUẢN TRỊ HỆ THỐNG',
    items: [
      { name: 'Cấu hình Tham số', path: '/settings', icon: SlidersHorizontal, roles: ['CEO', 'HR_MANAGER'] },
      { name: 'Kho Tri thức AI (RAG)', path: '/rag-knowledge', icon: BookOpen, roles: ['CEO', 'HR_MANAGER'] },
      { name: 'Nhật ký Kiểm toán', path: '/audit-logs', icon: ShieldCheck, roles: ['CEO'], permissions: ['AUDIT_READ'] },
    ],
  },
];

const ROLE_META: Record<Role, { label: string; badgeClass: string }> = {
  CEO: {
    label: 'Tổng Giám Đốc',
    badgeClass: 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
  },
  HR_MANAGER: {
    label: 'Nhân Sự (HR)',
    badgeClass: 'bg-blue-50 dark:bg-blue-950/40 text-primary border-blue-200 dark:border-blue-800',
  },
  MANAGER: {
    label: 'Trưởng Phòng',
    badgeClass: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  EMPLOYEE: {
    label: 'Nhân Viên',
    badgeClass: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
};

const pageTitleMap: Record<string, string> = {
  '/': 'Bảng điều khiển',
  '/users': 'Hồ sơ nhân sự',
  '/departments': 'Cơ cấu phòng ban',
  '/locations': 'Địa điểm chấm công',
  '/learning': 'Đào tạo',
  '/attendance': 'Nhật ký chấm công',
  '/kiosk': 'Kiosk khuôn mặt',
  '/leave-requests': 'Quản lý đơn từ',
  '/payrolls': 'Bảng lương 2026',
  '/retention': 'Dự báo thôi việc',
  '/recruitment': 'Tuyển dụng',
  '/recruitment-cms': 'Nội dung Web & Tin tức',
  '/employee-hub-cms': 'Nội dung Cổng nhân viên',
  '/settings': 'Cấu hình tham số',
  '/rag-knowledge': 'Kho tri thức AI (RAG)',
  '/audit-logs': 'Nhật ký kiểm toán',
  '/design-system': 'Giao diện & tài nguyên',
};

// [nat] Component giao diện AppLayout (App bố cục trang)
export const AppLayout: React.FC = () => {
  const swipe = useRef<{x:number; y:number} | null>(null);
  const [compact, setCompact] = useState(() => localStorage.getItem('pi-compact') === '1');
  const [securityOpen, setSecurityOpen] = useState(false);
  const { user, refreshUser, logout, hasRole, hasPermission } = useAuth();
  const { isInstalled } = usePWAInstall();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pi_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pi_sidebar_collapsed', next ? '1' : '0');
      } catch {}
      return next;
    });
  };
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [selfDetailModalOpen, setSelfDetailModalOpen] = useState(false);
  const [selfFullProfile, setSelfFullProfile] = useState<UserItem | null>(null);
  const [selfAvatarModalOpen, setSelfAvatarModalOpen] = useState(false);

  useEffect(() => {
    if (!selfDetailModalOpen || !user?._id) return;
    let active = true;
    usersApi.getUserById(user._id)
      .then((res) => { if (active && res?.data) setSelfFullProfile(res.data); })
      .catch(() => {});
    return () => { active = false; };
  }, [selfDetailModalOpen, user?._id]);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const mobileMoreTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMoreCloseRef = useRef<HTMLButtonElement>(null);

  // Phím tắt Ctrl+K để mở Command Palette
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Lọc từng nhóm menu theo quyền hạn thực tế của tài khoản
  const filteredGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => (!item.roles || hasRole(item.roles)) || item.permissions?.some(hasPermission)),
    }))
    .filter((group) => group.items.length > 0);

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    mobileMoreCloseRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMoreOpen(false);
        requestAnimationFrame(() => mobileMoreTriggerRef.current?.focus());
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileMoreOpen]);

  const closeMobileMore = () => {
    setMobileMoreOpen(false);
    requestAnimationFrame(() => mobileMoreTriggerRef.current?.focus());
  };

  const isPersonalPayrollOnly = !hasPermission('PAYROLL_READ');
  const roleMeta = user?.role ? ROLE_META[user.role] : ROLE_META.EMPLOYEE;
  const currentTitle =
    location.pathname === '/payrolls' && isPersonalPayrollOnly
      ? 'Phiếu lương của tôi'
      : pageTitleMap[location.pathname] || 'Trang quản trị';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-dvh bg-bg text-fg flex">
      {/* Backdrop di động */}
      {sidebarOpen && (
        <button
          aria-label="Đóng menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-line bg-surface transition-all duration-200 md:static md:translate-x-0 ${
          sidebarCollapsed ? 'w-64 md:w-[74px]' : 'w-64'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className={`h-16 border-b border-line flex items-center justify-between ${sidebarCollapsed ? 'px-3.5 md:justify-center' : 'px-5'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            {sidebarCollapsed ? <img src="/images/px18/brand-logos/logo-mark-color.svg" alt="PeopleInsight AI" width="36" height="36" loading="lazy" decoding="async" className="h-9 w-9 shrink-0 object-contain" /> : <BrandLogo className="w-40" />}
          </div>
          <button
            onClick={toggleSidebarCollapse}
            aria-label={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            title={sidebarCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            className="hidden md:inline-flex p-1.5 rounded-lg text-muted hover:text-fg hover:bg-surface-2 transition-colors cursor-pointer"
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            aria-label="Đóng menu"
            className="p-1 md:hidden text-fg"
          >
            <X className="w-5 h-5" strokeWidth={2} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
          {filteredGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-3 pb-1 text-[10px] font-mono font-bold tracking-wider text-muted/80 uppercase">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path;
                const label = isPersonalPayrollOnly && item.employeeName ? item.employeeName : item.name;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    title={sidebarCollapsed ? label : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-xl transition-all ${
                      sidebarCollapsed ? 'md:justify-center md:px-2' : ''
                    } ${
                      active
                        ? 'bg-primary/10 text-primary font-semibold'
                        : 'text-muted hover:bg-surface-2 hover:text-fg'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-primary' : 'text-muted'}`} strokeWidth={active ? 2.2 : 1.8} />
                    {!sidebarCollapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {!isInstalled && (
          <div className="px-3 py-2 border-t border-line">
            <NavLink
              to="/careers"
              title={sidebarCollapsed ? 'Cổng thông tin ngoài' : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-muted hover:bg-surface-2 hover:text-fg transition-colors ${
                sidebarCollapsed ? 'md:justify-center md:px-2' : ''
              }`}
            >
              <Globe className="w-4 h-4 text-emerald-600 shrink-0" strokeWidth={1.8} />
              {!sidebarCollapsed && <span>Cổng thông tin ngoài</span>}
            </NavLink>
          </div>
        )}

        <div className={`px-4 py-3 border-t border-line flex items-center ${sidebarCollapsed ? 'md:justify-center md:px-2' : 'justify-between gap-2'}`}>
          {!sidebarCollapsed && <span className="text-[11px] font-medium text-muted truncate">PeopleInsight AI</span>}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${roleMeta.badgeClass}`}>
            {sidebarCollapsed ? roleMeta.label.slice(0, 3) : roleMeta.label}
          </span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-bg">
        {/* Header */}
        <header className="h-16 px-4 sm:px-6 border-b border-line bg-surface flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu"
              className="p-2 md:hidden text-fg"
            >
              <Menu className="w-5 h-5" strokeWidth={2} />
            </button>

            {/* Breadcrumb thật theo trang hiện tại */}
            <nav aria-label="Đường dẫn trang" className="hidden sm:flex items-center gap-1.5 text-xs text-muted font-medium">
              <span>HỆ THỐNG</span>
              <span>/</span>
              <span className="font-semibold text-fg truncate max-w-[200px] uppercase">
                {currentTitle}
              </span>
            </nav>
          </div>

          {/* Ô tìm kiếm nhanh mở Command Palette (Ctrl+K) */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Mở bảng lệnh"
            className="relative hidden lg:flex items-center text-left"
          >
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="w-56 2xl:w-72 pl-9 pr-14 py-1.5 text-xs rounded-lg border border-line bg-surface-2 text-muted hover:border-primary transition cursor-pointer font-normal">
              Tìm nhân viên, đơn từ...
            </div>
            <kbd className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-white font-mono font-bold bg-primary border border-line px-1.5 py-0.5 rounded pointer-events-none">
              Ctrl K
            </kbd>
          </button>

          {/* Công cụ bên phải Header */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Nút chuyển theme Sáng / Tối */}
            <ChatWidget key={user?._id} />
            <ThemeToggle />

            {/* Chuông thông báo */}
            <NotificationBell />

            {/* Menu người dùng */}
            <div className="relative">
              <button
                aria-label="Menu tài khoản" aria-expanded={userDropdownOpen}
                onClick={() => setUserDropdownOpen((open) => !open)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-surface-2 transition-colors border border-transparent hover:border-line cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-primary text-white border border-line shadow-sm flex items-center justify-center text-xs font-display font-extrabold overflow-hidden shrink-0">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                  ) : (
                    user?.fullName?.charAt(0) || 'U'
                  )}
                </div>
                <div className="hidden lg:flex flex-col items-start text-left">
                  <span className="max-w-44 truncate text-xs font-bold text-fg leading-tight">
                    {user?.fullName}
                  </span>
                  <span className="text-[10px] font-medium text-muted leading-tight">
                    {roleMeta.label}
                  </span>
                </div>
                <ChevronDown className="w-4 h-4 text-muted" strokeWidth={2} />
              </button>

              {userDropdownOpen && (
                <>
                  <button
                    aria-label="Đóng menu tài khoản"
                    className="fixed inset-0 z-40"
                    onClick={() => setUserDropdownOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-60 rounded-2xl bg-surface border border-line shadow-sm py-1.5 animate-fadeIn">
                    <div className="px-3.5 py-2.5 border-b border-line/20">
                      <p className="text-sm font-bold text-fg truncate">{user?.fullName}</p>
                      <p className="mt-0.5 text-xs text-muted truncate font-mono">{user?.email}</p>
                    </div>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        setSelfDetailModalOpen(true);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-2 text-left text-xs font-bold text-fg hover:bg-surface-2 transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4 text-primary" strokeWidth={2} />
                      Hồ sơ cá nhân
                    </button>
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        setChangePasswordModalOpen(true);
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-2 text-left text-xs font-bold text-fg hover:bg-surface-2 transition-colors cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-accent" strokeWidth={2} />
                      Đổi mật khẩu
                    </button>
                    <button type="button" className="flex min-h-11 w-full items-center gap-2 px-3.5 py-2.5 text-left text-xs font-bold hover:bg-surface-2 transition-colors" aria-pressed={compact}
                      onClick={()=>setCompact(current=>{const next=!current;localStorage.setItem('pi-compact',next?'1':'0');return next;})}>
                      <SlidersHorizontal className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                      <span className="flex-1">Bố cục gọn</span>
                      <span className="text-[10px] font-medium text-muted">{compact ? 'Đang bật' : 'Đang tắt'}</span>
                      <span aria-hidden="true" className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${compact?'bg-primary':'bg-line'}`}>
                        <span className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${compact?'translate-x-4':'translate-x-0'}`} />
                      </span>
                    </button>
                    <button className="flex w-full items-center gap-2 px-3.5 py-2.5 text-xs font-bold hover:bg-surface-2 transition-colors" onClick={() => { setUserDropdownOpen(false); setSecurityOpen(true); }}><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />Bảo mật tài khoản</button>
                    <div className="my-1 border-t border-line/20" />
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center gap-2 text-left text-xs font-bold text-status-rose hover:bg-surface-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" strokeWidth={2} />
                      Đăng xuất
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Nội dung trang */}
        <main data-workspace data-density={compact?'compact':'comfortable'}
          onTouchStart={event=>{
            const touch = event.touches[0];
            swipe.current = event.touches.length===1 && touch.clientX>28 && touch.clientX<innerWidth-28 &&
              !(event.target as HTMLElement).closest('input,textarea,select,table,button,a,dialog,[role=dialog],[contenteditable],canvas,[class*=overflow-x]') ?
              {x:touch.clientX,y:touch.clientY}:null;
          }}
          onTouchEnd={event=>{
            const start = swipe.current; swipe.current = null;
            if (!start || innerWidth>=768 || mobileMoreOpen || document.querySelector('dialog[open],[role=dialog],form:focus-within')) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX-start.x;
            const tabs=['/','/attendance','/leave-requests'];
            const active=tabs.indexOf(location.pathname);
            const next=tabs[active+(dx<0?1:-1)];
            if (active>=0 && next && Math.abs(dx)>120 && Math.abs(touch.clientY-start.y)<28 && !document.querySelector('[data-workspace] form')) navigate(next);
          }}
          className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-32 sm:pb-32 md:pb-24 bg-bg text-fg">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>

        {/* Điều hướng nhanh một tay theo vai trò; các route đầy đủ nằm trong bảng mở rộng. */}
        {user && (
          <nav data-ui="mobile-bottom-navigation" aria-label="Điều hướng nhanh trên điện thoại" className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] grid grid-cols-4 gap-1">
            {[
              { label: 'Trang chủ', path: '/', icon: LayoutDashboard },
              { label: 'Chấm công', path: '/attendance', icon: Clock },
              { label: 'Đơn từ', path: '/leave-requests', icon: FileText },
            ].map((item) => {
              const Icon = item.icon;
              const active = item.path === '/' ? location.pathname === '/' : location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex min-h-12 flex-col items-center justify-center rounded-xl text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                    active ? 'text-primary bg-primary/10' : 'text-muted'
                  }`}
                >
                  <Icon className="w-5 h-5 mb-0.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <button
              type="button"
              ref={mobileMoreTriggerRef}
              aria-expanded={mobileMoreOpen}
              aria-controls="mobile-more-sheet"
              onClick={() => setMobileMoreOpen(true)}
              className={`flex min-h-12 flex-col items-center justify-center rounded-xl text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${mobileMoreOpen ? 'bg-primary/10 text-primary' : 'text-muted hover:text-fg'}`}
            >
              <MoreHorizontal className="w-5 h-5 mb-0.5" />
              <span>Mở rộng</span>
            </button>
          </nav>
        )}
      </div>

      {mobileMoreOpen && user && <>
        <button type="button" aria-label="Đóng bảng điều hướng mở rộng" onClick={closeMobileMore} className="fixed inset-0 z-[60] bg-black/45 md:hidden" />
        <section data-ui="mobile-navigation-sheet" id="mobile-more-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-more-title" onKeyDown={(event) => {
          if (event.key !== 'Tab') return;
          const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),[tabindex]:not([tabindex="-1"])')).filter((element) => element.offsetParent !== null);
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }} className="fixed inset-x-0 bottom-0 z-[61] max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] text-fg md:hidden">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
          <div className="flex items-start justify-between gap-3">
            <div><h2 id="mobile-more-title" className="text-lg font-semibold">Không gian {ROLE_META[user.role].label}</h2><p className="mt-1 text-sm text-muted">Các phân hệ và công cụ trong quyền truy cập của bạn.</p></div>
            <button ref={mobileMoreCloseRef} type="button" aria-label="Đóng" onClick={closeMobileMore} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-fg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><X size={19} /></button>
          </div>
          <nav aria-label="Tất cả phân hệ" className="mt-4 space-y-5">
            {filteredGroups.map((group) => <section key={group.label} aria-label={group.label}>
              <h3 className="mb-2 px-1 text-xs font-semibold text-muted">{group.label}</h3>
              <div className="grid grid-cols-2 gap-2">{group.items.map((item) => {
                const Icon = item.icon;
                const label = isPersonalPayrollOnly && item.employeeName ? item.employeeName : item.name;
                const active = location.pathname === item.path || (item.path !== '/' && location.pathname.startsWith(`${item.path}/`));
                return <NavLink key={item.path} to={item.path} onClick={() => setMobileMoreOpen(false)} className={`flex min-h-12 items-center gap-2 rounded-xl px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${active ? 'bg-primary/10 text-primary' : 'bg-surface-2 text-fg hover:bg-line/50'}`}><Icon className="h-4 w-4 shrink-0" /><span className="min-w-0 truncate">{label}</span></NavLink>;
              })}</div>
            </section>)}
          </nav>
          <button type="button" onClick={() => { setMobileMoreOpen(false); setSelfDetailModalOpen(true); }} className="mt-5 flex min-h-12 w-full items-center gap-2 rounded-xl bg-surface-2 px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><User className="h-4 w-4" />Hồ sơ cá nhân</button>
        </section>
      </>}

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onOpenUserDetail={() => {
          setSelfDetailModalOpen(true);
        }}
        onOpenCreateLeave={() => navigate('/leave-requests')}
      />

      {/* Modal chi tiết & đổi avatar cá nhân */}
      {selfDetailModalOpen && user && (
        <UserDetailModal
          user={(selfFullProfile && selfFullProfile._id === user._id ? selfFullProfile : user) as any}
          isOpen
          onClose={() => setSelfDetailModalOpen(false)}
          onUserUpdated={async (updated) => {
            if (updated) setSelfFullProfile(updated);
            await refreshUser?.();
          }}
          onOpenAvatarUpload={() => {
            setSelfDetailModalOpen(false);
            setSelfAvatarModalOpen(true);
          }}
        />
      )}
      {selfAvatarModalOpen && user && (
        <AvatarUploadModal
          user={user as any}
          isOpen
          onClose={() => {
            setSelfAvatarModalOpen(false);
            setSelfDetailModalOpen(true);
          }}
          onSuccess={async () => {
            await refreshUser?.();
            setSelfAvatarModalOpen(false);
            setSelfDetailModalOpen(true);
          }}
        />
      )}

      {/* Modal Đổi Mật Khẩu */}
      {securityOpen && <AccountSecurity close={() => setSecurityOpen(false)} />}
      <ChangePasswordModal
        isOpen={changePasswordModalOpen}
        onClose={() => setChangePasswordModalOpen(false)}
      />


    </div>
  );
};

export default AppLayout;
