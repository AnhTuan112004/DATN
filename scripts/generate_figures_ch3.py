import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, Polygon

OUT_DIR = r'c:\K23CNT1\DANT\DATN\docs\report\images'
os.makedirs(OUT_DIR, exist_ok=True)

plt.rcParams['font.family'] = 'DejaVu Sans'
plt.rcParams['axes.unicode_minus'] = False

# Color tokens aligned with NTU academic style + subtle clean hierarchy
NAVY = '#102C57'
BLUE = '#1D4ED8'
SLATE = '#334155'
MUTED = '#64748B'
BG_LIGHT = '#F8FAFC'
BORDER = '#94A3B8'


def draw_uml_package(ax, x, y, w, h, title, items, header_color='#DBEAFE', body_color='#FFFFFF', border_color='#1E40AF', tab_w=None, dashed=False, title_size=9.0, item_size=7.6):
    """Draw a standard UML 2.5 Package (small tab on top-left + main rectangle)."""
    if tab_w is None:
        tab_w = min(w * 0.90, max(len(title) * 0.128 + 0.45, 1.5))
    else:
        tab_w = min(w * 0.92, max(tab_w, len(title) * 0.125 + 0.35))
    tab_h = 0.35
    ls = '--' if dashed else '-'

    tab = patches.Rectangle((x, y + h - tab_h), tab_w, tab_h, linewidth=1.4, edgecolor=border_color, facecolor=header_color, linestyle=ls, zorder=3)
    ax.add_patch(tab)
    body = patches.Rectangle((x, y), w, h - tab_h, linewidth=1.4, edgecolor=border_color, facecolor=body_color, linestyle=ls, zorder=3)
    ax.add_patch(body)

    ax.text(x + tab_w / 2, y + h - tab_h / 2, title, ha='center', va='center', fontsize=title_size, fontweight='bold', color=NAVY, zorder=4)
    if items:
        body_text = '\n'.join(items)
        ax.text(x + w / 2, y + (h - tab_h) / 2, body_text, ha='center', va='center', fontsize=item_size, color=SLATE, linespacing=1.35, zorder=4)


def draw_arrow(ax, x1, y1, x2, y2, label='', style='->', dashed=True, color='#475569', rad=0.0, label_pos=0.5, label_offset=(0, 0.12)):
    ls = '--' if dashed else '-'
    conn = f'arc3,rad={rad}'
    ax.annotate(
        '',
        xy=(x2, y2),
        xytext=(x1, y1),
        arrowprops=dict(
            arrowstyle='->' if style == '->' else '-|>',
            linestyle=ls,
            color=color,
            lw=1.3,
            connectionstyle=conn,
            shrinkA=2,
            shrinkB=2,
        ),
        zorder=2,
    )
    if label:
        mx = x1 + (x2 - x1) * label_pos + label_offset[0]
        my = y1 + (y2 - y1) * label_pos + label_offset[1]
        ax.text(
            mx, my, label,
            ha='center', va='center',
            fontsize=7.2, style='italic', color='#334155',
            bbox=dict(boxstyle='round,pad=0.14', facecolor='white', edgecolor='none', alpha=0.88),
            zorder=5,
        )


def make_hinh3_1():
    fig, ax = plt.subplots(figsize=(11.5, 7.6), dpi=300)
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 10.2)
    ax.axis('off')

    ax.text(7.0, 9.85, 'KIẾN TRÚC PHÂN TẦNG TỔNG QUAN HỆ THỐNG PEOPLEINSIGHT AI (UML PACKAGE)',
            ha='center', va='center', fontsize=12.5, fontweight='bold', color=NAVY)
    ax.text(7.0, 9.48, 'Quy tắc bất biến: Phụ thuộc một chiều từ trên xuống (Top-Down Acyclic) — Không phụ thuộc vòng, không nhảy cóc tầng',
            ha='center', va='center', fontsize=8.5, style='italic', color=MUTED)

    # Tier horizontal guide bands
    tiers = [
        (7.7, 1.45, 'TẦNG 1: TRÌNH BÀY\n(Presentation)', '#EFF6FF', '#BFDBFE'),
        (5.9, 1.45, 'TẦNG 2: GIAO TIẾP API\n& BẢO MẬT (API Tier)', '#F0FDF4', '#BBF7D0'),
        (4.1, 1.45, 'TẦNG 3: NGHIỆP VỤ\n& AI ENGINE (Service)', '#FFF7ED', '#FED7AA'),
        (2.3, 1.45, 'TẦNG 4: TRUY CẬP DỮ LIỆU\n& TENANT (Data Access)', '#FAF5FF', '#E9D5FF'),
        (0.5, 1.45, 'TẦNG 5: LƯU TRỮ BỀN VỮNG\n(Persistence & Infra)', '#F1F5F9', '#CBD5E1'),
    ]
    for ty, th, tlabel, tbg, tborder in tiers:
        band = FancyBboxPatch((0.25, ty), 13.5, th, boxstyle='round,pad=0.06,rounding_size=0.12',
                              facecolor=tbg, edgecolor=tborder, linewidth=1.1, zorder=1)
        ax.add_patch(band)
        ax.text(1.45, ty + th / 2, tlabel, ha='center', va='center', fontsize=8.2, fontweight='bold', color=NAVY, zorder=2)

    # Layer 1 Packages
    draw_uml_package(ax, 3.0, 7.85, 3.1, 1.15, 'frontend.web_spa',
                     ['React 19 + TypeScript + Vite', 'Paper & Ink UI, Socket Client'],
                     header_color='#DBEAFE', border_color='#1D4ED8', tab_w=2.1)
    draw_uml_package(ax, 6.6, 7.85, 3.1, 1.15, 'frontend.kiosk_biometric',
                     ['MediaPipe Face Landmarker', 'Liveness 2 bước + Descriptor 128D'],
                     header_color='#DBEAFE', border_color='#1D4ED8', tab_w=2.3)
    draw_uml_package(ax, 10.2, 7.85, 3.1, 1.15, 'frontend.portal_public',
                     ['Landing Page & Cổng Ứng viên', 'Nộp CV trực tuyến (/careers)'],
                     header_color='#DBEAFE', border_color='#1D4ED8', tab_w=2.2)

    # Layer 2 Packages
    draw_uml_package(ax, 3.0, 6.05, 4.7, 1.15, 'backend.routes_middleware',
                     ['Express 5 Router (14 module API)', 'JWT Auth, Kiosk SHA-256 Auth, RBAC, RateLimiter'],
                     header_color='#DCFCE7', border_color='#15803D', tab_w=2.7)
    draw_uml_package(ax, 8.2, 6.05, 5.1, 1.15, 'backend.controllers_validations',
                     ['13 Controllers điều phối HTTP Request/Response', 'Zod .strict() Input Sanitization & Chống Mass Assignment'],
                     header_color='#DCFCE7', border_color='#15803D', tab_w=3.0)

    # Layer 3 Packages
    draw_uml_package(ax, 3.0, 4.25, 3.2, 1.15, 'backend.core_services',
                     ['Auth, Users, Departments', 'Leave (2 cấp), Attendance, Company'],
                     header_color='#FFEDD5', border_color='#C2410C', tab_w=2.2)
    draw_uml_package(ax, 6.5, 4.25, 3.2, 1.15, 'backend.payroll_engine',
                     ['Calc 3 bước (Pháp lý 2026)', 'PolicyResolver & Lock Period'],
                     header_color='#FFEDD5', border_color='#C2410C', tab_w=2.3)
    draw_uml_package(ax, 10.0, 4.25, 3.3, 1.15, 'backend.ai_biometric_ml',
                     ['FaceMatching 1:N + AES-256-GCM', 'Gemini Chatbot (PA A) & Attrition ML'],
                     header_color='#FFEDD5', border_color='#C2410C', tab_w=2.5)

    # Layer 4 Packages
    draw_uml_package(ax, 3.0, 2.45, 4.7, 1.15, 'backend.tenant_isolation',
                     ['AsyncLocalStorage (tenantStore)', 'tenantPlugin Fail-Closed (Read/Write & Immutable companyId)'],
                     header_color='#F3E8FF', border_color='#7E22CE', tab_w=2.5)
    draw_uml_package(ax, 8.2, 2.45, 5.1, 1.15, 'backend.models',
                     ['Mongoose 8 ODM Schemas', 'Đúng 11 Collections (9 P0 + 2 P1) & Composite Indexes'],
                     header_color='#F3E8FF', border_color='#7E22CE', tab_w=2.0)

    # Layer 5 Packages
    draw_uml_package(ax, 3.0, 0.65, 4.7, 1.15, 'infra.mongodb_atlas',
                     ['MongoDB Document Database', 'ACID Transactions (Leave/Payroll Lock)'],
                     header_color='#E2E8F0', border_color='#475569', tab_w=2.1)
    draw_uml_package(ax, 8.2, 0.65, 5.1, 1.15, 'infra.external_realtime',
                     ['Socket.io Rooms, Node-Cron Jobs, Gmail SMTP (OTP)', 'Google Gemini API (Function Calling Mode ANY)'],
                     header_color='#E2E8F0', border_color='#475569', tab_w=2.4)

    # Top-down strictly acyclic dependency arrows (only adjacent tiers)
    # T1 -> T2
    draw_arrow(ax, 4.55, 7.85, 4.55, 7.20, '<<use>> HTTPS/JSON', color='#1E40AF', label_offset=(0.75, 0.02))
    draw_arrow(ax, 8.15, 7.85, 6.40, 7.20, '', color='#1E40AF')
    draw_arrow(ax, 11.75, 7.85, 10.60, 7.20, '<<use>> REST', color='#1E40AF', label_offset=(0.55, 0.02))

    # T2 -> T3
    draw_arrow(ax, 5.35, 6.05, 4.60, 5.40, '<<invoke>>', color='#15803D', label_offset=(-0.45, 0.02))
    draw_arrow(ax, 9.80, 6.05, 8.10, 5.40, '<<call>>', color='#15803D', label_offset=(0.35, 0.04))
    draw_arrow(ax, 11.40, 6.05, 11.65, 5.40, '<<call>>', color='#15803D', label_offset=(0.45, 0.02))

    # T3 -> T4
    draw_arrow(ax, 4.60, 4.25, 4.90, 3.60, '<<enforce>>', color='#C2410C', label_offset=(-0.55, 0.02))
    draw_arrow(ax, 8.10, 4.25, 9.50, 3.60, '<<query>>', color='#C2410C', label_offset=(0.45, 0.03))
    draw_arrow(ax, 11.65, 4.25, 11.20, 3.60, '<<query>>', color='#C2410C', label_offset=(0.55, 0.02))

    # T4 -> T5
    draw_arrow(ax, 5.35, 2.45, 5.35, 1.80, '<<persist>>', color='#7E22CE', label_offset=(0.55, 0.02))
    draw_arrow(ax, 10.50, 2.45, 6.80, 1.80, '', color='#7E22CE')
    draw_arrow(ax, 10.85, 2.45, 10.85, 1.80, '<<notify / AI>>', color='#475569', label_offset=(0.70, 0.02))

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, 'hinh3_1_package_tong_quat.png'), bbox_inches='tight', dpi=300)
    plt.close(fig)


def make_hinh3_2():
    fig, ax = plt.subplots(figsize=(12.2, 8.2), dpi=300)
    ax.set_xlim(0, 15)
    ax.set_ylim(0, 10.6)
    ax.axis('off')

    ax.text(7.5, 10.25, 'THIẾT KẾ CHI TIẾT CÁC GÓI CHỨC NĂNG (FRONTEND & BACKEND PACKAGES)',
            ha='center', va='center', fontsize=12.5, fontweight='bold', color=NAVY)

    # Left container: Frontend SPA
    fe_box = FancyBboxPatch((0.3, 0.5), 4.7, 9.3, boxstyle='round,pad=0.06,rounding_size=0.14',
                            facecolor='#F8FAFC', edgecolor='#2563EB', linewidth=1.6, zorder=1)
    ax.add_patch(fe_box)
    ax.text(2.65, 9.5, 'CLIENT: frontend/src/', ha='center', va='center', fontsize=10.5, fontweight='bold', color='#1E40AF')

    draw_uml_package(ax, 0.55, 7.85, 4.2, 1.30, 'pages/ & features/',
                     ['DashboardPage, UsersPage, KioskPage', 'AttendancePage, LeaveRequestsPage, PayrollPage', 'AttritionAnalyticsPage, RecruitmentPage'],
                     header_color='#DBEAFE', border_color='#1D4ED8', item_size=7.4)
    draw_uml_package(ax, 0.55, 6.15, 4.2, 1.25, 'components/',
                     ['layout/AppLayout, common/CommandPalette', 'auth/Change&ForgotPasswordModal', 'chat/ChatWidget, notifications/Bell'],
                     header_color='#DBEAFE', border_color='#1D4ED8', item_size=7.4)
    draw_uml_package(ax, 0.55, 4.45, 4.2, 1.25, 'context/ & hooks/',
                     ['AuthContext (JWT + Refresh)', 'SocketContext (Realtime Tenant Rooms)', 'ThemeContext (Light/Dark Paper & Ink)'],
                     header_color='#E0E7FF', border_color='#4338CA', item_size=7.4)
    draw_uml_package(ax, 0.55, 2.75, 4.2, 1.25, 'api/ & utils/',
                     ['apiClient (Axios Interceptors + Retry)', 'payrollApi, attendanceApi, chatApi', 'DOMPurify Markdown Sanitizer'],
                     header_color='#E0E7FF', border_color='#4338CA', item_size=7.4)
    draw_uml_package(ax, 0.55, 0.90, 4.2, 1.35, 'theme/ & types/',
                     ['tokens.css (Paper & Ink Palette)', 'index.css (Neo-brutal Borders/Shadows)', 'TypeScript Domain Interfaces'],
                     header_color='#F1F5F9', border_color='#475569', item_size=7.4)

    # Vertical dependencies inside Frontend
    for y_top, y_bot in [(7.85, 7.40), (6.15, 5.70), (4.45, 4.00), (2.75, 2.25)]:
        draw_arrow(ax, 2.65, y_top, 2.65, y_bot, '<<use>>', color='#1D4ED8', label_offset=(0.45, 0.0))

    # Right container: Backend Node.js + Express 5
    be_box = FancyBboxPatch((5.5, 0.5), 9.2, 9.3, boxstyle='round,pad=0.06,rounding_size=0.14',
                            facecolor='#F8FAFC', edgecolor='#0F766E', linewidth=1.6, zorder=1)
    ax.add_patch(be_box)
    ax.text(10.1, 9.5, 'SERVER: backend/src/', ha='center', va='center', fontsize=10.5, fontweight='bold', color='#0F766E')

    # Row 1 Backend: routes, middleware, validations
    draw_uml_package(ax, 5.8, 7.85, 2.7, 1.30, 'routes/ (14 files)',
                     ['authRoutes, userRoutes', 'kioskRoutes, payrollRoutes', 'aiRoutes, analyticsRoutes...'],
                     header_color='#CCFBF1', border_color='#0F766E', item_size=7.2)
    draw_uml_package(ax, 8.75, 7.85, 2.8, 1.30, 'middleware/',
                     ['auth.js (JWT), kioskAuth.js', 'rbac.js (canAccess)', 'rateLimiter, audit, upload'],
                     header_color='#CCFBF1', border_color='#0F766E', item_size=7.2)
    draw_uml_package(ax, 11.8, 7.85, 2.6, 1.30, 'validations/',
                     ['Zod .strict() Schemas', 'Kiểm tra ObjectId &', 'Chống Mass Assignment'],
                     header_color='#CCFBF1', border_color='#0F766E', item_size=7.2)

    # Row 2 Backend: controllers & jobs
    draw_uml_package(ax, 5.8, 5.95, 5.75, 1.35, 'controllers/ (13 Controllers)',
                     ['authController, userController, departmentController, companyController',
                      'attendanceController, faceEnrollmentController, leaveRequestController',
                      'payrollController, analyticsController, aiController, recruitmentController'],
                     header_color='#DCFCE7', border_color='#15803D', item_size=7.3)
    draw_uml_package(ax, 11.8, 5.95, 2.6, 1.35, 'jobs/ & socket.js',
                     ['Node-Cron nhắc hết hạn HĐ', 'Đánh dấu vắng mặt tự động', 'Socket.io Tenant Rooms'],
                     header_color='#FEF9C3', border_color='#A16207', item_size=7.2)

    # Row 3 Backend: services, payroll, ai
    draw_uml_package(ax, 5.8, 3.85, 3.0, 1.55, 'services/ (Core)',
                     ['authService, emailService', 'kioskChallenge & FaceMatching', 'leaveRequestService (2 cấp)', 'attritionPredictor & recruitment'],
                     header_color='#FFEDD5', border_color='#C2410C', item_size=7.2)
    draw_uml_package(ax, 9.0, 3.85, 2.65, 1.55, 'services/payroll/',
                     ['calc.js (Công thức 2026)', 'policyResolver.js (2 mốc)', 'payrollAggregationService', 'payrollService (Lock/Run)'],
                     header_color='#FFEDD5', border_color='#C2410C', item_size=7.2)
    draw_uml_package(ax, 11.85, 3.85, 2.55, 1.55, 'ai/',
                     ['gemini.js (@google/genai)', 'chat.service.js (Mode ANY)', 'tools/ & templates/ (PA A)', 'document.service (CV ATS)'],
                     header_color='#FEE2E2', border_color='#B91C1C', item_size=7.2)

    # Row 4 Backend: plugins, models, config
    draw_uml_package(ax, 5.8, 1.0, 2.8, 2.1, 'plugins/ & context',
                     ['tenantPlugin.js', 'AsyncLocalStorage', 'Hook pre(validate/find)', 'Chặn sửa companyId', 'sanitizeFilter = true'],
                     header_color='#F3E8FF', border_color='#7E22CE', item_size=7.3)
    draw_uml_package(ax, 8.85, 1.0, 3.1, 2.1, 'models/ (11 Schemas)',
                     ['9 P0: Company, User,', 'FaceTemplate, Department,', 'AttendanceLog, LeaveRequest,', 'Payroll, Notification, AuditLog', '2 P1: PolicyChunk, JobPosting'],
                     header_color='#F3E8FF', border_color='#7E22CE', item_size=7.2)
    draw_uml_package(ax, 12.2, 1.0, 2.2, 2.1, 'config/',
                     ['env.js (AES Key,', 'SMTP, Gemini Key)', 'constants.js (ROLES,', 'TOOLS, AUDIT_ACTIONS)', 'db.js (Mongo URI)'],
                     header_color='#E2E8F0', border_color='#475569', item_size=7.2)

    # Cross boundary: Frontend api/ -> Backend routes/
    draw_arrow(ax, 4.75, 3.45, 5.80, 8.45, 'HTTPS / Bearer JWT', color='#2563EB', rad=-0.12, label_pos=0.42, label_offset=(0.0, 0.25))

    # Backend internal top-down dependencies
    draw_arrow(ax, 8.50, 8.50, 8.75, 8.50, '', color='#0F766E')
    draw_arrow(ax, 7.20, 7.85, 7.20, 7.30, '<<dispatch>>', color='#0F766E', label_offset=(0.55, 0.0))
    draw_arrow(ax, 12.80, 7.85, 10.60, 7.30, '<<validate>>', color='#0F766E', label_offset=(0.65, 0.04))

    draw_arrow(ax, 7.40, 5.95, 7.30, 5.40, '<<use>>', color='#15803D', label_offset=(-0.38, 0.0))
    draw_arrow(ax, 9.60, 5.95, 10.10, 5.40, '<<use>>', color='#15803D', label_offset=(0.40, 0.0))
    draw_arrow(ax, 10.90, 5.95, 12.90, 5.40, '<<use>>', color='#15803D', label_offset=(0.50, 0.05))
    draw_arrow(ax, 13.10, 5.95, 8.50, 5.40, '', color='#A16207', rad=0.14)

    draw_arrow(ax, 7.30, 3.85, 7.20, 3.10, '<<scope>>', color='#C2410C', label_offset=(-0.45, 0.0))
    draw_arrow(ax, 10.30, 3.85, 10.30, 3.10, '<<ODM>>', color='#C2410C', label_offset=(0.45, 0.0))
    draw_arrow(ax, 13.10, 3.85, 11.40, 3.10, '<<query>>', color='#B91C1C', label_offset=(0.55, 0.02))
    draw_arrow(ax, 8.60, 2.05, 8.85, 2.05, '<<plugin>>', color='#7E22CE', label_offset=(0.0, 0.28))
    draw_arrow(ax, 13.30, 3.85, 13.30, 3.10, '<<env>>', color='#475569', label_offset=(0.35, 0.0))

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, 'hinh3_2_package_chi_tiet.png'), bbox_inches='tight', dpi=300)
    plt.close(fig)


def make_hinh3_3():
    """Wireframe schematic of Desktop Dashboard / AppLayout (NOT a product screenshot)."""
    fig, ax = plt.subplots(figsize=(12.0, 7.4), dpi=300)
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 8.8)
    ax.axis('off')

    ax.text(7.0, 8.48, 'WIREFRAME THIẾT KẾ GIAO DIỆN DESKTOP — TRANG CHỦ BẢNG ĐIỀU KHIỂN (1440 × 900 px)',
            ha='center', va='center', fontsize=11.5, fontweight='bold', color=NAVY)
    ax.text(7.0, 8.15, 'Phong cách thiết kế Paper & Ink: Nền giấy ấm (#F6F3EC), nét mực (#14131A), viền 2px & bóng đổ cứng (Hard Shadow)',
            ha='center', va='center', fontsize=8.5, style='italic', color=MUTED)

    # Outer Browser Frame
    outer = FancyBboxPatch((0.5, 1.05), 13.0, 6.8, boxstyle='round,pad=0.02,rounding_size=0.14',
                           facecolor='#F6F3EC', edgecolor='#14131A', linewidth=2.2, zorder=1)
    ax.add_patch(outer)
    # Browser Top Chrome
    ax.add_patch(patches.Rectangle((0.5, 7.42), 13.0, 0.43, facecolor='#EFEAE0', edgecolor='#14131A', linewidth=1.6, zorder=2))
    for cx, col in [(0.82, '#EF4444'), (1.06, '#F59E0B'), (1.30, '#22C55E')]:
        ax.add_patch(patches.Circle((cx, 7.63), 0.075, facecolor=col, edgecolor='#14131A', linewidth=0.9, zorder=3))
    ax.add_patch(FancyBboxPatch((3.6, 7.50), 6.4, 0.27, boxstyle='round,pad=0.01,rounding_size=0.06',
                                facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.0, zorder=3))
    ax.text(6.8, 7.635, 'app.peopleinsight.vn/  (Viewport chuẩn: 1440×900 | Breakpoint Desktop >= 1280px)',
            ha='center', va='center', fontsize=7.5, color='#4A4856', zorder=4)

    # Left Sidebar (240px equivalent -> 2.45 units)
    ax.add_patch(patches.Rectangle((0.5, 1.05), 2.55, 6.37, facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.6, zorder=2))
    # Logo placeholder
    ax.add_patch(FancyBboxPatch((0.72, 6.80), 2.10, 0.45, boxstyle='round,pad=0.01,rounding_size=0.08',
                                facecolor='#D4F34A', edgecolor='#14131A', linewidth=1.5, zorder=3))
    ax.text(1.77, 7.025, 'LOGO + TENANT BADGE', ha='center', va='center', fontsize=7.6, fontweight='bold', color='#14131A', zorder=4)

    nav_items = [
        ('Tổng quan (Active)', '#2D4BFF', '#FFFFFF'),
        ('Nhân sự (/users)', '#EFEAE0', '#14131A'),
        ('Phòng ban (/departments)', '#EFEAE0', '#14131A'),
        ('Chấm công (/attendance)', '#EFEAE0', '#14131A'),
        ('Đơn từ (/leave-requests)', '#EFEAE0', '#14131A'),
        ('Bảng lương (/payroll)', '#EFEAE0', '#14131A'),
        ('Dự báo ML (/analytics)', '#EFEAE0', '#14131A'),
        ('Tuyển dụng (/recruitment)', '#EFEAE0', '#14131A'),
        ('Cấu hình GPS / Kiosk', '#EFEAE0', '#14131A'),
    ]
    ny = 6.28
    for label, bgc, fgc in nav_items:
        ax.add_patch(FancyBboxPatch((0.72, ny), 2.10, 0.38, boxstyle='round,pad=0.01,rounding_size=0.06',
                                    facecolor=bgc, edgecolor='#14131A', linewidth=1.1, zorder=3))
        ax.text(0.84, ny + 0.19, label, ha='left', va='center', fontsize=7.3, fontweight='bold' if fgc == '#FFFFFF' else 'normal', color=fgc, zorder=4)
        ny -= 0.49

    # User footer in sidebar
    ax.add_patch(FancyBboxPatch((0.72, 1.25), 2.10, 0.56, boxstyle='round,pad=0.01,rounding_size=0.08',
                                facecolor='#EFEAE0', edgecolor='#14131A', linewidth=1.2, zorder=3))
    ax.text(1.77, 1.53, '[Avatar] Tên & Vai trò\n[Đổi MK]  [Đăng xuất]', ha='center', va='center', fontsize=7.1, color='#14131A', zorder=4)

    # Top Header Bar (64px)
    ax.add_patch(patches.Rectangle((3.05, 6.72), 10.45, 0.70, facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.6, zorder=2))
    ax.text(3.35, 7.07, 'BREADCRUMB / TIÊU ĐỀ TRANG (Bricolage Grotesque 20px)', ha='left', va='center', fontsize=8.3, fontweight='bold', color='#14131A', zorder=3)
    # Header controls right
    for bx, bw, blab, bcol in [(8.9, 1.75, 'Ctrl+K Tìm nhanh', '#EFEAE0'),
                               (10.8, 0.95, 'Theme', '#CBB8FF'),
                               (11.9, 1.35, 'Thông báo (Bell)', '#D4F34A')]:
        ax.add_patch(FancyBboxPatch((bx, 6.89), bw, 0.36, boxstyle='round,pad=0.01,rounding_size=0.06',
                                    facecolor=bcol, edgecolor='#14131A', linewidth=1.2, zorder=3))
        ax.text(bx + bw / 2, 7.07, blab, ha='center', va='center', fontsize=7.0, fontweight='bold', color='#14131A', zorder=4)

    # Main Content Bento Grid (12-column schematic)
    # Toast feedback zone top-right inside content
    ax.add_patch(FancyBboxPatch((9.85, 6.08), 3.40, 0.45, boxstyle='round,pad=0.01,rounding_size=0.08',
                                facecolor='#D4F34A', edgecolor='#14131A', linewidth=1.4, linestyle='--', zorder=4))
    ax.text(11.55, 6.305, 'VÙNG TOAST PHẢN HỒI (Top-Right)', ha='center', va='center', fontsize=7.2, fontweight='bold', color='#14131A', zorder=5)

    # Row 1: 4 KPI Cards
    kpi_specs = [
        (3.30, 'KPI 1: Tổng nhân sự\n[Số liệu động + Badge]', '#FFFFFF'),
        (5.78, 'KPI 2: Tỷ lệ đi làm\n[Chấm công hôm nay]', '#A5DAFF'),
        (8.26, 'KPI 3: Đơn chờ duyệt\n[2 cấp Manager -> HR]', '#FFB48A'),
        (10.74, 'KPI 4: Trạng thái lương\n[Khóa kỳ / Tổng chi]', '#CBB8FF'),
    ]
    for kx, ktxt, kcol in kpi_specs:
        # Hard shadow
        ax.add_patch(FancyBboxPatch((kx + 0.06, 4.92 - 0.06), 2.26, 1.00, boxstyle='round,pad=0.01,rounding_size=0.08',
                                    facecolor='#14131A', edgecolor='#14131A', linewidth=0, zorder=2))
        ax.add_patch(FancyBboxPatch((kx, 4.92), 2.26, 1.00, boxstyle='round,pad=0.01,rounding_size=0.08',
                                    facecolor=kcol, edgecolor='#14131A', linewidth=1.4, zorder=3))
        ax.text(kx + 1.13, 5.42, ktxt, ha='center', va='center', fontsize=7.3, fontweight='bold', color='#14131A', zorder=4)

    # Row 2 Left (7 cols): Biểu đồ chuyên cần / Bảng chấm công
    ax.add_patch(FancyBboxPatch((3.36, 1.30), 6.20, 3.30, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#14131A', edgecolor='#14131A', linewidth=0, zorder=2))
    ax.add_patch(FancyBboxPatch((3.30, 1.36), 6.20, 3.30, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.5, zorder=3))
    ax.text(6.40, 4.35, 'KHỐI NỘI DUNG CHÍNH (7/12 CỘT): BIỂU ĐỒ CHUYÊN CẦN & DỮ LIỆU THỜI GIAN THỰC',
            ha='center', va='center', fontsize=7.6, fontweight='bold', color='#14131A', zorder=4)
    # Wireframe chart cross lines
    ax.plot([3.65, 9.15], [3.95, 1.75], color='#CBD5E1', lw=1.2, linestyle='--', zorder=4)
    ax.plot([3.65, 9.15], [1.75, 3.95], color='#CBD5E1', lw=1.2, linestyle='--', zorder=4)
    ax.add_patch(patches.Rectangle((3.65, 1.75), 5.50, 2.20, fill=False, edgecolor='#94A3B8', lw=1.1, zorder=4))
    ax.text(6.40, 2.85, '[Area / Bar Chart Container + Bảng dữ liệu có phân trang]',
            ha='center', va='center', fontsize=7.5, color='#475569', bbox=dict(facecolor='white', edgecolor='#94A3B8'), zorder=5)

    # Row 2 Right (5 cols): Quick Actions + Cảnh báo HR + Chatbot FAB
    ax.add_patch(FancyBboxPatch((9.81, 2.50), 3.44, 2.10, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#14131A', edgecolor='#14131A', linewidth=0, zorder=2))
    ax.add_patch(FancyBboxPatch((9.75, 2.56), 3.44, 2.10, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.5, zorder=3))
    ax.text(11.47, 4.32, 'CẢNH BÁO HR (4 LUẬT RULE-BASED)', ha='center', va='center', fontsize=7.4, fontweight='bold', color='#14131A', zorder=4)
    ax.text(11.47, 3.55, '- Hợp đồng sắp hết hạn (<= 30 ngày)\n- Phép tồn cao cuối kỳ\n- Nguy cơ thôi việc ML (Risk >= 0.50)\n- Đi muộn bất thường',
            ha='center', va='center', fontsize=7.1, color='#4A4856', linespacing=1.45, zorder=4)

    # Floating Chatbot Widget Button
    ax.add_patch(FancyBboxPatch((9.81, 1.30), 3.44, 0.98, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#14131A', edgecolor='#14131A', linewidth=0, zorder=2))
    ax.add_patch(FancyBboxPatch((9.75, 1.36), 3.44, 0.98, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#2D4BFF', edgecolor='#14131A', linewidth=1.5, zorder=3))
    ax.text(11.47, 1.85, 'CHATBOT HR AI WIDGET (FAB)\n[Drawer góc phải — Phương án A]',
            ha='center', va='center', fontsize=7.5, fontweight='bold', color='#FFFFFF', zorder=4)

    # Bottom Legend: Color swatches & Typography specs
    swatches = [('#F6F3EC', 'Nền --bg'), ('#FFFFFF', 'Surface'), ('#14131A', 'Ink --fg'),
                ('#2D4BFF', 'Primary'), ('#D4F34A', 'Lime CTA'), ('#FFB48A', 'Peach Alert'), ('#CBB8FF', 'Lilac AI')]
    sx = 0.65
    for scol, slabel in swatches:
        ax.add_patch(patches.Rectangle((sx, 0.35), 0.32, 0.32, facecolor=scol, edgecolor='#14131A', linewidth=1.2, zorder=3))
        ax.text(sx + 0.40, 0.51, slabel, ha='left', va='center', fontsize=7.5, fontweight='bold', color='#14131A')
        sx += 1.86

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, 'hinh3_3_wireframe_desktop.png'), bbox_inches='tight', dpi=300)
    plt.close(fig)


def make_hinh3_4():
    """Wireframe schematic of Mobile (390x844) + Kiosk FaceID (1024x768)."""
    fig, ax = plt.subplots(figsize=(12.0, 7.2), dpi=300)
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 8.6)
    ax.axis('off')

    ax.text(7.0, 8.28, 'WIREFRAME GIAO DIỆN MOBILE RESPONSIVE (390×844) VÀ KIOSK FACEID TẠI VĂN PHÒNG',
            ha='center', va='center', fontsize=11.5, fontweight='bold', color=NAVY)

    # LEFT: Mobile Frame (390 x 844 px)
    ax.text(2.6, 7.75, 'A. Giao diện Mobile (390 × 844 px)', ha='center', va='center', fontsize=9.8, fontweight='bold', color=NAVY)
    mob = FancyBboxPatch((0.85, 0.65), 3.5, 6.8, boxstyle='round,pad=0.02,rounding_size=0.25',
                         facecolor='#F6F3EC', edgecolor='#14131A', linewidth=2.4, zorder=1)
    ax.add_patch(mob)
    # Dynamic Island / Top bar
    ax.add_patch(FancyBboxPatch((2.05, 7.12), 1.1, 0.16, boxstyle='round,pad=0.01,rounding_size=0.07',
                                facecolor='#14131A', edgecolor='#14131A', zorder=3))
    # Mobile Header
    ax.add_patch(patches.Rectangle((0.85, 6.50), 3.5, 0.50, facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.3, zorder=2))
    ax.text(1.05, 6.75, '[=] PeopleInsight', ha='left', va='center', fontsize=8.0, fontweight='bold', color='#14131A', zorder=3)
    ax.text(4.15, 6.75, '[Bell]', ha='right', va='center', fontsize=7.5, color='#2D4BFF', fontweight='bold', zorder=3)

    # GPS Attendance Card on Mobile
    ax.add_patch(FancyBboxPatch((1.10, 4.45), 3.0, 1.80, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.4, zorder=2))
    ax.text(2.60, 5.95, 'CHẤM CÔNG GPS GEOFENCING', ha='center', va='center', fontsize=7.6, fontweight='bold', color='#14131A', zorder=3)
    ax.text(2.60, 5.45, '[Tọa độ & Bán kính <= 150m]\nTrạng thái: Hợp lệ trong vùng', ha='center', va='center', fontsize=7.1, color='#4A4856', zorder=3)
    ax.add_patch(FancyBboxPatch((1.35, 4.65), 2.5, 0.46, boxstyle='round,pad=0.01,rounding_size=0.08',
                                facecolor='#D4F34A', edgecolor='#14131A', linewidth=1.4, zorder=3))
    ax.text(2.60, 4.88, 'XÁC NHẬN CHECK-IN / OUT', ha='center', va='center', fontsize=7.4, fontweight='bold', color='#14131A', zorder=4)

    # Leave Balance & Request List
    ax.add_patch(FancyBboxPatch((1.10, 2.75), 3.0, 1.45, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#A5DAFF', edgecolor='#14131A', linewidth=1.4, zorder=2))
    ax.text(2.60, 3.92, 'SỐ DƯ PHÉP & ĐƠN TỪ', ha='center', va='center', fontsize=7.6, fontweight='bold', color='#14131A', zorder=3)
    ax.text(2.60, 3.30, 'Phép năm còn: 10.5 ngày | Phép ốm: 30\n[Nút + Tạo đơn ANNUAL/WFH/OT]', ha='center', va='center', fontsize=7.0, color='#14131A', zorder=3)

    # Mobile Inline Validation Message Zone
    ax.add_patch(FancyBboxPatch((1.10, 1.70), 3.0, 0.80, boxstyle='round,pad=0.01,rounding_size=0.08',
                                facecolor='#FFB48A', edgecolor='#14131A', linewidth=1.3, linestyle='--', zorder=2))
    ax.text(2.60, 2.10, 'VÙNG THÔNG BÁO PHẢN HỒI / LỖI\n(Inline Alert + Retry Action)', ha='center', va='center', fontsize=7.1, fontweight='bold', color='#14131A', zorder=3)

    # Mobile Bottom Tab Bar
    ax.add_patch(patches.Rectangle((0.85, 0.65), 3.5, 0.75, facecolor='#FFFFFF', edgecolor='#14131A', linewidth=1.4, zorder=2))
    ax.text(2.60, 1.02, '[Home]  [Công]  [Đơn]  [Lương]  [AI]', ha='center', va='center', fontsize=7.5, fontweight='bold', color='#14131A', zorder=3)

    # RIGHT: Kiosk FaceID Tablet / Monitor (1024x768)
    ax.text(9.35, 7.75, 'B. Giao diện Kiosk Chấm Công FaceID (1024 × 768 px)', ha='center', va='center', fontsize=9.8, fontweight='bold', color=NAVY)
    kiosk = FancyBboxPatch((5.2, 1.15), 8.3, 6.2, boxstyle='round,pad=0.02,rounding_size=0.16',
                           facecolor='#0E0D12', edgecolor='#14131A', linewidth=2.4, zorder=1)
    ax.add_patch(kiosk)

    # Kiosk Header
    ax.add_patch(patches.Rectangle((5.2, 6.65), 8.3, 0.70, facecolor='#1A1922', edgecolor='#F3F0E8', linewidth=1.2, zorder=2))
    ax.text(5.45, 7.00, 'KIOSK CHECK-IN  |  Device Token SHA-256 Active', ha='left', va='center', fontsize=8.0, fontweight='bold', color='#D4F34A', zorder=3)
    ax.text(13.25, 7.00, '08:29:45  11/11/2026', ha='right', va='center', fontsize=8.0, fontweight='bold', color='#F3F0E8', zorder=3)

    # Camera Feed Area (Left 60% of Kiosk)
    ax.add_patch(FancyBboxPatch((5.5, 1.55), 4.6, 4.80, boxstyle='round,pad=0.01,rounding_size=0.12',
                                facecolor='#23222D', edgecolor='#A9B6FF', linewidth=1.6, zorder=2))
    # Oval face alignment guide
    oval = patches.Ellipse((7.8, 4.15), 2.2, 2.9, fill=False, edgecolor='#D4F34A', linewidth=2.0, linestyle='--', zorder=3)
    ax.add_patch(oval)
    ax.text(7.8, 4.15, 'KHUNG ĐỊNH VỊ KHUÔN MẶT\n(numFaces == 1)\nMediaPipe 478 Landmarks',
            ha='center', va='center', fontsize=7.6, fontweight='bold', color='#F3F0E8', zorder=4)
    ax.text(7.8, 1.95, '[Chế độ dự phòng 1:1 nếu d2 - d1 < 0.15: Nhập Mã NV]',
            ha='center', va='center', fontsize=7.1, color='#A5DAFF', zorder=4)

    # Right panel of Kiosk: Challenge Nonce & Liveness Status
    ax.add_patch(FancyBboxPatch((10.35, 4.55), 2.85, 1.80, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#1A1922', edgecolor='#F3F0E8', linewidth=1.3, zorder=2))
    ax.text(11.77, 6.02, 'THỬ THÁCH LIVENESS', ha='center', va='center', fontsize=7.6, fontweight='bold', color='#D4F34A', zorder=3)
    ax.text(11.77, 5.28, '1. Chớp mắt (EAR < 0.2 -> >0.5)\n2. Quay đầu Yaw >= 15 độ\nNonce TTL: 60 giây (1 lần)',
            ha='center', va='center', fontsize=7.1, color='#F3F0E8', linespacing=1.45, zorder=3)

    ax.add_patch(FancyBboxPatch((10.35, 2.85), 2.85, 1.40, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#D4F34A', edgecolor='#14131A', linewidth=1.4, zorder=2))
    ax.text(11.77, 3.55, 'TOAST KẾT QUẢ\n[Họ tên + Giờ công]\nXóa RAM ảnh ngay lập tức',
            ha='center', va='center', fontsize=7.3, fontweight='bold', color='#14131A', linespacing=1.35, zorder=3)

    ax.add_patch(FancyBboxPatch((10.35, 1.55), 2.85, 1.00, boxstyle='round,pad=0.01,rounding_size=0.10',
                                facecolor='#FFB48A', edgecolor='#14131A', linewidth=1.4, zorder=2))
    ax.text(11.77, 2.05, 'KHÓA KIOSK TẠM THỜI\nNếu sai 5 lần liên tiếp',
            ha='center', va='center', fontsize=7.1, fontweight='bold', color='#14131A', zorder=3)

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, 'hinh3_4_wireframe_mobile_kiosk.png'), bbox_inches='tight', dpi=300)
    plt.close(fig)


def draw_uml_class(ax, x, y, w, h, name, attrs, methods, header_bg='#DBEAFE', border='#1E40AF', stereotype=None):
    """Draw standard 3-compartment UML 2.5 Class Box."""
    # Calculate heights dynamically proportional to lines
    title_h = 0.44 if stereotype else 0.34
    attr_h = max(0.35, len(attrs) * 0.21 + 0.14)
    meth_h = max(0.32, len(methods) * 0.21 + 0.14)
    total_h = max(h, title_h + attr_h + meth_h)

    # Box background
    ax.add_patch(patches.Rectangle((x, y), w, total_h, facecolor='#FFFFFF', edgecolor=border, linewidth=1.35, zorder=3))
    # Header
    ax.add_patch(patches.Rectangle((x, y + total_h - title_h), w, title_h, facecolor=header_bg, edgecolor=border, linewidth=1.35, zorder=4))
    if stereotype:
        ax.text(x + w / 2, y + total_h - 0.14, f'<<{stereotype}>>', ha='center', va='center', fontsize=6.6, style='italic', color='#334155', zorder=5)
        ax.text(x + w / 2, y + total_h - 0.31, name, ha='center', va='center', fontsize=8.5, fontweight='bold', color=NAVY, zorder=5)
    else:
        ax.text(x + w / 2, y + total_h - title_h / 2, name, ha='center', va='center', fontsize=8.5, fontweight='bold', color=NAVY, zorder=5)

    # Divider between attrs and methods
    div_y = y + total_h - title_h - attr_h
    ax.plot([x, x + w], [div_y, div_y], color=border, linewidth=1.1, zorder=4)

    if attrs:
        ax.text(x + 0.08, y + total_h - title_h - 0.08, '\n'.join(attrs),
                ha='left', va='top', fontsize=6.8, color='#1E293B', linespacing=1.22, zorder=5)
    if methods:
        ax.text(x + 0.08, div_y - 0.07, '\n'.join(methods),
                ha='left', va='top', fontsize=6.8, color='#0F172A', linespacing=1.22, zorder=5)
    return (x, y, w, total_h)


def make_hinh3_5():
    fig, ax = plt.subplots(figsize=(13.2, 9.2), dpi=300)
    ax.set_xlim(0, 16)
    ax.set_ylim(0, 11.2)
    ax.axis('off')

    ax.text(8.0, 10.85, 'SƠ ĐỒ LỚP TỔNG QUÁT HỆ THỐNG PEOPLEINSIGHT AI (UML 2.5 CLASS DIAGRAM)',
            ha='center', va='center', fontsize=12.5, fontweight='bold', color=NAVY)

    # Row 1 (Top): Company, Department, User, FaceTemplate
    draw_uml_class(ax, 0.35, 7.65, 3.3, 2.7, 'Company',
                   ['+ _id: ObjectId', '+ name: String', '+ code: String', '+ settings.shifts: Shift[]',
                    '+ settings.locations: Location[]', '+ settings.devices: Device[]',
                    '+ settings.taxPolicies: TaxPolicy[]'],
                   ['+ resolvePolicy(date)', '+ verifyKioskToken(hash)'],
                   header_bg='#FEF3C7', border='#B45309', stereotype='Entity')

    draw_uml_class(ax, 4.20, 8.20, 3.0, 2.15, 'Department',
                   ['+ _id: ObjectId', '+ companyId: ObjectId', '+ name: String',
                    '+ code: String', '+ parentDepartmentId: ObjectId', '+ managerId: ObjectId'],
                   ['+ getSubDepartments()'],
                   header_bg='#DBEAFE', border='#1D4ED8', stereotype='Entity')

    draw_uml_class(ax, 7.75, 7.35, 3.85, 3.0, 'User',
                   ['+ _id: ObjectId', '+ companyId: ObjectId {immutable}', '+ employeeCode: String',
                    '+ fullName, email, role', '- passwordHash, refreshTokens[]',
                    '- salaryConfig: SalaryConfig', '+ contracts[], leaveBalance'],
                   ['+ preSaveForbidSave()', '+ canAccess(resource, action)'],
                   header_bg='#DBEAFE', border='#1D4ED8', stereotype='Entity')

    draw_uml_class(ax, 12.15, 7.65, 3.45, 2.7, 'FaceTemplate',
                   ['+ _id: ObjectId', '+ companyId, userId: ObjectId', '- descriptors: Number[][]',
                    '- encryptedPayload: String (GCM)', '+ modelName, vectorDimension',
                    '+ hasConsent, enrolledBy'],
                   ['+ encryptDescriptors()', '+ getDecryptedDescriptors()'],
                   header_bg='#FCE7F3', border='#BE185D', stereotype='Biometric')

    # Row 2 (Middle): AttendanceLog, LeaveRequest, Payroll, Notification, AuditLog
    draw_uml_class(ax, 0.35, 4.15, 3.3, 2.7, 'AttendanceLog',
                   ['+ _id: ObjectId', '+ companyId, userId: ObjectId', '+ date: String (YYYY-MM-DD)',
                    '+ method: FACE|GPS|QR|ADJ', '+ status: VALID|SUSPICIOUS|ABSENT',
                    '+ workDurationMinutes: Number', '+ overtimeMinutes, nightShiftMinutes'],
                   ['+ calcDuration()', '+ isPeriodLocked()'],
                   header_bg='#DBEAFE', border='#1D4ED8', stereotype='Entity')

    draw_uml_class(ax, 4.05, 4.15, 3.55, 2.7, 'LeaveRequest',
                   ['+ _id, companyId, userId', '+ type: ANNUAL|SICK|OT|WFH|...',
                    '+ startDate, endDate, durationDays', '+ status: PENDING->HR_APPROVED',
                    '+ managerApproval: Object', '+ hrApproval: Object'],
                   ['+ validateQuota()', '+ transitionStatus()'],
                   header_bg='#DBEAFE', border='#1D4ED8', stereotype='Entity')

    draw_uml_class(ax, 8.00, 4.05, 3.70, 2.8, 'Payroll',
                   ['+ _id, companyId, userId', '+ period: YYYY-MM', '+ periodLockedAt: Date',
                    '+ policySnapshot: Object', '+ grossIncome, taxableIncome',
                    '+ assessableIncome, netSalary'],
                   ['+ preUpdateRejectIfLocked()', '+ snapshotPolicy()'],
                   header_bg='#DBEAFE', border='#1D4ED8', stereotype='Entity')

    draw_uml_class(ax, 12.15, 4.35, 3.45, 2.5, 'AuditLog & Notification',
                   ['+ companyId, userId: ObjectId', '+ action: AUDIT_ACTIONS', '+ details: Mixed (No Vectors)',
                    '+ isRead, type, timestamp'],
                   ['+ appendAuditImmutable()', '+ emitSocketRoom()'],
                   header_bg='#E2E8F0', border='#475569', stereotype='Audit / Realtime')

    # Row 3 (Bottom): Domain Services
    draw_uml_class(ax, 0.35, 0.55, 3.65, 2.85, 'AuthService & FaceService',
                   ['+ MATCHING_THRESHOLDS', '- nonceMemoryStore: Map(60s)'],
                   ['+ login(), rotateRefreshToken()', '+ forgotPassword(), resetPassword()',
                    '+ verifyLivenessContinuity()', '+ matchFace1ToN(vec, templates)'],
                   header_bg='#DCFCE7', border='#15803D', stereotype='Service')

    draw_uml_class(ax, 4.35, 0.55, 3.65, 2.85, 'LeaveRequestService',
                   ['- mongooseSession: ClientSession'],
                   ['+ createLeaveRequest(user, dto)', '+ approveStage1(id, manager, dto)',
                    '+ approveStage2(id, hr, dto)', '+ cancelLeaveRequest(id, user)'],
                   header_bg='#DCFCE7', border='#15803D', stereotype='Service')

    draw_uml_class(ax, 8.35, 0.55, 3.75, 2.85, 'PayrollEngine (calc.js)',
                   ['- policyResolver: PolicyResolver'],
                   ['+ calculatePIT(assessableIncome)', '+ calculatePayroll(params)',
                    '+ runCompanyPayroll(period)', '+ lockCompanyPayroll(period)'],
                   header_bg='#FFEDD5', border='#C2410C', stereotype='Domain Engine')

    draw_uml_class(ax, 12.40, 0.55, 3.25, 2.85, 'ChatService & AttritionML',
                   ['- MODEL_COEFFICIENTS (6 feat)', '- geminiClient: GoogleGenAI'],
                   ['+ handleChatMessage(PA A)', '+ normalizeFeature(val, p)', '+ calculateAttritionRisk(user)'],
                   header_bg='#F3E8FF', border='#7E22CE', stereotype='AI / ML Service')

    # Relationships (spaced cleanly so arrows and 0..* labels never collide)
    draw_arrow(ax, 3.65, 9.20, 4.20, 9.20, '1..*', dashed=False, color='#1E293B', label_offset=(0, 0.16))
    draw_arrow(ax, 7.20, 9.15, 7.75, 9.15, '1..*', dashed=False, color='#1E293B', label_offset=(0, 0.16))
    draw_arrow(ax, 11.60, 9.00, 12.15, 9.00, '0..1', dashed=False, color='#BE185D', label_offset=(0, 0.16))

    draw_arrow(ax, 7.90, 7.35, 2.00, 6.85, '0..*', dashed=False, color='#1E293B', label_pos=0.72, label_offset=(-0.35, 0.06))
    draw_arrow(ax, 8.85, 7.35, 5.85, 6.85, '0..*', dashed=False, color='#1E293B', label_pos=0.30, label_offset=(0.18, -0.16))
    draw_arrow(ax, 9.85, 7.35, 9.85, 6.85, '0..*', dashed=False, color='#1E293B', label_offset=(0.30, 0.0))
    draw_arrow(ax, 11.15, 7.35, 13.70, 6.85, '0..*', dashed=False, color='#475569', label_offset=(0.35, 0.08))

    # Service dependencies routed along clean gutters (horizontal bus at y=3.58 below <<ACID Tx>> / <<lock>>)
    draw_arrow(ax, 2.15, 3.40, 2.15, 4.15, '<<create>>', dashed=True, color='#15803D', label_pos=0.62, label_offset=(0.55, 0.0))
    # AuthService -> FaceTemplate routed cleanly at y=3.56 across to right margin x=15.78
    ax.plot([3.70, 3.70, 15.78, 15.78], [3.40, 3.56, 3.56, 8.25], color='#BE185D', lw=1.25, linestyle='--', zorder=2)
    draw_arrow(ax, 15.78, 8.25, 15.60, 8.25, '', dashed=True, color='#BE185D')
    ax.text(15.78, 5.65, '<<decrypt>>', ha='center', va='center', rotation=90, fontsize=7.2, style='italic', color='#BE185D',
            bbox=dict(boxstyle='round,pad=0.14', facecolor='white', edgecolor='none', alpha=0.92), zorder=5)

    draw_arrow(ax, 5.95, 3.40, 5.95, 4.15, '<<ACID Tx>>', dashed=True, color='#15803D', label_pos=0.68, label_offset=(0.60, 0.0))
    draw_arrow(ax, 10.05, 3.40, 10.05, 4.05, '<<lock>>', dashed=True, color='#C2410C', label_pos=0.68, label_offset=(0.45, 0.0))
    # ChatService -> User routed orthogonally up open gutter x=11.92 between Payroll & AuditLog
    ax.plot([12.60, 12.60, 11.92, 11.92, 11.40], [3.40, 3.74, 3.74, 7.12, 7.12], color='#7E22CE', lw=1.25, linestyle='--', zorder=2)
    draw_arrow(ax, 11.40, 7.12, 11.40, 7.35, '', dashed=True, color='#7E22CE')
    ax.text(11.92, 5.55, '<<read RBAC>>', ha='center', va='center', rotation=90, fontsize=7.2, style='italic', color='#7E22CE',
            bbox=dict(boxstyle='round,pad=0.14', facecolor='white', edgecolor='none', alpha=0.92), zorder=5)

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, 'hinh3_5_class_diagram.png'), bbox_inches='tight', dpi=300)
    plt.close(fig)


def draw_erd_entity(ax, x, y, w, h, name, fields, is_p1=False):
    header_col = '#FDE68A' if is_p1 else '#DBEAFE'
    border_col = '#B45309' if is_p1 else '#1E40AF'
    ls = '--' if is_p1 else '-'
    tag = ' (P1)' if is_p1 else ''
    ax.add_patch(patches.Rectangle((x, y), w, h, facecolor='#FFFFFF', edgecolor=border_col, linewidth=1.4, linestyle=ls, zorder=3))
    ax.add_patch(patches.Rectangle((x, y + h - 0.34), w, 0.34, facecolor=header_col, edgecolor=border_col, linewidth=1.4, linestyle=ls, zorder=4))
    ax.text(x + w / 2, y + h - 0.17, f'{name}{tag}', ha='center', va='center', fontsize=8.4, fontweight='bold', color=NAVY, zorder=5)
    ax.text(x + 0.08, y + h - 0.42, '\n'.join(fields), ha='left', va='top', fontsize=6.8, color='#1E293B', linespacing=1.24, zorder=5)


def make_hinh3_6():
    """E-R Diagram for all 11 MongoDB Collections (9 P0 + 2 P1)."""
    fig, ax = plt.subplots(figsize=(13.2, 9.0), dpi=300)
    ax.set_xlim(0, 16)
    ax.set_ylim(0, 10.8)
    ax.axis('off')

    ax.text(8.0, 10.45, 'BIỂU ĐỒ THỰC THỂ - LIÊN KẾT (E-R DIAGRAM) — 11 COLLECTIONS MONGODB (v6.1 FINAL FREEZE)',
            ha='center', va='center', fontsize=12.0, fontweight='bold', color=NAVY)
    ax.text(8.0, 10.10, '9 Collection cốt lõi (P0 — viền xanh liền)  |  2 Collection mở rộng (P1 — viền cam đứt nét)  |  Cô lập tenant qua FK companyId',
            ha='center', va='center', fontsize=8.4, style='italic', color=MUTED)

    # Top Center: companies (Root Tenant)
    draw_erd_entity(ax, 5.75, 7.65, 4.5, 2.15, 'companies', [
        'PK  _id : ObjectId',
        'UK  code : String | name : String',
        'EMB settings.shifts[], locations[], devices[]',
        'EMB settings.taxPolicies[] (2 mốc 2026)',
        'EMB settings.insuranceRates[], minWageByRegion[]',
        'EMB settings.otRates, holidays[]'
    ])

    # Left Upper: departments
    draw_erd_entity(ax, 0.45, 7.80, 3.6, 1.90, 'departments', [
        'PK  _id : ObjectId',
        'FK  companyId -> companies._id',
        'FK  parentDepartmentId -> departments._id',
        'FK  managerId -> users._id',
        'UK  (companyId, code) | name'
    ])

    # Right Upper: faceTemplates
    draw_erd_entity(ax, 11.95, 7.75, 3.6, 2.00, 'faceTemplates', [
        'PK  _id : ObjectId',
        'FK  companyId -> companies._id',
        'FK  userId -> users._id (1:0..1)',
        'FK  enrolledBy -> users._id',
        'SEC encryptedPayload (AES-256-GCM)',
        '    hasConsent, modelVersion, 128D'
    ])

    # Center: users (Core Hub)
    draw_erd_entity(ax, 5.75, 4.55, 4.5, 2.40, 'users', [
        'PK  _id : ObjectId',
        'FK  companyId -> companies._id {immutable}',
        'FK  departmentId -> departments._id',
        'FK  managerId -> users._id (Self-FK)',
        'UK  (companyId, employeeCode), email',
        'EMB contracts[], leaveBalance, salaryConfig',
        'SEC passwordHash, refreshTokens[], passwordReset'
    ])

    # Middle Left: attendanceLogs
    draw_erd_entity(ax, 0.45, 4.70, 3.6, 2.15, 'attendanceLogs', [
        'PK  _id : ObjectId',
        'FK  companyId, userId, adjustedBy',
        'UK  (companyId, userId, date)',
        '    method (FACE/GPS/QR/ADJ), status',
        'EMB location {lat, lng, distanceMeters}',
        '    workDurationMin, otMin, nightMin'
    ])

    # Middle Right: leaveRequests
    draw_erd_entity(ax, 11.95, 4.70, 3.6, 2.15, 'leaveRequests', [
        'PK  _id : ObjectId',
        'FK  companyId, userId',
        '    type (ANNUAL/SICK/OT/WFH/FORGOT/CUSTOM)',
        '    status (PENDING->MANAGER->HR)',
        'EMB managerApproval, hrApproval',
        'EMB forgotDetails, attachmentUrl'
    ])

    # Bottom Row: payrolls, notifications, auditLogs, policyChunks(P1), jobPostings(P1)
    draw_erd_entity(ax, 0.45, 1.25, 3.4, 2.40, 'payrolls', [
        'PK  _id : ObjectId',
        'FK  companyId, userId, lockedBy',
        'UK  (companyId, userId, period)',
        '    periodLockedAt (Lock guard)',
        'EMB policySnapshot (tính tại kỳ)',
        '    grossIncome, taxableIncome',
        '    personalIncomeTax, netSalary'
    ])

    draw_erd_entity(ax, 4.15, 1.45, 2.75, 2.15, 'notifications', [
        'PK  _id : ObjectId',
        'FK  companyId, userId',
        '    type (7 enum)',
        '    title, message',
        '    isRead, data (Mixed)'
    ])

    draw_erd_entity(ax, 7.20, 1.45, 2.75, 2.15, 'auditLogs', [
        'PK  _id : ObjectId',
        'FK  companyId, userId',
        'FK  targetUserId',
        '    action, ipAddress',
        '    details (No Biometric)'
    ])

    draw_erd_entity(ax, 10.25, 1.45, 2.50, 2.15, 'policyChunks', [
        'PK  _id : ObjectId',
        'FK  companyId',
        '    title, content',
        '    category',
        '    embedding[768]'
    ], is_p1=True)

    draw_erd_entity(ax, 13.00, 1.25, 2.65, 2.40, 'jobPostings', [
        'PK  _id : ObjectId',
        'FK  companyId',
        'FK  departmentId',
        '    status (OPEN|CLOSED)',
        'EMB requirements, salaryRange',
        'EMB candidates[] (aiScore,',
        '    aiScreening, status)'
    ], is_p1=True)

    # ERD Relationship Lines & Cardinalities
    # companies -> users (1:N)
    draw_arrow(ax, 8.00, 7.65, 8.00, 6.95, '1 : N (companyId)', dashed=False, color=NAVY, label_offset=(0.82, 0.0))
    # companies -> departments (1:N)
    draw_arrow(ax, 5.75, 8.75, 4.05, 8.75, '1 : N', dashed=False, color=NAVY, label_offset=(0.0, 0.18))
    # departments -> users (1:N)
    draw_arrow(ax, 4.05, 8.15, 5.75, 6.20, '1 : N (dept)', dashed=False, color='#1D4ED8', label_offset=(-0.45, -0.15))
    # users -> faceTemplates (1:0..1)
    draw_arrow(ax, 10.25, 6.35, 11.95, 8.20, '1 : 0..1', dashed=False, color='#BE185D', label_offset=(-0.40, 0.25))
    # users -> attendanceLogs (1:N)
    draw_arrow(ax, 5.75, 5.75, 4.05, 5.75, '1 : N', dashed=False, color='#1D4ED8', label_offset=(0.0, 0.18))
    # users -> leaveRequests (1:N)
    draw_arrow(ax, 10.25, 5.75, 11.95, 5.75, '1 : N', dashed=False, color='#1D4ED8', label_offset=(0.0, 0.18))
    # users -> payrolls (1:N)
    draw_arrow(ax, 6.00, 4.55, 2.45, 3.65, '1 : N', dashed=False, color='#1D4ED8', label_offset=(-0.35, 0.15))
    # users -> notifications (1:N) - shifted left so center space stays free for Self-FK label
    draw_arrow(ax, 6.55, 4.55, 5.55, 3.60, '1 : N', dashed=False, color='#475569', label_offset=(-0.38, 0.05))
    # users -> auditLogs (1:N) - shifted right so Self-FK label sits cleanly in open gap
    draw_arrow(ax, 9.35, 4.55, 8.75, 3.60, '1 : N', dashed=False, color='#475569', label_offset=(0.35, 0.05))
    # companies -> policyChunks (1:N P1) - label moved cleanly to y=4.15 away from leaveRequests arrow
    draw_arrow(ax, 9.75, 7.65, 11.45, 3.60, '1 : N', dashed=True, color='#B45309', rad=-0.08, label_pos=0.86, label_offset=(-0.36, 0.0))
    # departments -> jobPostings (1:N P1) routed cleanly above users box via y=7.25 channel
    ax.plot([3.50, 3.50, 11.45, 11.45, 14.30], [7.80, 7.25, 7.25, 4.10, 4.10], color='#B45309', lw=1.25, linestyle='--', zorder=2)
    draw_arrow(ax, 14.30, 4.10, 14.30, 3.65, '', dashed=True, color='#B45309')
    ax.text(5.05, 7.25, '1 : N (departmentId)', ha='center', va='center', fontsize=7.2, style='italic', color='#92400E',
            bbox=dict(boxstyle='round,pad=0.14', facecolor='white', edgecolor='none', alpha=0.92), zorder=5)

    # Self-FK hints cleanly positioned without overlapping arrows
    ax.text(7.95, 4.28, 'Self-FK: managerId -> users._id', ha='center', va='center', fontsize=6.9, style='italic', color='#334155',
            bbox=dict(boxstyle='round,pad=0.12', facecolor='white', edgecolor='none', alpha=0.92), zorder=5)
    ax.text(0.45, 7.55, 'Self-FK: parentDepartmentId (2 cấp)', ha='left', va='center', fontsize=6.9, style='italic', color='#334155')

    plt.tight_layout()
    plt.savefig(os.path.join(OUT_DIR, 'hinh3_6_erd_11_collections.png'), bbox_inches='tight', dpi=300)
    plt.close(fig)


if __name__ == '__main__':
    make_hinh3_1()
    make_hinh3_2()
    make_hinh3_3()
    make_hinh3_4()
    make_hinh3_5()
    make_hinh3_6()
    print('Successfully generated all 6 Chapter 3 figures in:', OUT_DIR)
