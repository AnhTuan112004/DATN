/**
 * [Bảng điều khiển] Trang tổng quan nội bộ hiển thị chỉ số nhân sự, chấm công nhanh, tóm tắt AI Executive Briefing và sự kiện công ty.
 * @author nat
 */
import { CompanyReport } from '../components/CompanyReport';
/**
 * [Tổng quan & Điều hành] Bảng điều khiển chính (/) hiển thị KPI tổng quan theo vai trò, biểu đồ chuyên cần, đơn chờ duyệt và sự kiện nội bộ.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, Bell, BriefcaseBusiness, CalendarDays, Check,
  CheckCircle2, Clock3, FileText, LockKeyhole, Presentation, ShieldCheck,
  Users, X, SlidersHorizontal, ArrowDown, ArrowUp, Star, GraduationCap,
  Minimize2, RefreshCw, Sparkles,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { attendanceApi } from '../api/attendance';
import { leaveApi } from '../api/leave';
import { getNotificationsApi } from '../api/notification';
import { payrollApi } from '../api/payroll';
import { usersApi } from '../api/users';
import { LearningList } from '../components/common/LearningList';
import { companiesApi } from '../api/companies';
import { getAttritionOverviewSummary, type AttritionSummary } from '../api/analytics';
import { recruitmentApi } from '../api/recruitment';
import { sendChatMessage } from '../api/ai';
import { PeopleAIOrb } from '../components/common/PeopleAIOrb';
import { MarkdownRenderer } from '../components/chat/MarkdownRenderer';
import { BrandWallpaper } from '../components/common/BrandWallpaper';
import { OnboardingArtwork } from '../components/common/OnboardingArtwork';
import type { AttendanceHistoryItem, TodayAttendanceData } from '../types/attendance';
import type { LeaveRequest } from '../types/leave';
import type { NotificationItem } from '../types/notification';
import type { PayrollRecord } from '../types/payroll';
import type { EmployeeHubData } from '../api/companies';

type DashboardData = {
  pendingRequests: LeaveRequest[];
  pendingTotal: number;
  myRequests: LeaveRequest[];
  notifications: NotificationItem[];
  unreadCount: number;
  attendance: TodayAttendanceData | null;
  attendanceHistory: AttendanceHistoryItem[];
  activeEmployees: number | null;
  payroll: PayrollRecord[] | null;
  employeeHub: EmployeeHubData | null;
  companyAttendanceSummary: { date: string; activeEmployees: number; checkedIn: number; checkedOut: number; late: number; withoutCheckInRecord: number } | null;
  payrollSummary: { totalGross: number; totalNet: number; totalPit: number; totalInsurance: number; isLocked: boolean } | null;
  recruitmentSummary: { openPositions: number; activeApplications: number; scheduledInterviews: number } | null;
};

const emptyData: DashboardData = {
  pendingRequests: [], pendingTotal: 0, myRequests: [], notifications: [],
  unreadCount: 0, attendance: null, attendanceHistory: [], activeEmployees: null, payroll: null, employeeHub: null,
  companyAttendanceSummary: null, payrollSummary: null, recruitmentSummary: null,
};

const DEFAULT_VISIBLE_WIDGETS = { employeeHub: true, payroll: true, notifications: true, assistant: true, shortcuts: true, attendanceChart: true };
const DEFAULT_WIDGET_ORDER = ['employeeHub', 'payroll', 'notifications', 'assistant', 'shortcuts'];
const WIDGET_IDS = Object.keys(DEFAULT_VISIBLE_WIDGETS) as Array<keyof typeof DEFAULT_VISIBLE_WIDGETS>;

const requestTypeLabel: Record<LeaveRequest['type'], string> = {
  ANNUAL: 'Nghỉ phép năm', SICK: 'Nghỉ ốm', OT: 'Làm thêm giờ',
  WFH: 'Làm việc từ xa', FORGOT_CHECKIN: 'Giải trình chấm công', CUSTOM: 'Đơn khác',
};

const requestStatusLabel: Record<LeaveRequest['status'], string> = {
  PENDING: 'Chờ quản lý duyệt', MANAGER_APPROVED: 'Chờ HR duyệt',
  HR_APPROVED: 'Đã phê duyệt', REJECTED: 'Đã từ chối', CANCELLED: 'Đã hủy',
};

const currentPeriod = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const formatShortDate = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString('vi-VN', {
  weekday: 'short', day: 'numeric',
});

const formatTime = (date?: string | null) => date
  ? new Date(date).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
  : '—';

const formatRelativeDate = (date: string) => new Date(date).toLocaleString('vi-VN', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

const formatMoney = (amount: number) => `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount)} đ`;

// Ẩn tên phòng ban và người phụ trách khi chiếu briefing, nhưng giữ nguyên phần tổng hợp.
const redactExecutiveRoster = (markdown: string) => {
  const lines = markdown.split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => line.includes('| Phòng ban |'));
  if (headerIndex < 0) return markdown;
  let endIndex = headerIndex;
  while (endIndex < lines.length && lines[endIndex].trimStart().startsWith('|')) endIndex += 1;
  const departmentCount = Math.max(0, endIndex - headerIndex - 2);
  lines.splice(headerIndex, endIndex - headerIndex, `> Danh sách tên phòng ban và người phụ trách được ẩn ở chế độ trình chiếu (${departmentCount} phòng ban).`);
  return lines.join('\n');
};

// [nat] Component giao diện DashboardPage (bảng điều khiển trang giao diện)
export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isCEO = user?.role === 'CEO';
  const isHR = user?.role === 'HR_MANAGER';
  const isManager = user?.role === 'MANAGER';
  const canManage = isCEO || isHR || isManager;
  const canViewCompany = isCEO || isHR;
  const period = useMemo(currentPeriod, []);

  const [data, setData] = useState<DashboardData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [pendingActionId, setPendingActionId] = useState('');
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);
  const [executiveMode, setExecutiveMode] = useState(false);
  const [dataUpdatedAt, setDataUpdatedAt] = useState<Date | null>(null);
  const [executiveBriefing, setExecutiveBriefing] = useState('');
  const [executiveBriefingLoading, setExecutiveBriefingLoading] = useState(false);
  const [executiveBriefingError, setExecutiveBriefingError] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [showWidgetSettings, setShowWidgetSettings] = useState(false);
  const [workspacePreferencesLoadedFor, setWorkspacePreferencesLoadedFor] = useState('');
  const [workspaceSaveStatus, setWorkspaceSaveStatus] = useState<'LOADING' | 'SAVING' | 'SYNCED' | 'LOCAL'>('LOADING');
  const [visibleWidgets, setVisibleWidgets] = useState(DEFAULT_VISIBLE_WIDGETS);
  const [widgetOrder, setWidgetOrder] = useState(DEFAULT_WIDGET_ORDER);
  const [density, setDensity] = useState<'COMFORTABLE' | 'COMPACT'>('COMFORTABLE');
  const [favoriteShortcuts, setFavoriteShortcuts] = useState<string[]>([]);
  const [feedbackCategory, setFeedbackCategory] = useState<'IDEA' | 'WORKPLACE' | 'OTHER'>('IDEA');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState('');
  const [surveySelections, setSurveySelections] = useState<Record<string, string>>({});
  const [surveySendingId, setSurveySendingId] = useState('');
  const [surveyNotice, setSurveyNotice] = useState('');
  const [attritionSummary, setAttritionSummary] = useState<{ summary: AttritionSummary; disclaimer: string } | null>(null);
  const [attritionSummaryLoading, setAttritionSummaryLoading] = useState(false);
  const [attritionSummaryError, setAttritionSummaryError] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Chỉ CEO tải dự báo nghỉ việc; khi đổi vai trò, xóa bản tóm tắt khỏi giao diện.
  useEffect(() => {
    if (!isCEO) {
      setAttritionSummary(null);
      return;
    }
    let cancelled = false;
    setAttritionSummaryLoading(true);
    setAttritionSummaryError(false);
    getAttritionOverviewSummary()
      .then((result) => { if (!cancelled) setAttritionSummary(result); })
      .catch(() => { if (!cancelled) setAttritionSummaryError(true); })
      .finally(() => { if (!cancelled) setAttritionSummaryLoading(false); });
    return () => { cancelled = true; };
  }, [isCEO]);

  // Đọc cấu hình cá nhân đã đồng bộ; nếu mạng lỗi thì phục hồi từ bản lưu trên trình duyệt.
  useEffect(() => {
    if (!user?._id) return;
    let cancelled = false;
    setWorkspacePreferencesLoadedFor('');
    const applyPreferences = (preferences: { density?: 'COMFORTABLE' | 'COMPACT'; visibleWidgets?: string[]; widgetOrder?: string[]; favoriteShortcuts?: string[] }, source: 'SYNCED' | 'LOCAL') => {
      if (cancelled) return;
      const visible = new Set(preferences.visibleWidgets || Object.keys(DEFAULT_VISIBLE_WIDGETS));
      setVisibleWidgets(Object.fromEntries(WIDGET_IDS.map((id) => [id, visible.has(id)])) as typeof DEFAULT_VISIBLE_WIDGETS);
      const order = [...new Set((preferences.widgetOrder || []).filter((id): id is string => DEFAULT_WIDGET_ORDER.includes(id)))];
      setWidgetOrder([...order, ...DEFAULT_WIDGET_ORDER.filter((id) => !order.includes(id))]);
      setDensity(preferences.density === 'COMPACT' ? 'COMPACT' : 'COMFORTABLE');
      setFavoriteShortcuts((preferences.favoriteShortcuts || []).slice(0, 7));
      setWorkspaceSaveStatus(source);
      setWorkspacePreferencesLoadedFor(user._id);
    };
    usersApi.getWorkspacePreferences().then((preferences) => {
      try {
        const local = localStorage.getItem(`peopleinsight-dashboard:${user._id}`);
        const localPreferences = local ? JSON.parse(local) : null;
        if (localPreferences?.syncPending === true) applyPreferences(localPreferences, 'LOCAL');
        else applyPreferences(preferences, 'SYNCED');
      } catch { applyPreferences(preferences, 'SYNCED'); }
    }).catch(() => {
      try {
        const saved = localStorage.getItem(`peopleinsight-dashboard:${user._id}`);
        if (saved) applyPreferences(JSON.parse(saved), 'LOCAL');
        else applyPreferences({}, 'LOCAL');
      } catch { applyPreferences({}, 'LOCAL'); }
    });
    return () => { cancelled = true; };
  }, [user?._id]);

  // Lưu tức thì ở máy người dùng, sau đó trì hoãn đồng bộ máy chủ để gộp các lần chỉnh liên tiếp.
  useEffect(() => {
    if (workspacePreferencesLoadedFor !== user?._id || !user?._id) return;
    const preferences = {
      density,
      visibleWidgets: WIDGET_IDS.filter((id) => visibleWidgets[id]),
      widgetOrder,
      favoriteShortcuts,
    };
    try { localStorage.setItem(`peopleinsight-dashboard:${user._id}`, JSON.stringify(preferences)); }
    catch { /* Keep the dashboard usable when browser storage is unavailable. */ }
    setWorkspaceSaveStatus('SAVING');
    const timer = window.setTimeout(() => {
      void usersApi.saveWorkspacePreferences(preferences)
        .then(() => setWorkspaceSaveStatus('SYNCED'))
        .catch(() => {
          try { localStorage.setItem(`peopleinsight-dashboard:${user._id}`, JSON.stringify({ ...preferences, syncPending: true })); }
          catch { /* Keep the dashboard usable if local storage is also unavailable. */ }
          setWorkspaceSaveStatus('LOCAL');
        });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [visibleWidgets, widgetOrder, density, favoriteShortcuts, user?._id, workspacePreferencesLoadedFor]);

  // Gọi các API độc lập song song, rồi ghép kết quả thành một mô hình dùng chung cho dashboard.
  const loadDashboard = useCallback(async (signal?: { cancelled: boolean }) => {
    setLoading(true);
    setLoadError('');
    const pendingScope = isCEO || isHR ? 'stage2' : 'pending_stage1';
    const [myRequestsResult, pendingResult, attendanceResult, historyResult, notificationsResult, employeesResult, payrollResult, employeeHubResult, companyAttendanceResult, recruitmentResult] = await Promise.all([
      leaveApi.getLeaveRequests({ scope: 'my', page: 1, limit: 5 }).catch(() => null),
      canManage ? leaveApi.getLeaveRequests({ scope: pendingScope, page: 1, limit: 5 }).catch(() => null) : Promise.resolve(null),
      attendanceApi.getTodayAttendance().catch(() => null),
      attendanceApi.getMyAttendanceHistory(7).catch(() => null),
      getNotificationsApi({ page: 1, limit: 5 }).catch(() => null),
      canViewCompany ? usersApi.getUsers({ page: 1, limit: 1 }).catch(() => null) : Promise.resolve(null),
      canViewCompany ? payrollApi.getPeriodPayrolls(period).catch(() => null) : Promise.resolve(null),
      companiesApi.getEmployeeHub().catch(() => null),
      isCEO ? attendanceApi.getCompanyTodaySummary().catch(() => null) : Promise.resolve(null),
      canViewCompany ? recruitmentApi.getJobs().catch(() => null) : Promise.resolve(null),
    ]);
    if (signal?.cancelled) return;
    const myRequests = myRequestsResult?.items || [];
    const pendingRequests = pendingResult?.items || [];
    const pendingTotal = pendingResult?.pagination?.total || 0;
    const attendance = attendanceResult?.data || null;
    const attendanceHistory = historyResult?.data || [];
    const activeEmployees = employeesResult?.stats?.activeCount ?? employeesResult?.pagination?.total ?? null;
    const payroll = payrollResult?.data || null;
    const openJobs = recruitmentResult?.data?.filter((job) => job.status === 'OPEN') || [];
    const recruitmentSummary = recruitmentResult ? {
      openPositions: openJobs.length,
      activeApplications: openJobs.reduce((sum, job) => sum + job.candidates.filter((candidate) => !['REJECTED', 'HIRED'].includes(candidate.status)).length, 0),
      scheduledInterviews: openJobs.reduce((sum, job) => sum + job.candidates.filter((candidate) => candidate.status === 'INTERVIEW' && Boolean(candidate.interviewDetails?.interviewDate)).length, 0),
    } : null;
    const failures = [myRequestsResult, pendingResult, attendanceResult, historyResult, notificationsResult, recruitmentResult]
      .filter((result, index) => (index < 2 ? canManage || index === 0 : index === 5 ? canViewCompany : true) && !result).length;
    setData({
      myRequests, pendingRequests, pendingTotal, attendance, attendanceHistory,
      notifications: notificationsResult?.data || [], unreadCount: notificationsResult?.unreadCount || 0,
      activeEmployees, payroll, employeeHub: employeeHubResult?.data && [
        employeeHubResult.data.newsArticles, employeeHubResult.data.holidays, employeeHubResult.data.events,
        employeeHubResult.data.onboardingGuides, employeeHubResult.data.learningPaths,
        employeeHubResult.data.celebrations, employeeHubResult.data.surveys,
      ].every(Array.isArray) ? employeeHubResult.data : null,
      companyAttendanceSummary: companyAttendanceResult?.data || null,
      payrollSummary: payrollResult?.summary || null,
      recruitmentSummary,
    });
    setDataUpdatedAt(new Date());
    if (failures || !employeeHubResult) setLoadError('Một số dữ liệu chưa tải được. Bạn vẫn có thể mở từng phân hệ để thử lại.');
    setLoading(false);
  }, [canManage, canViewCompany, isCEO, isHR, period]);

  // Gửi góp ý ẩn danh sau khi kiểm tra độ dài tối thiểu và chặn gửi lặp khi đang xử lý.
  const submitFeedback = async (event: React.FormEvent) => {
    event.preventDefault();
    if (feedbackMessage.trim().length < 10 || feedbackSending) return;
    setFeedbackSending(true); setFeedbackNotice('');
    try {
      const result = await companiesApi.submitAnonymousFeedback({ category: feedbackCategory, message: feedbackMessage.trim() });
      setFeedbackMessage(''); setFeedbackNotice(result.message || 'Đã gửi góp ý ẩn danh.');
    } catch {
      setFeedbackNotice('Chưa gửi được góp ý. Hãy thử lại sau.');
    } finally { setFeedbackSending(false); }
  };

  // Gửi lựa chọn khảo sát rồi cập nhật đúng khảo sát trong Employee Hub mà không tải lại cả trang.
  const submitSurveyVote = async (surveyId: string) => {
    const optionId = surveySelections[surveyId];
    if (!optionId || surveySendingId) return;
    setSurveySendingId(surveyId);
    try {
      const survey = await companiesApi.voteEmployeeHubSurvey(surveyId, optionId);
      setData((current) => current.employeeHub ? ({ ...current, employeeHub: { ...current.employeeHub, surveys: current.employeeHub.surveys.map((item) => item.id === surveyId ? survey : item) } }) : current);
    } catch {
      setSurveyNotice('Khảo sát đã đóng hoặc trình duyệt này đã gửi câu trả lời. Tải lại Dashboard để cập nhật.');
    } finally { setSurveySendingId(''); }
  };


  useEffect(() => {
    const signal = { cancelled: false };
    void loadDashboard(signal);
    const clock = window.setInterval(() => setNow(new Date()), 60_000);
    return () => { signal.cancelled = true; window.clearInterval(clock); };
  }, [loadDashboard]);

  useEffect(() => {
    const handleFullscreenChange = () => { if (!document.fullscreenElement) setExecutiveMode(false); };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Mở màn hình trình chiếu chỉ cho CEO; nếu trình duyệt từ chối fullscreen vẫn mở nội dung.
  const startExecutivePresentation = () => {
    if (!isCEO) return;
    setExecutiveMode(true);
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => setToast({ message: 'Trình duyệt không cho phép toàn màn hình. Màn hình điều hành vẫn được mở.' }));
    }
  };

  const stopExecutivePresentation = () => {
    setExecutiveMode(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };

  // Yêu cầu PeopleAI tạo bản tóm tắt; tên nội bộ được lọc trước khi đưa lên màn hình công khai.
  const createExecutiveBriefing = async () => {
    if (!isCEO || executiveBriefingLoading) return;
    setExecutiveBriefingLoading(true);
    setExecutiveBriefingError('');
    try {
      const result = await sendChatMessage('Tổng quan công ty');
      setExecutiveBriefing(redactExecutiveRoster(result.markdown || 'PeopleAI chưa tạo được bản tóm tắt.'));
    } catch {
      setExecutiveBriefingError('Chưa tạo được Executive Briefing. Hãy thử lại sau.');
    } finally { setExecutiveBriefingLoading(false); }
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Chuyển yêu cầu tới đúng cấp duyệt theo vai trò, báo kết quả và tải lại danh sách sau khi xử lý.
  const actOnRequest = async (request: LeaveRequest, decision: 'APPROVE' | 'REJECT') => {
    setPendingActionId(request._id);
    try {
      if (isCEO || isHR) await leaveApi.approveStage2(request._id, { decision });
      else await leaveApi.approveStage1(request._id, { decision });
      setToast({ message: decision === 'APPROVE' ? 'Đã ghi nhận phê duyệt.' : 'Đã ghi nhận từ chối.' });
      await loadDashboard();
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { error?: string; message?: string } } })
        .response?.data?.error || (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      setToast({ message: message || 'Không thể cập nhật đơn. Hãy tải lại danh sách và thử lại.', isError: true });
    } finally {
      setPendingActionId('');
    }
  };

  const greeting = now.getHours() < 12 ? 'sáng' : now.getHours() < 18 ? 'chiều' : 'tối';
  const todayLabel = now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const payrollLocked = data.payrollSummary?.isLocked ?? (data.payroll?.some((item) => Boolean(item.periodLockedAt)) ?? null);
  const chartData = data.attendanceHistory.slice().reverse().map((item) => ({
    day: formatShortDate(item.date), hours: Math.round((item.workDurationMinutes / 60) * 10) / 10,
  }));
  const attendanceStatus = data.attendance?.hasCheckOut
    ? 'Đã hoàn tất ca làm'
    : data.attendance?.hasCheckIn ? 'Đang trong ca làm'
      : data.attendance?.status === 'ABSENT' ? 'Chưa ghi nhận chấm công'
        : 'Chưa có dữ liệu hôm nay';

  const roleName = isCEO ? 'Điều hành doanh nghiệp' : isHR ? 'Vận hành nhân sự'
    : isManager ? 'Quản lý đội nhóm' : 'Không gian cá nhân';
  const shortcutOptions = [
    { id: 'leave', label: canManage ? 'Đơn chờ duyệt' : 'Đơn từ của tôi', icon: FileText, path: '/leave-requests', allowed: true },
    { id: 'attendance', label: 'Chấm công', icon: Clock3, path: '/attendance', allowed: true },
    { id: 'recruitment', label: canViewCompany ? 'Tuyển dụng' : 'Tuyển dụng', icon: BriefcaseBusiness, path: '/recruitment', allowed: canViewCompany },
    { id: 'payroll', label: 'Phiếu lương cá nhân', icon: LockKeyhole, path: '/payrolls', allowed: true },
    { id: 'settings', label: 'Cấu hình hệ thống', icon: ShieldCheck, path: '/settings', allowed: isCEO || isHR },
    { id: 'audit', label: 'Nhật ký kiểm toán', icon: Activity, path: '/audit-logs', allowed: isCEO },
    { id: 'knowledge', label: 'Kho tri thức AI', icon: CalendarDays, path: '/rag-knowledge', allowed: isCEO || isHR },
  ].filter((item) => item.allowed);

  // Gắn hành vi kéo thả vào widget; khi thả, đổi vị trí hai widget trong cấu hình người dùng.
  const dragWidget = (id: string) => ({
    draggable: true,
    title: 'Kéo để đổi vị trí hoặc dùng phần tùy chỉnh bố cục',
    onDragStart: (event: React.DragEvent) => event.dataTransfer.setData('application/x-pi-widget', id),
    onDragOver: (event: React.DragEvent) => {
      if (event.dataTransfer.types.includes('application/x-pi-widget')) event.preventDefault();
    },
    onDrop: (event: React.DragEvent) => {
      const from = event.dataTransfer.getData('application/x-pi-widget');
      if (!widgetOrder.includes(from) || !widgetOrder.includes(id) || id === from) return;
      event.preventDefault();
      const next = widgetOrder.filter(v => v !== from);
      next.splice(widgetOrder.indexOf(id),0,from);
      setWidgetOrder(next);
    }
  });

  const moveWidget = (id: string, direction: -1 | 1) => {
    const visibleOrder = widgetOrder.filter((widgetId) => widgetId !== 'payroll' || canViewCompany);
    const index = visibleOrder.indexOf(id);
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= visibleOrder.length) return;
    const next = [...widgetOrder];
    const currentPosition = next.indexOf(visibleOrder[index]);
    const targetPosition = next.indexOf(visibleOrder[nextIndex]);
    [next[currentPosition], next[targetPosition]] = [next[targetPosition], next[currentPosition]];
    setWidgetOrder(next);
  };

  // Chế độ trình chiếu chỉ được dựng cho CEO và dùng dữ liệu tổng hợp, không lộ danh sách nhân viên.
  if (executiveMode && isCEO) {
    const attendance = data.companyAttendanceSummary;
    const metrics = [
      { label: 'Nhân sự đang hoạt động', value: loading ? '—' : data.activeEmployees ?? '—', detail: 'Toàn doanh nghiệp', icon: Users },
      { label: 'Đã vào ca hôm nay', value: loading ? '—' : attendance?.checkedIn ?? '—', detail: attendance ? `${attendance.activeEmployees} nhân sự hoạt động` : 'Chưa tải được dữ liệu', icon: Clock3 },
      { label: 'Đi muộn', value: loading ? '—' : attendance?.late ?? '—', detail: attendance ? `${attendance.withoutCheckInRecord} chưa có bản ghi vào ca` : 'Chưa tải được dữ liệu', icon: Activity },
      { label: 'Đơn chờ xử lý', value: loading ? '—' : data.pendingTotal, detail: 'Trong hàng đợi CEO', icon: FileText },
      { label: 'Vị trí tuyển dụng mở', value: loading ? '—' : data.recruitmentSummary?.openPositions ?? '—', detail: 'Đang nhận hồ sơ', icon: BriefcaseBusiness },
      { label: 'Hồ sơ tuyển dụng đang xử lý', value: loading ? '—' : data.recruitmentSummary?.activeApplications ?? '—', detail: 'Không gồm hồ sơ đã từ chối', icon: Users },
      { label: 'Phỏng vấn đã lên lịch', value: loading ? '—' : data.recruitmentSummary?.scheduledInterviews ?? '—', detail: 'Từ các vị trí đang mở', icon: CalendarDays },
      { label: 'Quỹ lương Gross', value: loading ? '—' : data.payrollSummary ? formatMoney(data.payrollSummary.totalGross) : '—', detail: `Kỳ ${period} · ${payrollLocked === null ? 'chưa rõ trạng thái' : payrollLocked ? 'đã khóa' : 'đang mở'}`, icon: LockKeyhole },
      { label: 'Nguy cơ nghỉ việc cao', value: attritionSummaryLoading ? '—' : attritionSummary?.summary.highRiskCount ?? '—', detail: attritionSummary ? `${attritionSummary.summary.mediumRiskCount} mức trung bình` : 'Dự báo tổng hợp', icon: Activity },
    ];
    return <main className="fixed inset-0 z-[100] overflow-y-auto bg-[#07111f] px-4 py-5 text-white sm:px-8 sm:py-7 lg:px-12">
      <div className="mx-auto max-w-[1440px] space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3"><PeopleAIOrb size="sm" state="responding" /><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-300">PeopleInsight AI · Executive</p><h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Trung tâm điều hành</h1><p className="mt-1 text-sm text-slate-300">{todayLabel}</p></div></div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={loading} onClick={() => void loadDashboard()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold hover:bg-white/10 disabled:opacity-50"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Làm mới</button>
            <button type="button" onClick={stopExecutivePresentation} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-200"><Minimize2 size={16} /> Thoát trình chiếu</button>
          </div>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300">
          <span>Dữ liệu cập nhật: {dataUpdatedAt ? dataUpdatedAt.toLocaleString('vi-VN') : 'đang tải lần đầu'}</span>
          <span className="inline-flex items-center gap-2"><ShieldCheck size={15} /> Chỉ số tổng hợp · quyền CEO</span>
        </div>
        {loadError && <p role="status" className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">{loadError}</p>}
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Các chỉ số điều hành tổng hợp">
          {metrics.map(({ label, value, detail, icon: Icon }) => <article key={label} className="min-h-32 rounded-2xl border border-white/10 bg-white/[.06] p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-300">{label}</p><Icon size={18} className="shrink-0 text-cyan-300" /></div><p className="mt-4 break-words text-3xl font-semibold tabular-nums sm:text-4xl">{value}</p><p className="mt-2 text-xs text-slate-400">{detail}</p></article>)}
        </section>
        <section className="rounded-2xl border border-cyan-200/20 bg-gradient-to-br from-cyan-950/70 to-slate-900 p-5 sm:p-7" aria-labelledby="executive-briefing-title">
          <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><PeopleAIOrb size="sm" state={executiveBriefingLoading ? 'responding' : 'idle'} /><div><h2 id="executive-briefing-title" className="text-lg font-semibold">AI Executive Briefing</h2><p className="mt-1 text-sm text-slate-300">Tổng quan hoạt động công ty do PeopleAI tạo theo quyền CEO.</p></div></div><button type="button" disabled={executiveBriefingLoading} onClick={() => void createExecutiveBriefing()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-200 disabled:opacity-60"><Sparkles size={16} />{executiveBriefingLoading ? 'Đang tổng hợp…' : executiveBriefing ? 'Cập nhật briefing' : 'Tạo briefing'}</button></div>
          {executiveBriefingError && <p role="alert" className="mt-4 text-sm text-amber-200">{executiveBriefingError}</p>}
          {executiveBriefing && (
            <div
              style={{
                '--fg': '#F8FAFC',
                '--muted': '#CBD5E1',
                '--surface': '#1E293B',
                '--surface-2': '#0F172A',
                '--line': 'rgba(255, 255, 255, 0.16)',
              } as React.CSSProperties}
              className="mt-5 max-h-[45vh] overflow-y-auto rounded-xl border border-white/10 bg-slate-950/60 p-4 text-sm leading-6 text-slate-100 sm:p-5 [&_p]:text-slate-100 [&_li]:text-slate-100 [&_strong]:text-white [&_h1]:text-white [&_h2]:text-white [&_h3]:text-cyan-200 [&_th]:text-slate-200 [&_td]:text-slate-100"
            >
              <MarkdownRenderer content={executiveBriefing} />
            </div>
          )}
          {!executiveBriefing && !executiveBriefingLoading && <p className="mt-5 text-sm text-slate-400">Briefing chỉ được tạo khi bạn yêu cầu. Danh sách tên phòng ban và người phụ trách sẽ được ẩn khi trình chiếu.</p>}
        </section>
      </div>
    </main>;
  }

  // Dashboard thường gồm KPI, yêu cầu cần duyệt, biểu đồ giờ công và các widget cá nhân.
  return (
    <div data-dashboard-density={density.toLowerCase()} className="mx-auto max-w-7xl space-y-6 bg-bg pb-12 text-fg">

      <header className="relative overflow-hidden rounded-3xl bg-[#0F172A] p-6 text-white sm:p-8">
        <BrandWallpaper variant="midnight" className="absolute inset-0 opacity-20" />
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-slate-300">{todayLabel}</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Chào buổi {greeting}, {user?.fullName?.split(' ').slice(-1)[0] || 'bạn'}</h1>
            <p className="mt-3 text-base leading-7 text-slate-300">{roleName}. Các thông tin bên dưới lấy từ tài khoản và quyền truy cập hiện tại.</p>
          </div>
          <div className="relative flex flex-wrap gap-2">
            {isCEO && <button type="button" onClick={startExecutivePresentation} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15"><Presentation size={17} /> Trình chiếu</button>}
            <button type="button" aria-expanded={showWidgetSettings} onClick={() => setShowWidgetSettings((open) => !open)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15"><SlidersHorizontal size={16} /> Cá nhân hóa</button>
                {canViewCompany && <button type="button" className="min-h-11 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15" aria-expanded={showReport} aria-controls="company-report" onClick={() => setShowReport(open => !open)}>Báo cáo tổng hợp</button>}
            <button type="button" onClick={() => navigate('/leave-requests')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/15"><FileText size={17} /> {canManage ? 'Mở đơn từ' : 'Tạo đơn từ'}</button>
            <button type="button" onClick={() => navigate('/attendance')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-110"><Clock3 size={17} /> Chấm công</button>
          </div>
        </div>
      </header>

      {canViewCompany && showReport && <CompanyReport />}
      {/* Bảng tùy chỉnh cho phép ẩn/hiện, đổi thứ tự widget và ghim lối tắt theo quyền. */}
      {showWidgetSettings && <section className="rounded-2xl bg-surface p-5 sm:p-6" aria-labelledby="widget-settings-title">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="widget-settings-title" className="text-lg font-semibold">Thư viện tiện ích</h2><p className="mt-1 text-sm text-muted">Bật khối, sắp xếp bằng nút lên/xuống và ghim lối tắt. Tùy chọn đồng bộ theo tài khoản.</p><p role="status" aria-live="polite" className="mt-2 text-xs text-muted">{workspaceSaveStatus === 'LOADING' ? 'Đang tải tùy chọn…' : workspaceSaveStatus === 'SAVING' ? 'Đang lưu tùy chọn…' : workspaceSaveStatus === 'SYNCED' ? 'Tùy chọn đã đồng bộ với tài khoản.' : 'Chưa đồng bộ được; tùy chọn hiện được lưu trên thiết bị này.'}</p></div><button type="button" onClick={() => { setVisibleWidgets(DEFAULT_VISIBLE_WIDGETS); setWidgetOrder(DEFAULT_WIDGET_ORDER); setDensity('COMFORTABLE'); setFavoriteShortcuts([]); }} className="min-h-10 rounded-lg px-3 text-sm font-semibold text-primary hover:bg-primary/5">Đặt lại mặc định</button></div>
        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold">Tiện ích và thứ tự</h3><label className="flex items-center gap-2 text-xs font-medium">Mật độ<select value={density} onChange={(event) => setDensity(event.target.value as typeof density)} className="app-input min-h-9 py-1"><option value="COMFORTABLE">Thoáng</option><option value="COMPACT">Gọn</option></select></label></div>
            <div className="mt-3 grid gap-2">{(['employeeHub','payroll','notifications','assistant','shortcuts','attendanceChart'] as const).filter((id) => id !== 'payroll' || canViewCompany).map((id) => { const labels = { employeeHub: 'Không gian nhân viên', payroll: 'Kỳ lương hiện tại', notifications: 'Thông báo gần đây', assistant: 'Trợ lý PeopleAI', shortcuts: 'Lối tắt theo vai trò', attendanceChart: 'Biểu đồ giờ công' }; const visibleOrder = widgetOrder.filter((widgetId) => widgetId !== 'payroll' || canViewCompany); const index = visibleOrder.indexOf(id); return <div key={id} className="flex min-h-11 items-center gap-2 rounded-xl bg-surface-2 px-3"><label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-sm font-medium"><input type="checkbox" checked={visibleWidgets[id]} onChange={(event) => setVisibleWidgets((current) => ({ ...current, [id]: event.target.checked }))} />{labels[id]}</label>{index >= 0 && <div className="flex gap-1"><button type="button" aria-label={`Di chuyển ${labels[id]} lên`} disabled={index === 0} onClick={() => moveWidget(id, -1)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-surface disabled:opacity-40"><ArrowUp size={15} /></button><button type="button" aria-label={`Di chuyển ${labels[id]} xuống`} disabled={index === visibleOrder.length - 1} onClick={() => moveWidget(id, 1)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-surface disabled:opacity-40"><ArrowDown size={15} /></button></div>}</div>; })}</div>
          </div>
          <div><h3 className="text-sm font-semibold">Lối tắt yêu thích</h3><p className="mt-1 text-xs text-muted">Chỉ hiện các lối tắt nằm trong quyền của vai trò bạn.</p><div className="mt-3 grid gap-2">{shortcutOptions.map((item) => <label key={item.id} className="flex min-h-11 items-center gap-3 rounded-xl bg-surface-2 px-3 text-sm font-medium"><input type="checkbox" checked={favoriteShortcuts.includes(item.id)} onChange={(event) => setFavoriteShortcuts((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} /><Star size={15} className={favoriteShortcuts.includes(item.id) ? 'fill-amber-400 text-amber-500' : 'text-muted'} />{item.label}</label>)}</div></div>
        </div>
      </section>}

      {loadError && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <span>{loadError}</span><button type="button" onClick={() => void loadDashboard()} className="font-semibold underline underline-offset-4">Tải lại</button>
      </div>}

      {/* Các thẻ KPI đổi theo quyền và chỉ hiện khi dữ liệu tương ứng tải thành công. */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Tổng quan theo quyền">
        {canViewCompany && <article className="rounded-2xl bg-surface p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-muted">Nhân sự đang hoạt động</p><Users size={18} className="text-primary" /></div>
          <p className="mt-4 text-3xl font-semibold tabular-nums">{loading ? '—' : data.activeEmployees ?? '—'}</p>
          <button type="button" onClick={() => navigate('/users')} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Mở hồ sơ nhân sự <ArrowRight size={15} /></button>
        </article>}
        {canManage && <article className="rounded-2xl bg-surface p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-muted">Đơn cần bạn xem</p><FileText size={18} className="text-amber-600" /></div>
          <p className="mt-4 text-3xl font-semibold tabular-nums">{loading ? '—' : data.pendingTotal}</p>
          <button type="button" onClick={() => navigate('/leave-requests')} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Mở hàng đợi <ArrowRight size={15} /></button>
        </article>}
        <article className="rounded-2xl bg-surface p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-muted">Chấm công hôm nay</p><Clock3 size={18} className="text-primary" /></div>
          <p className="mt-4 text-xl font-semibold">{loading ? 'Đang tải…' : attendanceStatus}</p>
          <p className="mt-1 text-sm text-muted">{data.attendance?.checkInTime ? `Vào ca ${formatTime(data.attendance.checkInTime)}` : 'Trạng thái cá nhân'}</p>
          <button type="button" onClick={() => navigate('/attendance')} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">Xem chấm công <ArrowRight size={15} /></button>
        </article>
        <article className="rounded-2xl bg-surface p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-muted">Thông báo chưa đọc</p><Bell size={18} className="text-primary" /></div>
          <p className="mt-4 text-3xl font-semibold tabular-nums">{loading ? '—' : data.unreadCount}</p>
          <p className="mt-3 text-sm text-muted">Thông báo thuộc tài khoản của bạn</p>
        </article>
      </section>

      {/* Chỉ HR/CEO xem số vị trí, hồ sơ và lịch phỏng vấn trên toàn công ty. */}
      {canViewCompany && <section className="rounded-2xl bg-surface p-5 sm:p-6" aria-label="Tổng quan tuyển dụng">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-lg font-semibold">Tuyển dụng</h2><p className="mt-1 text-sm text-muted">Chỉ số tổng hợp từ các vị trí đang mở, không hiển thị thông tin ứng viên.</p></div>
          <button type="button" onClick={() => navigate('/recruitment')} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-surface-2 px-4 text-sm font-semibold hover:bg-line/50">Mở tuyển dụng <ArrowRight size={15} /></button>
        </div>
        {loading ? <p role="status" className="mt-5 rounded-xl bg-surface-2 p-4 text-sm text-muted">Đang tải tổng quan tuyển dụng…</p>
          : !data.recruitmentSummary ? <p role="status" className="mt-5 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa tải được số liệu tuyển dụng. Hãy mở phân hệ để thử lại.</p>
            : <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[['Vị trí đang mở', data.recruitmentSummary.openPositions], ['Hồ sơ đang xử lý', data.recruitmentSummary.activeApplications], ['Phỏng vấn đã lên lịch', data.recruitmentSummary.scheduledInterviews]].map(([label, value]) => <div key={label} className="rounded-xl bg-surface-2 p-4"><p className="text-sm text-muted">{label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p></div>)}
            </div>}
      </section>}

      {/* Khu vực điều hành dành riêng cho CEO: dự báo nhân sự và chỉ số cấp công ty. */}
      {isCEO && <section className="rounded-2xl bg-surface p-5 sm:p-6" aria-labelledby="executive-center-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 id="executive-center-title" className="text-lg font-semibold">Trung tâm điều hành</h2><p className="mt-1 text-sm text-muted">Chỉ số toàn công ty trong phạm vi quyền CEO.</p></div>
          <button type="button" onClick={() => navigate('/retention')} className="min-h-10 inline-flex items-center gap-2 rounded-xl bg-surface-2 px-4 text-sm font-semibold hover:bg-line/50">Mở phân tích nhân sự <ArrowRight size={15} /></button>
        </div>
        <div className="mt-5 grid gap-5 divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="pb-4 md:pb-0 md:pr-5">
            <h3 className="text-sm font-semibold">Chấm công hôm nay</h3>
            {data.companyAttendanceSummary ? <>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{data.companyAttendanceSummary.checkedIn}<span className="ml-1 text-sm font-medium text-muted">/ {data.companyAttendanceSummary.activeEmployees} đã vào ca</span></p>
              <p className="mt-2 text-sm text-muted">{data.companyAttendanceSummary.late} đi muộn · {data.companyAttendanceSummary.withoutCheckInRecord} chưa có bản ghi vào ca</p>
            </> : <p className="mt-3 text-sm text-muted">{loading ? 'Đang tải số liệu…' : 'Chưa tải được tổng quan chấm công.'}</p>}
            <button type="button" onClick={() => navigate('/attendance')} className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary">Xem chấm công <ArrowRight size={15} /></button>
          </div>
          <div className="py-4 md:px-5 md:py-0">
            <h3 className="text-sm font-semibold">Quỹ lương kỳ hiện tại</h3>
            {data.payrollSummary ? <>
              <p className="mt-3 text-2xl font-semibold tabular-nums">{formatMoney(data.payrollSummary.totalGross)}</p>
              <p className="mt-2 text-sm text-muted">Tổng Gross · kỳ {period} · {data.payrollSummary.isLocked ? 'đã khóa' : 'đang mở'}</p>
            </> : <p className="mt-3 text-sm text-muted">{loading ? 'Đang tải số liệu…' : data.payroll?.length === 0 ? `Chưa có bảng lương kỳ ${period}.` : 'Chưa tải được tổng hợp kỳ lương.'}</p>}
            <button type="button" onClick={() => navigate('/payrolls')} className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary">Mở bảng lương <ArrowRight size={15} /></button>
          </div>
          <div className="pt-4 md:pl-5 md:pt-0">
            <h3 className="text-sm font-semibold">Dự báo biến động nhân sự</h3>
            {attritionSummaryLoading ? <p className="mt-3 text-sm text-muted">Đang tổng hợp dữ liệu…</p>
              : attritionSummary ? <>
                <p className="mt-3 text-2xl font-semibold tabular-nums">{attritionSummary.summary.highRiskCount}<span className="ml-1 text-sm font-medium text-muted">nguy cơ cao</span></p>
                <p className="mt-2 text-sm text-muted">{attritionSummary.summary.mediumRiskCount} mức trung bình · {attritionSummary.summary.totalEmployees} nhân sự được phân tích</p>
                {attritionSummary.summary.totalEmployees > 0 && <div className="mt-3">
                  <div className="flex h-2 overflow-hidden rounded-full bg-teal-500" aria-hidden="true">
                    <span className="bg-rose-500" style={{width: attritionSummary.summary.highRiskPercentage + '%'}}/>
                    <span className="bg-amber-400" style={{width: attritionSummary.summary.mediumRiskPercentage + '%'}}/>
                  </div>
                  <p className="mt-2 text-xs text-muted">{attritionSummary.summary.lowRiskCount} nguy cơ thấp</p>
                </div>}
                <p className="mt-2 text-xs leading-5 text-muted">{attritionSummary.disclaimer}</p>
              </> : <p className="mt-3 text-sm text-muted">{attritionSummaryError ? 'Chưa tải được dự báo. Mở trang phân tích để thử lại.' : 'Chưa có dữ liệu dự báo.'}</p>}
            <button type="button" onClick={() => navigate('/retention')} className="mt-3 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary">Xem phân tích <ArrowRight size={15} /></button>
          </div>
        </div>
      </section>}

      {/* Cột chính chứa công việc và yêu cầu; cột phụ chứa các widget cá nhân có thể sắp xếp. */}
      <section className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <div className="space-y-6">
          <section className="rounded-2xl bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <PeopleAIOrb size="md" state="idle" />
                <div><h2 className="text-lg font-semibold">PeopleAI tóm tắt</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-muted">{canManage
                  ? data.pendingTotal ? `Có ${data.pendingTotal} đơn đang chờ bạn xem xét. Mở hàng đợi để xem chi tiết và xử lý theo quyền.` : 'Không có đơn chờ xử lý trong phạm vi của bạn.'
                  : data.unreadCount ? `Bạn có ${data.unreadCount} thông báo chưa đọc trong tài khoản.` : 'Chưa có thông tin mới cần bạn xử lý.'}</p></div>
              </div>
              <button type="button" onClick={() => navigate(canManage ? '/leave-requests' : '/payrolls')} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-surface-2 px-4 text-sm font-semibold hover:bg-line/50">{canManage ? 'Xem đơn từ' : 'Xem phiếu lương'} <ArrowRight size={15} /></button>
            </div>
          </section>

          {canManage ? <section className="overflow-hidden rounded-2xl bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
              <div><h2 className="text-lg font-semibold">Công việc cần xử lý</h2><p className="mt-1 text-sm text-muted">Danh sách đơn từ thật trong phạm vi phê duyệt của bạn.</p></div>
              <button type="button" onClick={() => navigate('/leave-requests')} className="text-sm font-semibold text-primary">Tất cả đơn từ <ArrowRight size={15} className="ml-1 inline" /></button>
            </div>
            {loading ? <div className="space-y-3 px-5 pb-5 sm:px-6"><div className="h-16 animate-pulse rounded-xl bg-surface-2" /><div className="h-16 animate-pulse rounded-xl bg-surface-2" /></div>
              : data.pendingRequests.length ? <div className="divide-y divide-line">{data.pendingRequests.map((request) => {
                const department = typeof request.userId?.departmentId === 'object' ? request.userId.departmentId.name : '';
                return <article key={request._id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                  <div className="min-w-0"><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><h3 className="font-semibold">{request.userId?.fullName || 'Nhân viên'}</h3><span className="text-sm text-muted">{department}</span></div>
                    <p className="mt-1 text-sm text-muted">{requestTypeLabel[request.type]} · {request.durationDays} ngày · {new Date(request.startDate).toLocaleDateString('vi-VN')}</p>
                    <p className="mt-1 line-clamp-2 text-sm">{request.reason}</p></div>
                  <div className="flex shrink-0 gap-2"><button type="button" disabled={pendingActionId === request._id} onClick={() => void actOnRequest(request, 'REJECT')} className="min-h-10 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-surface-2 disabled:opacity-50">Từ chối</button><button type="button" disabled={pendingActionId === request._id} onClick={() => void actOnRequest(request, 'APPROVE')} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50">{pendingActionId === request._id ? 'Đang lưu…' : <><Check size={16} /> Phê duyệt</>}</button></div>
                </article>;
              })}</div>
              : <div className="px-6 pb-7 text-sm text-muted">{loadError ? 'Không tải được hàng đợi phê duyệt.' : 'Hiện chưa có đơn cần xử lý.'}</div>}
          </section> : <section className="overflow-hidden rounded-2xl bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">
              <div><h2 className="text-lg font-semibold">Đơn từ gần đây</h2><p className="mt-1 text-sm text-muted">Tiến độ các đơn bạn đã gửi.</p></div>
              <button type="button" onClick={() => navigate('/leave-requests')} className="text-sm font-semibold text-primary">Mở đơn từ <ArrowRight size={15} className="ml-1 inline" /></button>
            </div>
            {loading ? <div className="mx-5 mb-5 h-20 animate-pulse rounded-xl bg-surface-2" />
              : data.myRequests.length ? <div className="divide-y divide-line">{data.myRequests.map((request) => <div key={request._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"><div><p className="font-semibold">{requestTypeLabel[request.type]}</p><p className="mt-1 text-sm text-muted">{request.durationDays} ngày · {new Date(request.startDate).toLocaleDateString('vi-VN')}</p></div><span className="rounded-full bg-surface-2 px-3 py-1 text-sm font-medium">{requestStatusLabel[request.status]}</span></div>)}</div>
              : <p className="px-6 pb-6 text-sm text-muted">Bạn chưa có đơn từ gần đây.</p>}
          </section>}

          {/* Biểu đồ giờ công dựng từ lịch sử chấm công của chính người dùng trong 7 ngày. */}
          {visibleWidgets.attendanceChart && <section data-dashboard-widget="attendanceChart" className="rounded-2xl bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold">Giờ công của tôi</h2><p className="mt-1 text-sm text-muted">Dữ liệu từ lịch sử chấm công cá nhân.</p></div><button type="button" onClick={() => navigate('/attendance')} className="text-sm font-semibold text-primary">Mở lịch sử <ArrowRight size={15} className="ml-1 inline" /></button></div>
            <div className="mt-5 h-56" role="img" aria-label="Biểu đồ giờ công cá nhân trong bảy ngày gần nhất">
              {loading ? <div className="h-full animate-pulse rounded-xl bg-surface-2" /> : chartData.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" /><XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--fg-muted)' }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} domain={[0, 12]} tick={{ fontSize: 12, fill: 'var(--fg-muted)' }} axisLine={false} tickLine={false} /><Tooltip formatter={(value) => [`${value} giờ`, 'Giờ công']} contentStyle={{ background: 'var(--surface)', borderColor: 'var(--line)', borderRadius: 12, color: 'var(--fg)' }} /><Bar dataKey="hours" name="Giờ công" fill="var(--primary)" radius={[7, 7, 0, 0]} maxBarSize={36} />
              </BarChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center rounded-xl bg-surface-2 px-5 text-center text-sm text-muted">Chưa có lịch sử chấm công để vẽ biểu đồ.</div>}
            </div>
          </section>}
        </div>

        <aside className="flex flex-col gap-6">
          {/* Employee Hub gom tin nội bộ, sự kiện, khảo sát và tài liệu học tập của nhân viên. */}
          {visibleWidgets.employeeHub && <section data-dashboard-widget="employeeHub" {...dragWidget('employeeHub')} style={{ order: widgetOrder.indexOf('employeeHub') }} className="rounded-2xl bg-surface p-5 sm:p-6" aria-labelledby="employee-hub-title">
            <div className="flex items-start justify-between gap-3"><div><h2 id="employee-hub-title" className="text-lg font-semibold">Không gian nhân viên</h2><p className="mt-1 text-sm text-muted">Tin tức, sự kiện và tài nguyên nội bộ đã duyệt.</p></div><CalendarDays size={18} className="text-primary" /></div>
            {loading ? <div className="mt-5 h-20 animate-pulse rounded-xl bg-surface-2" /> : <div className="mt-4 space-y-4">
              {!!data.employeeHub?.newsArticles.length && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Bản tin</p><div className="mt-2 space-y-2">{data.employeeHub.newsArticles.map((article) => <button key={article.id} type="button" onClick={() => navigate(`/newsroom/${article.slug}`)} className="block w-full rounded-xl bg-surface-2 p-3 text-left hover:bg-line/50"><span className="text-[11px] font-semibold text-primary">{article.category}</span><span className="mt-1 block text-sm font-semibold">{article.title}</span><span className="mt-1 block line-clamp-2 text-xs leading-5 text-muted">{article.excerpt}</span></button>)}</div></div>}
              {!!data.employeeHub?.events.length && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Sự kiện sắp tới</p><div className="mt-2 space-y-2">{data.employeeHub.events.map((event) => <article key={event.id} className="overflow-hidden rounded-xl bg-surface-2">{event.imageUrl && <img src={event.imageUrl} alt={`Ảnh sự kiện ${event.title}`} loading="lazy" decoding="async" className="aspect-[16/6] w-full object-cover" />}<div className="p-3"><div className="flex items-start justify-between gap-3"><h3 className="text-sm font-semibold">{event.title}</h3><time className="shrink-0 text-right text-[11px] text-muted" dateTime={event.startsAt}>{new Date(event.startsAt).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })}</time></div>{event.description && <p className="mt-1 text-xs leading-5 text-muted">{event.description}</p>}{event.location && <p className="mt-2 text-xs font-medium text-primary">{event.location}</p>}</div></article>)}</div></div>}
              {!!data.employeeHub?.onboardingGuides.length && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Onboarding &amp; sổ tay</p><div className="mt-2 space-y-2">{data.employeeHub.onboardingGuides.map((guide, index) => <a key={guide.id} href={guide.url || undefined} target={guide.url.startsWith('https://') ? '_blank' : undefined} rel={guide.url.startsWith('https://') ? 'noreferrer' : undefined} className="flex items-center gap-3 overflow-hidden rounded-xl bg-surface-2 hover:bg-line/50">{guide.imageUrl ? <img src={guide.imageUrl} alt="" loading="lazy" decoding="async" className="h-20 w-24 shrink-0 object-cover" /> : <span className="p-3"><OnboardingArtwork index={index} /></span>}<span className="min-w-0 py-3 pr-3"><span className="block text-sm font-semibold">{guide.title}</span>{guide.description && <span className="mt-1 block text-xs leading-5 text-muted">{guide.description}</span>}</span></a>)}</div></div>}
              {!!data.employeeHub?.learningPaths.length && <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted"><GraduationCap size={15} className="text-primary" />Lộ trình học tập</p>
                  <button type="button" className="min-h-10 text-xs font-semibold text-primary" onClick={() => navigate('/learning')}>Xem tất cả ({data.employeeHub.learningPaths.length})</button>
                </div>
                <LearningList compact paths={data.employeeHub.learningPaths} onChange={(update) => setData((current) => current.employeeHub ? {
                  ...current, employeeHub: { ...current.employeeHub, learningPaths: update(current.employeeHub.learningPaths) },
                } : current)} />
              </div>}
              {!!data.employeeHub?.celebrations.length && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Sắp tới · chỉ người đã đồng ý hiển thị</p><div className="mt-2 space-y-2">{data.employeeHub.celebrations.map((celebration, index) => <div key={`${celebration.kind}-${celebration.date}-${index}`} className="flex items-center justify-between gap-3 rounded-xl bg-primary/5 p-3"><div><p className="text-sm font-semibold">{celebration.name}</p><p className="text-xs text-muted">{celebration.label}</p></div><time dateTime={celebration.date} className="shrink-0 text-right text-xs font-medium text-primary">{celebration.daysUntil === 0 ? 'Hôm nay' : `Còn ${celebration.daysUntil} ngày`}</time></div>)}</div></div>}
              {!!data.employeeHub?.holidays.length && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Ngày nghỉ sắp tới</p><div className="mt-2 divide-y divide-line">{data.employeeHub.holidays.map((holiday) => <div key={`${holiday.date}-${holiday.name}`} className="flex items-center justify-between gap-3 py-2 text-sm"><span>{holiday.name}</span><time className="shrink-0 text-xs text-muted" dateTime={holiday.date}>{new Date(`${holiday.date}T12:00:00`).toLocaleDateString('vi-VN')}</time></div>)}</div></div>}
              <form onSubmit={(event) => void submitFeedback(event)} className="rounded-xl border border-line bg-bg p-4">
                <h3 className="text-sm font-semibold">Góp ý ẩn danh</h3><p className="mt-1 text-xs leading-5 text-muted">Không lưu danh tính hoặc IP. Vui lòng không ghi tên hay thông tin nhận diện trong nội dung.</p>
                <label className="sr-only" htmlFor="employee-feedback-category">Danh mục góp ý</label><select id="employee-feedback-category" value={feedbackCategory} onChange={(event) => setFeedbackCategory(event.target.value as typeof feedbackCategory)} className="app-input mt-3"><option value="IDEA">Ý tưởng</option><option value="WORKPLACE">Môi trường làm việc</option><option value="OTHER">Khác</option></select>
                <label className="sr-only" htmlFor="employee-feedback-message">Nội dung góp ý ẩn danh</label><textarea id="employee-feedback-message" maxLength={1500} minLength={10} rows={3} value={feedbackMessage} onChange={(event) => setFeedbackMessage(event.target.value)} className="app-input mt-2" placeholder="Chia sẻ ý tưởng hoặc điều có thể cải thiện (10–1500 ký tự)…" />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] text-muted">Tối đa 5 góp ý mỗi giờ.</span><button type="submit" disabled={feedbackSending || feedbackMessage.trim().length < 10} className="min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:opacity-50">{feedbackSending ? 'Đang gửi…' : 'Gửi góp ý'}</button></div>
                {feedbackNotice && <p role="status" className="mt-2 text-xs text-muted">{feedbackNotice}</p>}
              </form>
              {!!data.employeeHub?.surveys.length && <div><p className="text-xs font-semibold uppercase tracking-wide text-muted">Khảo sát nội bộ · ẩn danh</p><div className="mt-2 space-y-3">{data.employeeHub.surveys.map((survey) => {
                const total = survey.responseCount || 0;
                return <section key={survey.id} className="rounded-xl border border-line bg-bg p-4"><h3 className="text-sm font-semibold">{survey.question}</h3>{survey.closesAt && <p className="mt-1 text-[11px] text-muted">Đóng {new Date(survey.closesAt).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
                  {!survey.hasVoted ? <><div className="mt-3 space-y-2">{survey.options.map((option) => <label key={option.id} className="flex min-h-10 items-center gap-2 rounded-lg bg-surface p-2 text-sm"><input type="radio" name={`survey-${survey.id}`} checked={surveySelections[survey.id] === option.id} onChange={() => setSurveySelections((current) => ({ ...current, [survey.id]: option.id }))} />{option.label}</label>)}</div><button type="button" disabled={!surveySelections[survey.id] || surveySendingId === survey.id} onClick={() => void submitSurveyVote(survey.id)} className="mt-3 min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white disabled:opacity-50">{surveySendingId === survey.id ? 'Đang gửi…' : 'Gửi câu trả lời ẩn danh'}</button></>
                    : <div className="mt-3 space-y-2"><p className="text-xs text-muted">Đã ghi nhận phiếu của trình duyệt này. Tài khoản của bạn không được gắn vào câu trả lời.</p>{survey.resultsVisible ? survey.options.map((option) => { const count = option.votes || 0; const percent = total ? Math.round(count / total * 100) : 0; return <div key={option.id}><div className="flex justify-between gap-3 text-xs"><span>{option.label}</span><span className="tabular-nums">{percent}% · {count}</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-primary" style={{ width: `${percent}%` }} /></div></div>; }) : <p className="text-xs font-medium text-primary">Kết quả tổng hợp sẽ hiện khi có ít nhất 5 phản hồi.</p>}</div>}
                </section>;
              })}</div>{surveyNotice && <p role="status" className="mt-2 text-xs text-muted">{surveyNotice}</p>}</div>}
              {!data.employeeHub?.newsArticles.length && !data.employeeHub?.events.length && !data.employeeHub?.onboardingGuides.length && !data.employeeHub?.learningPaths.length && !data.employeeHub?.holidays.length && !data.employeeHub?.celebrations.length && <p className="rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có nội dung nội bộ được xuất bản.</p>}
            </div>}
          </section>}

          {visibleWidgets.payroll && canViewCompany && <section data-dashboard-widget="payroll" {...dragWidget('payroll')} style={{ order: widgetOrder.indexOf('payroll') }} className="rounded-2xl bg-surface p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Kỳ lương hiện tại</h2><p className="mt-1 text-sm text-muted">{new Date(`${period}-01T12:00:00`).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}</p></div><LockKeyhole size={19} className="text-primary" /></div>
            <p className="mt-5 text-xl font-semibold">{loading || data.payroll === null ? 'Chưa có dữ liệu kỳ lương' : payrollLocked ? 'Kỳ lương đã khóa' : 'Kỳ lương đang mở'}</p>
            <p className="mt-2 text-sm leading-6 text-muted">Trạng thái lấy từ hồ sơ lương của kỳ hiện tại.</p>
            <button type="button" onClick={() => navigate('/payrolls')} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-surface-2 px-4 text-sm font-semibold hover:bg-line/50">Mở bảng lương <ArrowRight size={15} /></button>
          </section>}

          {visibleWidgets.notifications && <section data-dashboard-widget="notifications" {...dragWidget('notifications')} style={{ order: widgetOrder.indexOf('notifications') }} className="rounded-2xl bg-surface p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Thông báo gần đây</h2><p className="mt-1 text-sm text-muted">Chỉ hiển thị thông báo của tài khoản này.</p></div><Bell size={18} className="text-primary" /></div>
            {loading ? <div className="mt-5 h-24 animate-pulse rounded-xl bg-surface-2" />
              : data.notifications.length ? <div className="mt-4 divide-y divide-line">{data.notifications.map((item) => <article key={item._id} className="py-4 first:pt-1"><div className="flex items-start gap-3"><span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${item.isRead ? 'bg-line' : 'bg-primary'}`} /><div className="min-w-0"><h3 className="font-semibold">{item.title}</h3><p className="mt-1 text-sm leading-6 text-muted">{item.message}</p>
                {item.type === 'INTERVIEW_RESPONSE' && (isCEO || isHR) && <button type="button"
                  onClick={() => navigate('/recruitment', { state: { interview: { jobId: item.data?.jobId, candidateId: item.data?.candidateId } } })}
                  className="min-h-11 text-sm font-semibold text-primary hover:underline">Xem phản hồi phỏng vấn</button>}
                <time className="mt-2 block text-xs text-muted" dateTime={item.createdAt}>{formatRelativeDate(item.createdAt)}</time></div></div></article>)}</div>
              : <p className="mt-5 rounded-xl bg-surface-2 p-4 text-sm text-muted">Chưa có thông báo.</p>}
          </section>}

          {/* Trợ lý gửi câu hỏi tới API AI và hiển thị phần trả lời Markdown trong widget này. */}
          {visibleWidgets.assistant && <section data-dashboard-widget="assistant" {...dragWidget('assistant')} style={{ order: widgetOrder.indexOf('assistant') }} className="rounded-2xl bg-[#10132B] p-5 text-white sm:p-6">
            <div className="flex items-center gap-3"><PeopleAIOrb size="md" state="connected" /><h2 className="text-lg font-semibold">Trợ lý PeopleAI</h2></div>
            <p className="mt-4 text-sm leading-6 text-slate-200">Hỏi về tác vụ trong phạm vi tài khoản. Câu trả lời và dữ liệu nhạy cảm vẫn tuân theo quyền hiện có.</p>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('peopleai:open'))} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-semibold hover:bg-white/15">Mở trợ lý <ArrowRight size={15} /></button>
          </section>}

          {visibleWidgets.shortcuts && <section data-dashboard-widget="shortcuts" {...dragWidget('shortcuts')} style={{ order: widgetOrder.indexOf('shortcuts') }} className="rounded-2xl bg-surface p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Lối tắt theo vai trò</h2>
            {!!favoriteShortcuts.length && <div className="mt-3"><p className="text-xs font-semibold text-muted">Đã ghim</p><div className="mt-2 grid gap-2">{favoriteShortcuts.map((id) => shortcutOptions.find((item) => item.id === id)).filter((item) => item !== undefined).map((item) => <QuickLink key={`favorite-${item.id}`} icon={item.icon} label={item.label} onClick={() => navigate(item.path)} />)}</div></div>}
            <div className="mt-4 grid gap-2">
              <QuickLink icon={FileText} label={canManage ? 'Đơn chờ duyệt' : 'Đơn từ của tôi'} onClick={() => navigate('/leave-requests')} />
              <QuickLink icon={BriefcaseBusiness} label={canViewCompany ? 'Tuyển dụng' : 'Phiếu lương cá nhân'} onClick={() => navigate(canViewCompany ? '/recruitment' : '/payrolls')} />
              {(isCEO || isHR) && <QuickLink icon={ShieldCheck} label="Cấu hình hệ thống" onClick={() => navigate('/settings')} />}
              {isCEO && <QuickLink icon={Activity} label="Nhật ký kiểm toán" onClick={() => navigate('/audit-logs')} />}
              {(isCEO || isHR) && <QuickLink icon={CalendarDays} label="Kho tri thức AI" onClick={() => navigate('/rag-knowledge')} />}
            </div>
          </section>}
        </aside>
      </section>

      {toast && <div role={toast.isError ? 'alert' : 'status'} className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.isError ? 'bg-rose-700' : 'bg-emerald-700'}`}>
        {toast.isError ? <X size={18} /> : <CheckCircle2 size={18} />}{toast.message}
      </div>}
    </div>
  );
};

const QuickLink: React.FC<{ icon: React.ComponentType<{ size?: number; className?: string }>; label: string; onClick: () => void }> = ({ icon: Icon, label, onClick }) => (
  <button type="button" onClick={onClick} className="flex min-h-11 items-center justify-between rounded-xl bg-surface-2 px-4 text-left text-sm font-medium transition hover:bg-line/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
    <span className="inline-flex items-center gap-3"><Icon size={17} className="text-primary" />{label}</span><ArrowRight size={15} className="text-muted" />
  </button>
);
