# BẢN ĐỒ MÃ NGUỒN PEOPLEINSIGHT AI (v6.1 FINAL FREEZE)

Tài liệu này giúp bạn **tìm đúng file trong 2 giây** khi kiểm tra code hoặc trả lời câu hỏi trực tiếp trước Hội đồng bảo vệ ĐATN.  
Toàn bộ 200+ file mã nguồn trong `backend/src/` và `frontend/src/` đều đã được gắn **chú thích tiếng Việt ở đầu file (`/** [Phân hệ] ... */`)**.

---

## 1. TRA CỨU NHANH KHI HỘI ĐỒNG HỎI CODE (TOP 10 CÂU HỎI)

| Nếu thầy/cô hỏi về... | Mở ngay file Backend | Mở ngay file Frontend |
| :--- | :--- | :--- |
| **1. Cách ly đa doanh nghiệp (Multi-tenant Fail-Closed)** | `backend/src/plugins/tenantPlugin.js` | `frontend/src/api/client.ts` |
| **2. Đăng nhập, JWT & Refresh Token Rotation** | `backend/src/services/authService.js` | `frontend/src/context/AuthContext.tsx` |
| **3. Phân quyền RBAC & chống xem trộm lương (IDOR)** | `backend/src/middleware/rbac.js` | `frontend/src/components/auth/ProtectedRoute.tsx` |
| **4. Tính lương 2026 (2 mốc chính sách, 5 bậc thuế, OT miễn thuế)** | `backend/src/services/payroll/calc.js` | `frontend/src/components/payroll/PayslipModal.tsx` |
| **5. Khóa kỳ lương nguyên tử & Xuất Excel** | `backend/src/services/payroll/payrollService.js` | `frontend/src/pages/PayrollPage.tsx` |
| **6. Duyệt đơn 2 cấp & trừ/hoàn phép nguyên tử** | `backend/src/services/leaveRequestService.js` | `frontend/src/pages/LeaveRequestsPage.tsx` |
| **7. FaceID Kiosk 2 tầng (Liveness + 2 Vector + AES-256-GCM)** | `backend/src/services/kioskAttendanceService.js`<br>`backend/src/services/faceEnrollmentService.js` | `frontend/src/pages/KioskPage.tsx`<br>`frontend/src/components/users/FaceEnrollmentModal.tsx` |
| **8. Chatbot HR AI Phương án A (Zero PII Leak + 5 Gemini Keys)** | `backend/src/ai/chat.service.js`<br>`backend/src/ai/gemini.js` | `frontend/src/components/chat/ChatWidget.tsx`<br>`frontend/src/components/chat/MarkdownRenderer.tsx` |
| **9. ML Dự báo thôi việc (6 đặc trưng IBM HR, không thiên kiến)** | `backend/src/services/attritionPredictorService.js` | `frontend/src/pages/AttritionAnalyticsPage.tsx` |
| **10. 11 Collections CSDL chuẩn v6.1 FINAL FREEZE** | `backend/src/models/index.js` | `frontend/src/types/` |

---

## 2. CẤU TRÚC THƯ MỤC CHUẨN (GIỮ NGUYÊN KHÔNG ĐỔI TÊN ĐỂ AN TOÀN TRƯỚC BẢO VỆ)

### A. Backend (`backend/src/`) — Mô hình MVC + Service Layer
- `models/` — **Đúng 11 Mongoose Collections** (9 P0: `Company`, `User`, `FaceTemplate`, `Department`, `AttendanceLog`, `LeaveRequest`, `Payroll`, `Notification`, `AuditLog`; 2 P1: `PolicyChunk`, `JobPosting`).
- `routes/` — Khai báo đường dẫn URL API (`/api/auth`, `/api/users`, `/api/payrolls`, `/api/ai`, `/api/kiosk`, `/api/recruitment`...).
- `controllers/` — Nhận request, kiểm tra dữ liệu đầu vào (Zod `.strict()`), gọi Service và trả JSON response.
- `services/` — **Toàn bộ logic nghiệp vụ cốt lõi** (nơi thầy cô hay hỏi nhất: `payroll/calc.js`, `leaveRequestService.js`, `kioskAttendanceService.js`, `authService.js`, `recruitmentService.js`...).
- `ai/` — Bể 5 Gemini Keys (`gemini.js`), khai báo Tools (`tools/declarations.js`), Chatbot Phương án A (`chat.service.js`) và đọc tài liệu RAG (`document.service.js`).
- `middleware/` — Xác thực JWT (`auth.js`), phân quyền (`rbac.js`), giới hạn tần suất (`rateLimiter.js`), xác thực Kiosk (`kioskAuth.js`), ghi kiểm toán (`audit.js`) và kiểm tra tệp tải lên.
- `plugins/` — Plugin cách ly đa doanh nghiệp (`tenantPlugin.js`).
- `validations/` — Lược đồ kiểm tra dữ liệu Zod `.strict()` chống Mass Assignment.
- `jobs/` — Cron Job 08:00 nhắc hợp đồng & 23:59 chốt vắng mặt (`cronScheduler.js`).

### B. Frontend (`frontend/src/`) — Mô hình Page + Feature Components
- `pages/` — **24 trang màn hình** (1 trang = 1 route URL, ví dụ `DashboardPage.tsx`, `PayrollPage.tsx`, `KioskPage.tsx`, `LandingPage.tsx`, `LearningPage.tsx`...).
- `components/` — Chia gọn theo từng phân hệ:
  - `layout/` — Khung menu Sidebar & thanh trên cùng (`AppLayout.tsx`).
  - `common/` — Thành phần dùng chung (`CommandPalette`, `ThemeToggle`, `PWAInstallAction`, `LearningList`, `ErrorBoundary`).
  - `auth/`, `users/`, `departments/`, `locations/`, `leave/`, `payroll/`, `notifications/`, `chat/`, `analytics/`, `careers/` — Modal, biểu đồ và thành phần riêng của từng phân hệ.
- `api/` — Tầng gọi Axios tới Backend (`client.ts` tự xoay vòng token khi hết hạn).
- `context/` — Trạng thái toàn cục (`AuthContext`, `SocketContext`, `PWAInstallContext`).
- `types/` & `utils/` — Kiểu dữ liệu TypeScript và hàm định dạng tiền VNĐ/ngày giờ.

---

## 3. PHÂN NHÓM FILE THEO 9 PHÂN HỆ NGHIỆP VỤ

1. **Xác thực, Phiên & Bảo mật:** `authRoutes/Controller/Service`, `auth.js`, `rbac.js`, `rateLimiter.js`, `tenantPlugin.js` ↔ `LoginPage`, `ProtectedRoute`, `AuthContext`, `client.ts`.
2. **Nhân sự & Phòng ban:** `userRoutes/Controller/Service`, `departmentRoutes/Controller/Service` ↔ `UsersPage`, `DepartmentsPage`, `CreateUserModal`, `UserDetailModal`.
3. **Chấm công GPS / QR / FaceID Kiosk:** `attendanceRoutes/Controller`, `kioskRoutes`, `gpsAttendanceService`, `qrAttendanceService`, `kioskChallengeService`, `kioskAttendanceService`, `faceEnrollmentService`, `absentAttendanceService` ↔ `AttendancePage`, `KioskPage`, `LocationsPage`, `FaceEnrollmentModal`.
4. **Đơn từ 2 cấp:** `leaveRequestRoutes/Controller/Service` ↔ `LeaveRequestsPage`, `CreateLeaveModal`, `LeaveApprovalModal`, `LeaveDetailModal`.
5. **Bảng lương chuẩn 2026:** `payrollRoutes/Controller`, `payroll/calc.js`, `payroll/payrollAggregationService.js`, `payroll/payrollService.js` ↔ `PayrollPage`, `PayslipModal`, `SettingsPage`.
6. **Chatbot HR AI & Kho Tri thức RAG:** `aiRoutes/Controller`, `ai/gemini.js`, `ai/chat.service.js`, `ai/tools/declarations.js`, `policyRoutes/Controller/Service` ↔ `ChatWidget`, `MarkdownRenderer`, `RagKnowledgePage`.
7. **ML Dự báo thôi việc:** `analyticsRoutes`, `attritionPredictorService.js` ↔ `AttritionAnalyticsPage`, `components/analytics/*`.
8. **Tuyển dụng AI, Website Công khai & Đào tạo:** `recruitmentRoutes/Controller/Service`, `companyRoutes/Controller/Service` ↔ `RecruitmentPage`, `RecruitmentCmsPage`, `EmployeeHubCmsPage`, `LearningPage`, `LandingPage`, `NewsroomPage`, `CandidatePortalPage`.
9. **Thông báo Real-time & Kiểm toán:** `socket.js`, `notificationRoutes/Controller/Service`, `audit.js` ↔ `SocketContext`, `NotificationBell`, `AuditLogsPage`.
