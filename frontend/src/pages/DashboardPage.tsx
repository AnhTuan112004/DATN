import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  FileText,
  ChevronRight,
  CheckCircle2,
  Activity,
  Send,
  AlertTriangle,
  Briefcase,
  ArrowUpRight,
  Zap,
  Lock,
  Unlock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { payrollApi } from '../api/payroll';

interface PendingTask {
  id: string;
  name: string;
  role: string;
  department: string;
  type: string;
  detail: string;
  timeAgo: string;
  avatarBg: string;
}

const initialManagementTasks: PendingTask[] = [
  {
    id: 'req_1',
    name: 'Trần Mai Anh',
    role: 'Nhân viên kinh doanh',
    department: 'Kinh doanh',
    type: 'Nghỉ phép năm',
    detail: 'Xin nghỉ phép 2 ngày (28/10 - 29/10) giải quyết việc gia đình',
    timeAgo: '2 giờ trước',
    avatarBg: 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300',
  },
  {
    id: 'req_2',
    name: 'Lê Hoàng Long',
    role: 'Kỹ sư phần mềm',
    department: 'Công nghệ',
    type: 'Giải trình quên công',
    detail: 'Quên chấm công ca chiều ngày 26/10 do họp trực tuyến với đối tác',
    timeAgo: '4 giờ trước',
    avatarBg: 'bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300',
  },
  {
    id: 'req_3',
    name: 'Nguyễn Thu Hà',
    role: 'Chuyên viên tuyển dụng',
    department: 'Nhân sự',
    type: 'Làm thêm giờ (OT)',
    detail: 'Làm thêm 3.5 giờ hoàn thiện hồ sơ ứng viên quý 4',
    timeAgo: 'Hôm qua',
    avatarBg: 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300',
  },
];

interface MyLeaveRequest {
  id: string;
  type: string;
  duration: string;
  status: 'PENDING_MANAGER' | 'PENDING_HR' | 'APPROVED' | 'REJECTED';
  statusLabel: string;
  borderColor: string;
  textColor: string;
  createdAt: string;
}

const myDemoRequests: MyLeaveRequest[] = [
  {
    id: 'my_req_1',
    type: 'Nghỉ phép năm',
    duration: '1 ngày (30/10/2026)',
    status: 'PENDING_MANAGER',
    statusLabel: 'Chờ Quản lý duyệt',
    borderColor: 'border-l-amber-500',
    textColor: 'text-amber-700 dark:text-amber-300 font-bold',
    createdAt: 'Hôm qua lúc 15:30',
  },
  {
    id: 'my_req_2',
    type: 'Làm thêm giờ (OT)',
    duration: '3.0 giờ (Dự án Sprint 4)',
    status: 'APPROVED',
    statusLabel: 'Đã phê duyệt',
    borderColor: 'border-l-emerald-600',
    textColor: 'text-emerald-700 dark:text-emerald-300 font-bold',
    createdAt: '22/10/2026',
  },
];

const companyWeeklyAttendance = [
  { day: 'T2', onTime: 47, late: 2, leave: 1 },
  { day: 'T3', onTime: 46, late: 3, leave: 1 },
  { day: 'T4', onTime: 48, late: 1, leave: 1 },
  { day: 'T5', onTime: 45, late: 3, leave: 2 },
  { day: 'T6', onTime: 47, late: 1, leave: 2 },
  { day: 'T7', onTime: 20, late: 1, leave: 0 },
  { day: 'CN', onTime: 0, late: 0, leave: 0 },
];

const personalWeeklyAttendance = [
  { day: 'T2', hours: 8.5 },
  { day: 'T3', hours: 8.0 },
  { day: 'T4', hours: 9.0 },
  { day: 'T5', hours: 8.0 },
  { day: 'T6', hours: 8.5 },
  { day: 'T7', hours: 0 },
  { day: 'CN', hours: 0 },
];

const companyActivities = [
  {
    id: 'act_1',
    user: 'Đỗ Quang Huy',
    action: 'Chấm công vào ca thành công',
    method: 'Kiosk FaceID • Keangnam 72',
    time: '08:24',
    dot: 'bg-emerald-500',
  },
  {
    id: 'act_2',
    user: 'Trần Mai Anh',
    action: 'Gửi đơn xin nghỉ phép năm (2 ngày)',
    method: 'Cần Quản lý trực tiếp phê duyệt',
    time: '08:15',
    dot: 'bg-amber-500',
  },
  {
    id: 'act_3',
    user: 'Vũ Thị Lan',
    action: 'Chấm công vào ca (Đi muộn 12 phút)',
    method: 'GPS Mobile • Geofencing 50m',
    time: '08:42',
    dot: 'bg-rose-500',
  },
  {
    id: 'act_4',
    user: 'Nguyễn Văn An (CEO)',
    action: 'Đã khóa bảng lương Kỳ Tháng 11/2026',
    method: 'Nguyên tử · Kiểm toán hệ thống',
    time: '06/11',
    dot: 'bg-primary',
  },
];

const personalActivities = [
  {
    id: 'pact_1',
    action: 'Điểm danh vào ca hôm nay lúc 08:24',
    detail: 'Thiết bị: Kiosk FaceID số 01 • Đúng giờ',
    time: '08:24',
    dot: 'bg-emerald-500',
  },
  {
    id: 'pact_2',
    action: 'Đơn làm thêm giờ (3.0h) đã được duyệt',
    detail: 'Người phê duyệt: Nguyễn Văn An (CEO)',
    time: '23/10',
    dot: 'bg-primary',
  },
  {
    id: 'pact_3',
    action: 'Chấm công tan ca thành công',
    detail: 'GPS Mobile App • 8.5 giờ làm việc',
    time: '26/10',
    dot: 'bg-muted',
  },
];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isManager = user?.role === 'CEO' || user?.role === 'HR_MANAGER' || user?.role === 'MANAGER';

  const [tasks, setTasks] = useState<PendingTask[]>(initialManagementTasks);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isPeriodLocked, setIsPeriodLocked] = useState<boolean>(true);
  const [lockedDate, setLockedDate] = useState<string>('06/11/2026');

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    // Đồng bộ trạng thái khóa kỳ lương với CSDL
    payrollApi
      .getPeriodPayrolls('2026-11')
      .then((res) => {
        if (res.data && Array.isArray(res.data)) {
          const locked = res.data.find((p) => p.periodLockedAt);
          if (locked && locked.periodLockedAt) {
            setIsPeriodLocked(true);
            setLockedDate(new Date(locked.periodLockedAt).toLocaleDateString('vi-VN'));
          } else {
            setIsPeriodLocked(false);
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleApprove = (id: string, name: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setToastMessage(`Đã phê duyệt thành công yêu cầu của ${name}.`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleReject = (id: string, name: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setToastMessage(`Đã từ chối yêu cầu của ${name}.`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return 'sáng';
    if (hour < 18) return 'chiều';
    return 'tối';
  };

  const formatDate = () => {
    return currentTime.toLocaleDateString('vi-VN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fadeIn pb-12 font-sans select-none">

      {/* Toast thông báo phong cách Clean Minimalist */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-surface border border-line shadow-lg text-xs font-semibold text-fg animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-status-emerald shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          HEADER — Clean SaaS, Nhẹ nhàng & Tinh tế
          ═══════════════════════════════════════════════════════════════ */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-5 border-b border-line">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-primary border border-blue-200 dark:border-blue-900 font-mono text-[11px] font-semibold uppercase tracking-wider">
              <span className="sm:hidden">QUẢN TRỊ DOANH NGHIỆP</span>
              <span className="hidden sm:inline">HỆ THỐNG QUẢN TRỊ DOANH NGHIỆP</span>
            </span>
            <span className="text-xs font-medium text-muted">
              · {formatDate()}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-fg leading-tight tracking-tight text-balance">
            Chào buổi {getGreeting()},{' '}
            <span className="text-primary">
              {user?.fullName?.split(' ').slice(-1)[0] || 'bạn'}
            </span>!
          </h1>

          <p className="text-sm text-muted font-normal max-w-2xl leading-relaxed">
            {isManager
              ? tasks.length > 0
                ? `Hôm nay có ${tasks.length} đơn đang chờ bạn phê duyệt. Toàn doanh nghiệp có 48/50 nhân sự đã có mặt đúng giờ.`
                : 'Toàn bộ đơn từ đã được xử lý xong. Chúc bạn một ngày điều hành hiệu quả!'
              : 'Theo dõi tiến độ chấm công, số dư phép năm và phiếu lương chính thức theo chuẩn pháp lý 2026.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={() => navigate('/leave-requests')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium text-fg bg-surface hover:bg-surface-2 border border-line shadow-sm transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-muted" />
            Tạo đơn từ
          </button>
          <button
            onClick={() => navigate('/attendance')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-primary hover:bg-blue-700 border border-transparent shadow-sm transition-all cursor-pointer"
          >
            <Clock className="w-4 h-4" />
            Chấm công ngay
          </button>
        </div>
      </header>

      {/* ═══════════════════════════════════════════════════════════════
          BENTO KHOẢNH KHẮC CHÍNH: CÁC THẺ CARD TRẮNG SẠCH SẼ, DỊU MẮT
          ═══════════════════════════════════════════════════════════════ */}
      {isManager ? (
        <section className="grid grid-cols-12 gap-5">

          {/* ── 1. CARD CHẤM CÔNG HÔM NAY (Nền trắng, viền nhẹ, donut tinh tế) ── */}
          <div className="col-span-12 lg:col-span-6 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-line pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary shrink-0" />
                Chấm công hôm nay · Ca sáng
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 text-xs font-mono font-bold self-start sm:self-auto whitespace-nowrap">
                48/50 CÓ MẶT (96%)
              </span>
            </div>

            {/* Vòng Donut SVG chuẩn mực */}
            <div className="my-5 flex flex-col sm:flex-row items-center justify-center gap-8">
              <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                  {/* Nền vòng xám mờ */}
                  <circle
                    cx="80"
                    cy="80"
                    r="62"
                    fill="none"
                    stroke="var(--line)"
                    strokeWidth="11"
                  />
                  {/* Cung Đúng Giờ: 45/50 (90%) — Xanh Primary */}
                  <circle
                    cx="80"
                    cy="80"
                    r="62"
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="11"
                    strokeDasharray="350.6 389.55"
                    strokeDashoffset="0"
                    strokeLinecap="round"
                  />
                  {/* Cung Đi Muộn: 2/50 (4%) — Hổ phách Amber */}
                  <circle
                    cx="80"
                    cy="80"
                    r="62"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="11"
                    strokeDasharray="15.58 389.55"
                    strokeDashoffset="-350.6"
                    strokeLinecap="round"
                  />
                  {/* Cung Nghỉ Phép: 3/50 (6%) — Tím dịu Indigo */}
                  <circle
                    cx="80"
                    cy="80"
                    r="62"
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth="11"
                    strokeDasharray="23.37 389.55"
                    strokeDashoffset="-366.18"
                    strokeLinecap="round"
                  />
                </svg>

                {/* Nhãn 48/50 ở giữa vòng */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl sm:text-5xl font-extrabold text-fg font-mono tracking-tight">
                      48
                    </span>
                    <span className="text-base sm:text-lg font-bold text-muted ml-1">
                      /50
                    </span>
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-mono font-bold uppercase tracking-wider text-muted mt-0.5">
                    CÓ MẶT
                  </span>
                </div>
              </div>

              {/* Chú giải phân bổ */}
              <div className="space-y-2.5 w-full sm:w-auto min-w-[210px]">
                <div className="flex items-center justify-between gap-4 bg-surface-2 border border-line px-3.5 py-2 rounded-xl">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-fg whitespace-nowrap">Đúng giờ</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-fg whitespace-nowrap">45 người (90%)</span>
                </div>

                <div className="flex items-center justify-between gap-4 bg-surface-2 border border-line px-3.5 py-2 rounded-xl">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-xs font-semibold text-fg whitespace-nowrap">Đi muộn</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-fg whitespace-nowrap">2 người (4%)</span>
                </div>

                <div className="flex items-center justify-between gap-4 bg-surface-2 border border-line px-3.5 py-2 rounded-xl">
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
                    <span className="text-xs font-semibold text-fg whitespace-nowrap">Nghỉ phép</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-fg whitespace-nowrap">3 người (6%)</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between text-xs font-medium text-muted">
              <span>Ca hành chính: 08:30 – 17:30 · Ân hạn: 08:45</span>
              <button
                onClick={() => navigate('/attendance')}
                className="font-bold text-primary hover:underline transition cursor-pointer"
              >
                Nhật ký chi tiết →
              </button>
            </div>
          </div>

          {/* ── 2. CARD ĐƠN CHỜ PHÊ DUYỆT ── */}
          <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Chờ phê duyệt
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
              </div>

              <div className="mt-4">
                <p className="text-5xl sm:text-6xl font-extrabold text-fg font-mono tracking-tight leading-none">
                  {tasks.length}
                </p>
                <p className="text-xs font-bold text-fg mt-2 uppercase tracking-wide">
                  {tasks.length > 0 ? `${tasks.length} đơn cần xử lý hôm nay` : 'Đã duyệt toàn bộ đơn'}
                </p>
                <p className="text-xs text-muted mt-2 leading-relaxed font-normal">
                  Bao gồm nghỉ phép năm, giải trình chấm công và làm thêm giờ (OT) từ các phòng ban.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-line mt-4">
              <button
                onClick={() => navigate('/leave-requests')}
                className="w-full py-2.5 bg-surface-2 hover:bg-line/40 text-fg font-semibold text-xs rounded-xl border border-line flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>Xem hàng đợi duyệt</span>
                <ArrowUpRight className="w-4 h-4 text-muted" />
              </button>
            </div>
          </div>

          {/* ── 3. CARD KỲ BẢNG LƯƠNG 2026 ── */}
          <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-primary" />
                  Bảng lương 2026
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1 ${
                  isPeriodLocked 
                    ? 'bg-slate-100 dark:bg-slate-800 text-muted border-line' 
                    : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                }`}>
                  {isPeriodLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  {isPeriodLocked ? 'ĐÃ KHÓA KỲ' : 'ĐANG MỞ'}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-2xl sm:text-3xl font-extrabold text-fg leading-tight tracking-tight">
                  Tháng 11/2026
                </p>
                <p className="text-xs font-medium text-muted mt-1">
                  Khóa kỳ: {lockedDate}
                </p>
                <div className="mt-3 p-3 bg-surface-2 border border-line rounded-xl text-xs space-y-1">
                  <p className="font-bold text-fg text-xs">Luật Thuế 2026:</p>
                  <p className="text-muted text-xs leading-relaxed font-normal">
                    Biểu 5 bậc · Giảm trừ 15.5M/6.2M · Toàn bộ tiền OT Điều 98 miễn thuế TNCN.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-line mt-4">
              <button
                onClick={() => navigate('/payrolls')}
                className="w-full py-2.5 bg-surface-2 hover:bg-line/40 text-fg font-semibold text-xs rounded-xl border border-line flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <span>Chi tiết bảng lương</span>
                <ArrowUpRight className="w-4 h-4 text-muted" />
              </button>
            </div>
          </div>
        </section>
      ) : (
        /* ── Employee view: Cards trắng dịu mắt ── */
        <section className="grid grid-cols-12 gap-5">
          {/* Chấm công hôm nay */}
          <div className="col-span-12 sm:col-span-5 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-primary" /> Vào ca hôm nay
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 text-[11px] font-mono font-bold">
                ĐÚNG GIỜ
              </span>
            </div>
            <div className="my-3">
              <p className="text-5xl sm:text-6xl font-extrabold text-fg font-mono tracking-tight leading-none">08:24</p>
              <p className="text-xs font-medium text-muted mt-2">Ca hành chính: 08:30 – 17:30 · Ân hạn đến 08:45</p>
            </div>
            <div className="pt-3 border-t border-line text-xs font-medium text-muted">
              Ghi nhận qua: Kiosk FaceID • Keangnam 72
            </div>
          </div>

          {/* Số dư phép năm */}
          <div className="col-span-6 sm:col-span-3 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-muted block border-b border-line pb-2.5">
              Phép năm còn lại
            </span>
            <div className="my-2">
              <p className="text-4xl sm:text-5xl font-extrabold text-fg font-mono leading-none">
                {user?.leaveBalance?.annualRemaining ?? 10}
                <span className="text-xl font-bold text-muted ml-1">ngày</span>
              </p>
              <p className="text-xs font-medium text-muted mt-2">
                Đã dùng {user?.leaveBalance?.annualUsed ?? 2} / {user?.leaveBalance?.annualTotal ?? 12} ngày
              </p>
            </div>
            <div className="pt-3 border-t border-line">
              <button
                onClick={() => navigate('/leave-requests')}
                className="text-xs font-bold text-primary hover:underline transition cursor-pointer"
              >
                Gửi đơn xin nghỉ phép →
              </button>
            </div>
          </div>

          {/* Phiếu lương tháng này */}
          <div className="col-span-6 sm:col-span-4 bg-surface border border-line rounded-2xl p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between border-b border-line pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-primary" /> Phiếu lương T11
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-muted border border-line text-[10px] font-mono font-bold">
                {isPeriodLocked ? 'ĐÃ KHÓA' : 'ĐANG MỞ'}
              </span>
            </div>
            <div className="my-2">
              <p className="text-xl sm:text-2xl font-extrabold text-fg leading-tight">Bảng Lương 2026</p>
              <p className="text-xs font-medium text-muted mt-1">Biểu 5 bậc mới · Miễn thuế OT Điều 98</p>
            </div>
            <div className="pt-3 border-t border-line">
              <button
                onClick={() => navigate('/payrolls')}
                className="w-full py-2 bg-surface-2 hover:bg-line/40 text-fg font-semibold text-xs rounded-xl border border-line flex items-center justify-center gap-1 transition cursor-pointer"
              >
                Xem chi tiết phiếu lương <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          KHỐI 2: 2 CỘT — DANH SÁCH VIỆC CẦN DUYỆT + BIỂU ĐỒ BARCHART
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* CỘT TRÁI (7 CỘT): DANH SÁCH PHÊ DUYỆT / ĐƠN TỪ + DÒNG THỜI GIAN */}
        <div className="lg:col-span-7 space-y-6">
          {isManager ? (
            <section className="bg-surface border border-line rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-fg flex items-center gap-2">
                    Việc cần phê duyệt
                    {tasks.length > 0 && (
                      <span className="px-2 py-0.5 text-xs font-mono font-bold bg-blue-50 dark:bg-blue-950/40 text-primary border border-blue-200 dark:border-blue-900 rounded-full">
                        {tasks.length}
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-muted mt-0.5 font-normal">Nghỉ phép năm, OT, và giải trình chấm công của cấp dưới</p>
                </div>
                <button
                  onClick={() => navigate('/leave-requests')}
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 transition cursor-pointer"
                >
                  Xem tất cả <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-line">
                {tasks.length === 0 ? (
                  <div className="py-12 text-center space-y-2 bg-surface">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-status-emerald" />
                    <p className="text-sm font-bold text-fg">Không còn đơn chờ duyệt</p>
                    <p className="text-xs text-muted">Đã hoàn tất xử lý mọi đơn từ trong ca làm việc hôm nay.</p>
                  </div>
                ) : (
                  tasks.map((task) => (
                    <div key={task.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-surface-2/60 transition">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold flex items-center justify-center text-sm shrink-0 mt-0.5">
                          {task.name.charAt(0)}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-fg">{task.name}</span>
                            <span className="text-muted">·</span>
                            <span className="text-xs font-medium text-muted">{task.department}</span>
                            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-surface-2 text-muted border border-line">
                              {task.type}
                            </span>
                          </div>
                          <p className="text-xs text-muted leading-relaxed font-normal">{task.detail}</p>
                          <p className="text-[11px] font-mono text-muted">Gửi {task.timeAgo}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <button
                          onClick={() => handleReject(task.id, task.name)}
                          className="px-3 py-1.5 rounded-lg border border-line text-xs font-medium text-fg hover:bg-surface-2 transition cursor-pointer"
                        >
                          Từ chối
                        </button>
                        <button
                          onClick={() => handleApprove(task.id, task.name)}
                          className="px-3.5 py-1.5 rounded-lg bg-primary hover:bg-blue-700 text-xs font-medium text-white shadow-sm transition cursor-pointer"
                        >
                          Phê duyệt
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          ) : (
            <section className="bg-surface border border-line rounded-2xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-line bg-surface-2 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-fg">Đơn từ gần đây của tôi</h2>
                  <p className="text-xs text-muted mt-0.5 font-normal">Tiến độ phê duyệt nghỉ phép & làm thêm giờ OT</p>
                </div>
                <button
                  onClick={() => navigate('/leave-requests')}
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 transition cursor-pointer"
                >
                  Xem tất cả <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-line">
                {myDemoRequests.map((req) => (
                  <div
                    key={req.id}
                    className={`flex items-center justify-between gap-4 pl-5 pr-6 py-4 border-l-4 ${req.borderColor} hover:bg-surface-2/60 transition`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-fg">{req.type}</span>
                        <span className="text-muted">·</span>
                        <span className="text-xs font-medium text-fg/80">{req.duration}</span>
                      </div>
                      <p className="text-[11px] text-muted font-mono">{req.createdAt}</p>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-md bg-surface-2 border border-line ${req.textColor}`}>
                      {req.statusLabel}
                    </span>
                  </div>
                ))}
              </div>

              <div className="px-6 py-3.5 border-t border-line bg-surface-2 flex items-center justify-between">
                <span className="text-xs text-muted font-medium">Cần nộp đơn nghỉ phép hoặc giải trình chấm công?</span>
                <button
                  onClick={() => navigate('/leave-requests')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-blue-700 text-white text-xs font-semibold border border-transparent shadow-sm transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Gửi đơn mới
                </button>
              </div>
            </section>
          )}

          {/* Dòng thời gian hoạt động */}
          <section className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-fg flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                {isManager ? 'Hoạt động toàn doanh nghiệp' : 'Lịch sử hoạt động của tôi'}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 font-mono font-bold text-[10px]">
                TRỰC TIẾP
              </span>
            </div>

            <div className="space-y-0 relative">
              <div className="absolute left-[7px] top-2 bottom-2 w-0.5 bg-line" />
              {(isManager ? companyActivities : personalActivities).map((act: any) => (
                <div key={act.id} className="flex items-start gap-4 py-3 relative">
                  <span className={`w-3.5 h-3.5 rounded-full border border-line shrink-0 mt-0.5 z-10 ${act.dot}`} />
                  <div className="flex items-start justify-between gap-3 w-full min-w-0">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-fg leading-snug">
                        {isManager ? <><span className="text-primary font-semibold">{act.user}</span> — {act.action}</> : act.action}
                      </p>
                      <p className="text-[11px] text-muted mt-0.5 font-normal">
                        {isManager ? act.method : act.detail}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted shrink-0 font-mono pt-0.5">
                      {act.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* CỘT PHẢI (5 CỘT): BIỂU ĐỒ BARCHART */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-surface border border-line rounded-2xl p-6 shadow-sm">
            <div className="mb-4 pb-3 border-b border-line">
              <h2 className="text-base font-bold text-fg">
                {isManager ? 'Chấm công 7 ngày qua' : 'Giờ công tuần này'}
              </h2>
              <p className="text-xs text-muted mt-0.5 font-normal">
                {isManager ? 'Đúng giờ, đi muộn và nghỉ phép toàn doanh nghiệp' : 'Giờ làm việc thực tế ghi nhận qua Kiosk FaceID & GPS'}
              </p>
            </div>

            {isManager && (
              <div className="flex items-center gap-4 mb-4 text-xs font-medium">
                <div className="flex items-center gap-1.5 text-fg">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Đúng giờ
                </div>
                <div className="flex items-center gap-1.5 text-fg">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Đi muộn
                </div>
                <div className="flex items-center gap-1.5 text-fg">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Nghỉ phép
                </div>
              </div>
            )}

            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                {isManager ? (
                  <BarChart data={companyWeeklyAttendance} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted)', fontWeight: 500 }} axisLine={{ stroke: 'var(--line)', strokeWidth: 1 }} tickLine={false} />
                    <YAxis allowDecimals={false} domain={[0, 55]} tick={{ fontSize: 11, fill: 'var(--muted)', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'var(--surface-2)', opacity: 0.5 }}
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="p-3 rounded-xl bg-surface border border-line shadow-lg text-xs space-y-1.5 font-sans">
                              <p className="font-bold text-fg border-b border-line pb-1">{label}</p>
                              <p className="text-fg font-medium flex items-center justify-between gap-4">
                                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" /> Đúng giờ:</span>
                                <strong className="font-mono text-fg">{payload[0]?.value}</strong>
                              </p>
                              <p className="text-fg font-medium flex items-center justify-between gap-4">
                                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" /> Đi muộn:</span>
                                <strong className="font-mono text-fg">{payload[1]?.value}</strong>
                              </p>
                              <p className="text-fg font-medium flex items-center justify-between gap-4">
                                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" /> Nghỉ phép:</span>
                                <strong className="font-mono text-fg">{payload[2]?.value}</strong>
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="onTime" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={18} />
                    <Bar dataKey="late" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={18} />
                    <Bar dataKey="leave" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  </BarChart>
                ) : (
                  <BarChart data={personalWeeklyAttendance} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--line)" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--muted)', fontWeight: 500 }} axisLine={{ stroke: 'var(--line)', strokeWidth: 1 }} tickLine={false} />
                    <YAxis allowDecimals={false} domain={[0, 10]} tick={{ fontSize: 11, fill: 'var(--muted)', fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      cursor={{ fill: 'var(--surface-2)', opacity: 0.5 }}
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          const h = Number(payload[0]?.value);
                          return (
                            <div className="p-3 rounded-xl bg-surface border border-line shadow-lg text-xs font-sans">
                              <p className="font-bold text-fg mb-1">{label}</p>
                              <p className="text-primary font-semibold">
                                {h > 0 ? `${h} giờ làm việc` : 'Nghỉ ca'}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="hours" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={24} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </section>

          {/* Quick info card phong cách tinh tế */}
          <div className="p-5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/50 space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-primary px-2.5 py-0.5 rounded-full bg-white dark:bg-surface border border-blue-200 dark:border-blue-800 inline-block">
              ĐIỂM NHẤN PHÁP LÝ 2026
            </span>
            <p className="text-sm font-bold text-fg">
              Áp dụng Biểu thuế lũy tiến 5 bậc &amp; Điều 98 BLLĐ
            </p>
            <p className="text-xs text-muted leading-relaxed font-normal">
              Toàn bộ tiền lương làm thêm giờ (OT) hợp lệ được miễn thuế TNCN. Các khoản giảm trừ bản thân (15.5M) và người phụ thuộc (6.2M) tự động tính toán chính xác trên từng kỳ lương.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
