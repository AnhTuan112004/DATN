/**
 * [Hệ thống cốt lõi] Bảng định tuyến toàn bộ ứng dụng: tách riêng web công khai (/careers, /newsroom) và ứng dụng nội bộ / PWA cài về.
 * @author nat
 */
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { SettingsPage } from './pages/SettingsPage';
import { RagKnowledgePage } from './pages/RagKnowledgePage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { NewsroomPage } from './pages/NewsroomPage';
import { EmployeeHubCmsPage } from './pages/EmployeeHubCmsPage';
import { PWAInstallProvider, usePWAInstall } from './context/PWAInstallContext';

// Tách mã nguồn theo từng trang bằng React.lazy để tăng tốc tải ban đầu
const UsersPage = lazy(() => import('./pages/UsersPage').then((m) => ({ default: m.UsersPage })));
const DepartmentsPage = lazy(() => import('./pages/DepartmentsPage').then((m) => ({ default: m.DepartmentsPage })));
const LocationsPage = lazy(() => import('./pages/LocationsPage').then((m) => ({ default: m.LocationsPage })));
const KioskPage = lazy(() => import('./pages/KioskPage').then((m) => ({ default: m.KioskPage })));
const LearningPage = lazy(() => import('./pages/LearningPage'));
const AttendancePage = lazy(() => import('./pages/AttendancePage').then((m) => ({ default: m.AttendancePage })));
const LeaveRequestsPage = lazy(() => import('./pages/LeaveRequestsPage').then((m) => ({ default: m.LeaveRequestsPage })));
const PayrollPage = lazy(() => import('./pages/PayrollPage').then((m) => ({ default: m.PayrollPage })));
const AttritionAnalyticsPage = lazy(() => import('./pages/AttritionAnalyticsPage').then((m) => ({ default: m.AttritionAnalyticsPage })));
const RecruitmentPage = lazy(() => import('./pages/RecruitmentPage').then((m) => ({ default: m.RecruitmentPage })));
const RecruitmentCmsPage = lazy(() => import('./pages/RecruitmentCmsPage').then((m) => ({ default: m.RecruitmentCmsPage })));
const CandidatePortalPage = lazy(() => import('./pages/CandidatePortalPage').then((m) => ({ default: m.CandidatePortalPage })));
const CareerTeamPage = lazy(() => import('./pages/CareerTeamPage'));
const CareerJobDetailPage = lazy(() => import('./pages/CareerJobDetailPage').then((m) => ({ default: m.CareerJobDetailPage })));

const RouteLoadingFallback: React.FC = () => (
  <div className="flex items-center justify-center min-h-[400px] w-full" role="status" aria-label="Đang tải trang">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)] animate-spin" />
      <span className="text-xs text-[var(--text-muted)] font-medium">Đang tải dữ liệu…</span>
    </div>
  </div>
);

/**
 * Điều hướng thông minh tại trang chủ:
 * - Nếu mở từ ứng dụng đã cài (PWA standalone) và chưa đăng nhập: chuyển thẳng tới /login.
 * - Nếu mở trên trình duyệt web thường và chưa đăng nhập: hiển thị Landing Page công khai.
 * - Nếu đã đăng nhập: hiển thị AppLayout và Bảng điều khiển nội bộ.
 */
const HomeOrLanding: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { isInstalled } = usePWAInstall();
  if (isLoading) return <RouteLoadingFallback />;
  if (!isAuthenticated) return isInstalled ? <Navigate to="/login" replace /> : <LandingPage />;
  return <AppLayout />;
};

/**
 * Chặn các trang web công khai bên ngoài khi người dùng đang mở trong ứng dụng đã cài (PWA):
 * ứng dụng cài về chỉ gồm màn hình Đăng nhập và hệ thống nội bộ.
 */
const ExternalWebOnly: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isInstalled } = usePWAInstall();
  const { isAuthenticated } = useAuth();
  if (isInstalled) return <Navigate to={isAuthenticated ? '/' : '/login'} replace />;
  return children;
};

// [nat] Component giao diện App (App)
export const App: React.FC = () => {
  return (
    <PWAInstallProvider>
    <BrowserRouter>
      <AuthProvider>
        <ErrorBoundary>
          <SocketProvider>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
              {/* 1. Public Routes: Chỉ hiển thị trên trình duyệt web bên ngoài (ẩn trong ứng dụng PWA cài về) */}
              <Route path="/careers" element={<ExternalWebOnly><LandingPage /></ExternalWebOnly>} />
              <Route path="/careers/teams/:teamId" element={<ExternalWebOnly><CareerTeamPage /></ExternalWebOnly>} />
              <Route path="/careers/:slug" element={<ExternalWebOnly><CareerJobDetailPage /></ExternalWebOnly>} />
              <Route path="/about" element={<ExternalWebOnly><Navigate to="/careers" replace /></ExternalWebOnly>} />
              <Route path="/landing" element={<ExternalWebOnly><Navigate to="/careers" replace /></ExternalWebOnly>} />
              <Route path="/newsroom" element={<ExternalWebOnly><NewsroomPage /></ExternalWebOnly>} />
              <Route path="/newsroom/:slug" element={<ExternalWebOnly><NewsroomPage /></ExternalWebOnly>} />
              <Route path="/candidate-portal" element={<ExternalWebOnly><CandidatePortalPage /></ExternalWebOnly>} />
              <Route path="/login" element={<LoginPage />} />

              {/* Kiosk chấm công FaceID */}
              <Route
                path="/kiosk"
                element={
                  <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                    <KioskPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* 2. Root Route: Landing Page cho khách / AppLayout cho nhân viên */}
              <Route path="/" element={<HomeOrLanding />}>
                <Route index element={<DashboardPage />} />

                {/* Quản lý Nhân sự */}
                <Route
                  path="users"
                  element={
                  <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER', 'MANAGER']} allowedPermissions={['USER_READ_SCOPED']}>
                      <UsersPage />
                    </ProtectedRoute>
                  }
                />

                {/* Cây phòng ban */}
                <Route path="departments" element={<DepartmentsPage />} />

                {/* Cấu hình GPS Geofencing */}
                <Route
                  path="locations"
                  element={
                  <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                      <LocationsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Chấm công GPS Geofencing di động */}
                <Route path="learning" element={<LearningPage />} />
                <Route path="attendance" element={<AttendancePage />} />

                {/* Đơn từ & Phê duyệt 2 cấp */}
                <Route path="leave-requests" element={<LeaveRequestsPage />} />
                <Route path="leave" element={<Navigate to="/leave-requests" replace />} />

                {/* Bảng lương 2026 */}
                <Route path="payrolls" element={<PayrollPage />} />
                <Route path="payroll" element={<Navigate to="/payrolls" replace />} />

                {/* Dự báo thôi việc ML (Tuần 7) */}
                <Route
                  path="retention"
                  element={
                  <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                      <AttritionAnalyticsPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="analytics/attrition" element={<Navigate to="/retention" replace />} />

                {/* Tuyển dụng & Quản lý hồ sơ ứng viên (CEO & HR Manager) */}
                <Route
                  path="recruitment"
                  element={
                    <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']} allowedPermissions={['RECRUITMENT_READ']}>
                      <RecruitmentPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruitment-cms"
                  element={
                    <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']} allowedPermissions={['RECRUITMENT_MANAGE']}>
                      <RecruitmentCmsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="employee-hub-cms"
                  element={
                    <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                      <EmployeeHubCmsPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="jobs" element={<Navigate to="/recruitment" replace />} />

                {/* Quản trị hệ thống: Cấu hình tham số, Kho tri thức AI (RAG) & Nhật ký kiểm toán */}
                <Route
                  path="settings"
                  element={
                    <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                      <SettingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="rag-knowledge"
                  element={
                    <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                      <RagKnowledgePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="audit-logs"
                  element={
                  <ProtectedRoute allowedRoles={['CEO']} allowedPermissions={['AUDIT_READ']}>
                      <AuditLogsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="design-system"
                  element={
                    <ProtectedRoute allowedRoles={['CEO', 'HR_MANAGER']}>
                      <DesignSystemPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Điều hướng dự phòng khi đường dẫn không tồn tại */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </SocketProvider>
      </ErrorBoundary>
    </AuthProvider>
    </BrowserRouter>
    </PWAInstallProvider>
  );
};

export default App;
