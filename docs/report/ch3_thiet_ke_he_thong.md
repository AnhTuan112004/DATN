# CHƯƠNG 3. THIẾT KẾ HỆ THỐNG VÀ CƠ SỞ DỮ LIỆU

Tiếp nối phần phân tích nghiệp vụ ở Chương 2, Chương 3 trình bày bản thiết kế kỹ thuật cho hệ thống **PeopleInsight AI**, gồm bốn phần: kiến trúc phần mềm theo tầng, thiết kế giao diện người dùng (wireframe), thiết kế các lớp xử lý chính và lược đồ cơ sở dữ liệu MongoDB gồm đúng 11 collections.

Để mã nguồn dễ đọc, dễ bảo trì và tách biệt rõ giữa phần hiển thị với phần xử lý nghiệp vụ nhạy cảm, hệ thống sử dụng **Kiến trúc Phân tầng (Layered Architecture)** theo mô hình **Client-Server tách rời**. Cụ thể, phần giao diện chạy trên trình duyệt (**Frontend React 19 + TypeScript**) giao tiếp qua HTTPS/REST và WebSocket với máy chủ xử lý (**Backend Node.js + Express 5**). Phía máy chủ chia thành các tầng xếp chồng từ trên xuống dưới (tiếp nhận API → kiểm tra dữ liệu & phân quyền → xử lý nghiệp vụ & AI → truy vấn dữ liệu công ty), giúp mọi yêu cầu đều phải qua bước kiểm tra an toàn trước khi chạm vào cơ sở dữ liệu.

---

## 3.1 Thiết kế kiến trúc

### 3.1.1 Thiết kế tổng quan

Thiết kế kiến trúc gói tổng quan ở Hình 3.1 tuân theo ba nguyên tắc rõ ràng để tránh rối mã nguồn khi mở rộng:
1. **Phụ thuộc một chiều từ trên xuống:** Gói ở tầng trên chỉ gọi dịch vụ ở tầng ngay bên dưới; tầng dưới không gọi ngược lên tầng trên.
2. **Không phụ thuộc vòng tròn:** Hai gói ngang hàng không gọi chéo qua lại lẫn nhau.
3. **Không gọi tắt bỏ qua tầng:** Mọi yêu cầu từ trình duyệt bắt buộc đi qua lớp kiểm tra quyền và lọc mã công ty trước khi xuống cơ sở dữ liệu.

![Hình 3.1. Thiết kế tổng quát gói kiến trúc phân tầng hệ thống PeopleInsight AI](images/hinh3_1_package_tong_quat.png)

*Hình 3.1. Thiết kế tổng quát gói kiến trúc phân tầng hệ thống PeopleInsight AI*

Nhiệm vụ của từng gói trong năm tầng ở Hình 3.1 được chia như sau:

- **Tầng 1 — Giao diện người dùng (Presentation):**
  - `frontend.web_spa`: Giao diện làm việc cho nhân viên và bộ phận nhân sự trên React 19 + TypeScript, cập nhật thông báo tức thời qua Socket.io.
  - `frontend.kiosk_biometric`: Màn hình chấm công Kiosk chạy thư viện MediaPipe để kiểm tra người thật qua webcam trước khi gửi hai vector khuôn mặt 128 chiều về máy chủ.
  - `frontend.portal_public`: Trang giới thiệu công ty và cổng tuyển dụng công khai (`/careers`) cho ứng viên nộp CV mà không cần tài khoản nội bộ.
- **Tầng 2 — Tiếp nhận API & Kiểm tra đầu vào (API Tier):**
  - `backend.routes_middleware`: Tiếp nhận yêu cầu qua 14 nhóm đường dẫn API của Express 5, áp dụng lần lượt các bộ lọc bảo mật: giới hạn tốc độ gọi (`rateLimiter.js`), kiểm tra mã đăng nhập JWT (`auth.js`) hoặc mã thiết bị Kiosk (`kioskAuth.js`), kiểm tra quyền hạn (`rbac.js`) và ghi nhật ký (`audit.js`).
  - `backend.controllers_validations`: Dùng thư viện Zod ở chế độ chặt chẽ (`.strict()`) để loại bỏ các trường dữ liệu lạ do người dùng cố tình gửi thêm, sau đó chuyển yêu cầu sang tầng nghiệp vụ.
- **Tầng 3 — Xử lý nghiệp vụ & AI (Service Tier):**
  - `backend.core_services`: Xử lý đăng nhập, đổi và khôi phục mật khẩu OTP (`authService`), quản lý nhân viên, phòng ban, chấm công GPS/QR và duyệt đơn 2 cấp (`leaveRequestService`).
  - `backend.payroll_engine`: Chứa công thức tính lương 3 bước chuẩn năm 2026 (`calc.js`), hàm chọn chính sách theo ngày hiệu lực (`policyResolver.js`), gom ngày công (`payrollAggregationService`) và chốt khóa kỳ lương (`payrollService`).
  - `backend.ai_biometric_ml`: Giải mã vector khuôn mặt bằng AES-256-GCM trong bộ nhớ RAM rồi so khớp 1:N (`faceMatchingService`), điều phối Chatbot Gemini theo Phương án A ngắt trước khi lấy dữ liệu lương (`ai/chat.service.js`), và chấm điểm rủi ro nghỉ việc bằng mô hình học máy (`attritionPredictorService`).
- **Tầng 4 — Truy cập dữ liệu & Tách biệt công ty (Data Access Tier):**
  - `backend.tenant_isolation`: Dùng `AsyncLocalStorage` của Node.js kết hợp với plugin `tenantPlugin.js` để tự động gắn và khóa chặt mã công ty (`companyId`) cho mọi thao tác đọc và ghi, đồng thời chặn trường `companyId` không cho sửa đổi về sau.
  - `backend.models`: Chứa 11 lược đồ dữ liệu Mongoose (9 bảng chính P0 và 2 bảng mở rộng P1) cùng các chỉ mục chống trùng lặp theo từng công ty.
- **Tầng 5 — Lưu trữ & Dịch vụ bên ngoài (Persistence & Infra):**
  - `infra.mongodb_atlas`: Cơ sở dữ liệu MongoDB lưu tài liệu và bảo đảm giao dịch đồng bộ khi trừ phép hoặc chốt khóa bảng lương.
  - `infra.external_realtime`: Gồm Socket.io gửi thông báo riêng cho từng công ty, tác vụ chạy ngầm định kỳ (`node-cron`) nhắc hết hạn hợp đồng, dịch vụ Gmail SMTP gửi mã OTP quên mật khẩu và thư mời phỏng vấn, cùng kết nối HTTPS tới Google Gemini API.

### 3.1.2 Thiết kế chi tiết các gói

Hình 3.2 thể hiện cách tổ chức các thư mục mã nguồn thực tế bên trong **Frontend (`frontend/src/`)** và **Backend (`backend/src/`)** bám sát kiến trúc năm tầng ở trên.

![Hình 3.2. Thiết kế chi tiết các gói cấu trúc mã nguồn Frontend và Backend](images/hinh3_2_package_chi_tiet.png)

*Hình 3.2. Thiết kế chi tiết các gói cấu trúc mã nguồn Frontend và Backend*

Ở phía **Client (`frontend/src/`)**:
1. `pages/ & features/`: Gồm 13 trang màn hình được tải theo nhu cầu khi người dùng mở tới (`DashboardPage`, `UsersPage`, `DepartmentsPage`, `LocationsPage`, `AttendancePage`, `KioskPage`, `LeaveRequestsPage`, `PayrollPage`, `AttritionAnalyticsPage`, `RecruitmentPage`, `LandingPage`, `LoginPage`, `UnauthorizedPage`) và phần thử nghiệm FaceID `SpikeFaceBench`.
2. `components/`: Các thành phần dùng lại như khung giao diện chung `AppLayout`, cửa sổ đổi/quên mật khẩu (`ChangePasswordModal`, `ForgotPasswordModal`), khung chat `ChatWidget`, chuông thông báo `NotificationBell` và thanh tìm kiếm nhanh `CommandPalette`.
3. `context/ & hooks/`: Lưu trạng thái đăng nhập (`AuthContext`), kết nối thông báo thời gian thực (`SocketContext`) và chế độ màu sáng/tối (`ThemeContext`).
4. `api/ & utils/`: Gom toàn bộ lời gọi API qua Axios (`apiClient` tự làm mới token khi hết hạn) và bộ lọc làm sạch mã độc DOMPurify cho câu trả lời từ Trợ lý ảo.
5. `theme/ & types/`: Khai báo biến màu (`tokens.css`), quy tắc viền/bóng (`index.css`) và kiểu dữ liệu TypeScript.

Ở phía **Server (`backend/src/`)**:
1. `routes/` (14 tệp), `middleware/` và `validations/`: Tiếp nhận đường dẫn API (`/api/auth` đến `/api/policies`), xác thực phiên và kiểm tra tính hợp lệ dữ liệu gửi lên.
2. `controllers/` (13 tệp): Tiếp nhận tham số đã sạch để gọi xuống tầng dịch vụ; đồng thời `jobs/` và `socket.js` chạy các tác vụ định kỳ trong ngữ cảnh riêng của từng công ty.
3. `services/`, `services/payroll/` và `ai/`: Chứa toàn bộ logic tính toán, gọi xuống `plugins/tenantPlugin.js`, `models/` (11 bảng) và đọc tham số môi trường từ `config/`.

---

## 3.2 Thiết kế giao diện

### Thông số màn hình và thiết bị hỗ trợ

Hệ thống được thiết kế theo kiểu đáp ứng đa thiết bị (Responsive Web), tối ưu cho ba nhóm màn hình chính:
- **Máy tính bàn / Laptop (HR, CEO, Quản lý):** Kích thước chuẩn `1440 × 900 px` (tự co giãn hợp lý từ `1280 × 800 px` trở lên và hỗ trợ Full HD `1920 × 1080 px`). Chia bố cục gồm thanh menu bên trái rộng `240 px`, thanh tiêu đề trên cùng cao `64 px` và vùng nội dung chia lưới 12 cột.
- **Điện thoại di động (Nhân viên chấm công GPS, gửi đơn):** Khung chuẩn `390 × 844 px` (từ `360 px` đến `768 px`), đưa thanh điều hướng chính xuống cạnh dưới để dễ bấm bằng một tay.
- **Màn hình Kiosk chấm công tại văn phòng:** Khung ngang `1024 × 768 px` đến `1280 × 800 px`, mặc định dùng nền tối giúp dịu mắt khi camera chạy cả ngày.
- **Dải màu hỗ trợ:** Chuẩn màu `sRGB 24-bit` với hai giao diện **Sáng** và **Tối** chuyển đổi ngay qua nút gạt ở góc trên.

### Quy chuẩn thiết kế thống nhất (Phong cách Giấy & Mực)

Toàn bộ màu sắc và kiểu chữ được quy định tập trung trong hai tệp `frontend/src/theme/tokens.css` và `frontend/src/index.css`:

1. **Bảng màu rõ tương phản:**
   - *Chế độ Sáng (mặc định):* Nền giấy ấm (`#F6F3EC`), khung thẻ trắng (`#FFFFFF`), vùng phụ (`#EFEAE0`), chữ đen mực (`#14131A`), chữ chú thích (`#4A4856`) và màu nhấn xanh dương (`#2D4BFF`).
   - *Chế độ Tối:* Nền tối sâu (`#0E0D12`), nền thẻ (`#1A1922`), nền phụ (`#23222D`), chữ sáng kem (`#F3F0E8`) và đường viền bóng nổi màu xanh chanh (`#D4F34A`).
   - *Màu phân biệt chức năng:* Xanh chanh (`#D4F34A`) cho nút hành động chính; Xanh trời (`#A5DAFF`) cho chỉ số ngày công/phép; Cam đào (`#FFB48A`) cho cảnh báo lỗi hoặc hợp đồng sắp hết hạn; Tím nhạt (`#CBB8FF`) cho mục AI và dự báo nghỉ việc.
2. **Kiểu chữ dễ đọc tiếng Việt:** Dùng phông `'Bricolage Grotesque'` cho tiêu đề lớn, `'Be Vietnam Pro'` (`14 px`) cho văn bản và biểu mẫu hàng ngày, cùng `'JetBrains Mono'` cho con số tiền lương, mã OTP và mã nhân viên để các chữ số thẳng hàng, dễ đối chiếu.
3. **Nút bấm và khung thẻ:** Mọi nút bấm và thẻ nội dung dùng viền nét rõ `2 px` kèm bóng đổ cứng nhẹ (`3 px 3px 0`), giúp người dùng phân biệt ngay đâu là nút có thể bấm và đâu là vùng thông tin tĩnh.
4. **Cách đặt thông báo phản hồi cho người dùng:**
   - *Thông báo nhanh (Toast):* Hiện ở góc trên bên phải (hoặc chân màn hình trên Kiosk), tự tắt sau 3–4 giây khi báo chấm công xong, gửi đơn thành công hay khóa kỳ lương.
   - *Báo lỗi nhập liệu:* Hiện ngay dưới ô đang nhập sai (như email không đúng định dạng, mật khẩu dưới 6 ký tự, OTP hết hạn) kèm viền cam báo lỗi để người dùng sửa tại chỗ.
   - *Chuông thông báo thời gian thực:* Nằm cố định trên thanh đỉnh màn hình, tự cộng số thông báo mới qua Socket.io khi có đơn cần duyệt hoặc phiếu lương mới phát hành.

### Bản vẽ phác thảo giao diện (Wireframe)

Hình 3.3 và Hình 3.4 là hai bản vẽ bố cục phác thảo (Wireframe) thể hiện cách sắp xếp các vùng chức năng trước khi lập trình giao diện hoàn chỉnh ở Chương 4.

![Hình 3.3. Thiết kế giao diện Wireframe trang chủ Bảng điều khiển Desktop](images/hinh3_3_wireframe_desktop.png)

*Hình 3.3. Thiết kế giao diện Wireframe trang chủ Bảng điều khiển Desktop*

Ở màn hình Desktop (Hình 3.3), thanh bên trái hiển thị tên công ty và các mục chức năng lọc theo đúng vai trò người đăng nhập; thanh phía trên có ô tìm kiếm nhanh (`Ctrl + K`), nút đổi chế độ Sáng/Tối và chuông thông báo. Vùng giữa xếp 4 thẻ số liệu tổng quan ở hàng đầu, bên dưới chia 7 cột cho biểu đồ chấm công và 5 cột cho bảng cảnh báo nhân sự cùng nút mở nhanh Trợ lý ảo Chatbot ở góc dưới bên phải.

![Hình 3.4. Thiết kế giao diện Wireframe Mobile Responsive và Kiosk FaceID](images/hinh3_4_wireframe_mobile_kiosk.png)

*Hình 3.4. Thiết kế giao diện Wireframe Mobile Responsive và Kiosk FaceID*

Ở màn hình điện thoại (`390 × 844 px`, Hình 3.4A), thanh menu chuyển thành 5 nút lớn ở đáy màn hình để thao tác thuận tiện, đặt nút Check-in GPS ngay phía trên cùng ô báo lỗi rõ ràng bên dưới. Ở màn hình Kiosk (`1024 × 768 px`, Hình 3.4B), bên trái là khung camera định vị một khuôn mặt kèm lựa chọn nhập mã nhân viên dự phòng, còn bên phải xếp lần lượt hộp thử thách kiểm tra người thật (đếm ngược 60 giây), hộp kết quả nhận diện và cảnh báo tạm khóa nếu nhận diện sai 5 lần liên tiếp.

---

## 3.3 Thiết kế lớp

### 3.3.1 Một số lớp chủ đạo

Trong phần mềm, dữ liệu (Model) và xử lý nghiệp vụ (Service) được tách riêng để dễ bảo trì và kiểm thử. Dưới đây là chi tiết 4 cặp lớp quan trọng nhất kèm luồng trao đổi thông điệp giữa các đối tượng.

**Bảng 3.1.** Đặc tả thuộc tính và phương thức lớp `User` và `AuthService`

| Phương thức | Thuộc tính |
| :--- | :--- |
| `+ generateAccessToken(user): String`<br>`+ login({email, password, deviceId, userAgent, ip}): AuthSession`<br>`+ rotateRefreshToken({refreshToken, deviceId, userAgent, ip}): TokenPair`<br>`+ logout({userId, refreshToken, ip, userAgent}): Boolean`<br>`+ getMe(userId, companyId): UserProfile`<br>`+ changePassword({userId, currentPassword, newPassword, ip, userAgent}): void`<br>`+ forgotPassword({email, ip, userAgent}): void`<br>`+ resetPassword({email, otp, newPassword, ip, userAgent}): void`<br>`# preSaveForbidSave(): HookError` | `+ _id: ObjectId`<br>`+ companyId: ObjectId {immutable}`<br>`+ departmentId: ObjectId`<br>`+ managerId: ObjectId`<br>`+ employeeCode: String`<br>`+ fullName: String`<br>`+ email: String`<br>`+ role: Enum (CEO, HR_MANAGER, MANAGER, EMPLOYEE)`<br>`+ hireDate: Date`<br>`+ isActive: Boolean`<br>`+ contracts: ContractSubdoc[]`<br>`+ leaveBalance: {annualTotal, annualUsed, annualRemaining, sickUsed, sickRemaining}`<br>`- passwordHash: String {select: false}`<br>`- salaryConfig: SalaryConfigSubdoc {select: false}`<br>`- refreshTokens: RefreshTokenSubdoc[] {select: false}`<br>`- passwordReset: {otpHash, expiresAt} {select: false}` |

*Luồng trao đổi thông điệp — Quên mật khẩu & Đặt lại mật khẩu bằng OTP:* Khi người dùng nhập email tại màn hình quên mật khẩu, `authController` kiểm tra dữ liệu đầu vào rồi gọi `AuthService.forgotPassword()`. Hàm tìm tài khoản theo email, tạo mã OTP 6 số ngẫu nhiên (`crypto.randomInt`), băm một chiều (`SHA-256`) và lưu trực tiếp vào mục `passwordReset` trong `User` với hạn 10 phút, đồng thời nhờ `EmailService.sendPasswordResetOtpEmail()` gửi mã qua Gmail SMTP và ghi nhật ký `FORGOT_PASSWORD_REQUEST`. Khi người dùng nhập OTP và mật khẩu mới, `AuthService.resetPassword()` kiểm tra mã băm và hạn dùng, băm mật khẩu mới bằng `bcryptjs`, xóa toàn bộ `refreshTokens[]` cũ để bắt buộc đăng nhập lại an toàn và ghi nhật ký `RESET_PASSWORD_SUCCESS`.

**Bảng 3.2.** Đặc tả thuộc tính và phương thức lớp `Payroll` và động cơ `PayrollEngine`

| Phương thức | Thuộc tính |
| :--- | :--- |
| `+ calculatePIT(assessableIncome): TaxBreakdown`<br>`+ calculatePayroll(params): PayrollResult`<br>`+ resolvePolicyForDate(company, targetDate): TaxPolicySnapshot`<br>`+ runCompanyPayroll(companyId, period, actorId): Payroll[]`<br>`+ lockCompanyPayroll(companyId, period, lockedBy): LockSummary`<br>`+ unlockCompanyPayroll(companyId, period, actorId): UnlockSummary`<br>`+ getPayslip(companyId, userId, period): Payroll`<br>`+ getCompanyPayrolls(companyId, period): Payroll[]`<br>`# preUpdateRejectIfLocked(): HookError` | `+ _id: ObjectId`<br>`+ companyId: ObjectId`<br>`+ userId: ObjectId`<br>`+ period: String (YYYY-MM)`<br>`+ periodLockedAt: Date / null`<br>`+ lockedBy: ObjectId / null`<br>`+ policySnapshot: {personalDeduction, dependentDeduction, capBhxhBhyt, capBhtn, mealAllowanceCap, brackets}`<br>`+ standardWorkingDays, actualWorkingDays, paidLeaveDays: Number`<br>`+ otHoursWeekday, otHoursWeekend, otHoursHoliday, otHoursNight, nightWorkHours: Number`<br>`+ baseSalaryProrated, allowanceTotal, otPayTotal, nightPayTotal, mealAllowanceTotal, bonusTotal: Number`<br>`+ grossIncome, taxExemptOt, taxExemptMeal, taxExemptNight, taxExemptLeave, taxableIncome: Number`<br>`+ insurableSalary, bhxhEmployee, bhytEmployee, bhtnEmployee, totalInsuranceEmployee, totalInsuranceEmployer: Number`<br>`+ personalDeductionAmount, dependentDeductionAmount, assessableIncome, personalIncomeTax, netSalary: Number` |

*Luồng trao đổi thông điệp — Tính lương và Chốt khóa kỳ lương 2026:* Khi HR yêu cầu chạy bảng lương tháng `YYYY-MM`, `PayrollService.runCompanyPayroll()` dùng `policyResolver` lấy đúng bộ tham số 2026 theo ngày (trước `01/07/2026` dùng trần BHXH `46,8 triệu` và ăn ca `730.000đ`; từ `01/07/2026` dùng trần `50,6 triệu` và ăn ca `1.200.000đ`), nhờ `payrollAggregationService` gom công và giờ OT từ `AttendanceLog` và `LeaveRequest`, rồi chuyển vào `calc.calculatePayroll()`. Kết quả được lưu vào `Payroll` kèm ảnh chụp tham số `policySnapshot`. Khi HR bấm chốt khóa sổ (`lockCompanyPayroll`), trường `periodLockedAt` được gán thời điểm hiện tại khiến hệ thống chặn mọi thay đổi về sau đối với bảng lương, chấm công và đơn từ của kỳ đã chốt.

**Bảng 3.3.** Đặc tả thuộc tính và phương thức lớp `LeaveRequest` và `LeaveRequestService`

| Phương thức | Thuộc tính |
| :--- | :--- |
| `+ createLeaveRequest(currentUser, data): LeaveRequest`<br>`+ approveStage1(requestId, approverUser, {decision, comment}): LeaveRequest`<br>`+ approveStage2(requestId, approverUser, {decision, comment}): LeaveRequest`<br>`+ cancelLeaveRequest(requestId, currentUser, cancellationReason): LeaveRequest`<br>`+ getLeaveRequests(currentUser, filters): LeaveRequest[]`<br>`+ getLeaveRequestById(requestId, currentUser): LeaveRequest` | `+ _id: ObjectId`<br>`+ companyId: ObjectId`<br>`+ userId: ObjectId`<br>`+ type: Enum (ANNUAL, SICK, OT, WFH, FORGOT_CHECKIN, CUSTOM)`<br>`+ startDate, endDate: Date`<br>`+ durationDays, otHoursRequested: Number`<br>`+ forgotDetails: {targetDate, checkType, requestedTime}`<br>`+ reason, attachmentUrl, attachmentName, cancellationReason: String`<br>`+ status: Enum (PENDING, MANAGER_APPROVED, HR_APPROVED, REJECTED, CANCELLED)`<br>`+ managerApproval: {approverId, decision, decidedAt, comment}`<br>`+ hrApproval: {approverId, decision, decidedAt, comment}` |

*Luồng trao đổi thông điệp — Duyệt đơn nghỉ phép 2 cấp đồng bộ:* Nhân viên gửi đơn `ANNUAL`, hệ thống kiểm tra kỳ lương chưa khóa và số phép năm còn đủ trước khi lưu trạng thái `PENDING`. Trưởng bộ phận duyệt bước 1 (`approveStage1`) chuyển đơn sang `MANAGER_APPROVED` và gửi thông báo Socket.io sang HR. Ở bước 2 (`approveStage2`), dịch vụ mở một giao dịch MongoDB Transaction để đồng thời đổi trạng thái thành `HR_APPROVED` và trừ số ngày nghỉ khỏi `User.leaveBalance`. Nếu có hai người bấm duyệt trùng lúc hoặc số phép không đủ, toàn bộ thao tác tự động hủy bỏ để không xảy ra lỗi trừ sai phép; khi đơn đã duyệt bị hủy, ngày phép được cộng hoàn lại trong một giao dịch tương tự.

**Bảng 3.4.** Đặc tả thuộc tính và phương thức lớp `FaceTemplate` và `FaceMatchingService`

| Phương thức | Thuộc tính |
| :--- | :--- |
| `+ encryptDescriptors(descriptors): String`<br>`+ decryptDescriptors(encryptedPayload): Number[][]`<br>`+ getDecryptedDescriptors(): Number[][]`<br>`+ calculateEuclideanDistance(v1, v2): Number`<br>`+ calculateCosineDistance(v1, v2): Number`<br>`+ verifyLivenessContinuity(vStart, vEnd): ContinuityResult`<br>`+ matchFace1ToN(queryVector, faceTemplates): MatchDecision`<br>`+ generateChallenge(companyId, deviceId): NonceChallenge` | `+ _id: ObjectId`<br>`+ companyId: ObjectId`<br>`+ userId: ObjectId`<br>`- descriptors: Number[][] {128D vectors}`<br>`- encryptedPayload: String {iv:authTag:encrypted}`<br>`+ modelName: String`<br>`+ modelVersion: String`<br>`+ vectorDimension: Number (128)`<br>`+ hasConsent: Boolean`<br>`+ consentTimestamp: Date`<br>`+ consentPolicyVersion: String`<br>`+ enrolledBy: ObjectId`<br>`+ registeredAt: Date`<br>`# MATCHING_THRESHOLDS: {LIVENESS_SAME_PERSON <= 0.40, AMBIGUITY_MARGIN >= 0.15}` |

### 3.3.2 Sơ đồ lớp

Hình 3.5 thể hiện bức tranh tổng thể các lớp dữ liệu và lớp dịch vụ chính trong hệ thống theo chuẩn UML 2.5, kèm số lượng liên kết (`1`, `0..1`, `0..*`, `1..*`) và chiều phụ thuộc giữa các lớp.

![Hình 3.5. Sơ đồ lớp tổng quát hệ thống PeopleInsight AI (UML 2.5)](images/hinh3_5_class_diagram.png)

*Hình 3.5. Sơ đồ lớp tổng quát hệ thống PeopleInsight AI (UML 2.5)*

---

## 3.4 Thiết kế cơ sở dữ liệu

Cơ sở dữ liệu MongoDB được tổ chức thành **đúng 11 collections** (9 bảng cốt lõi P0 và 2 bảng mở rộng P1). Thiết kế áp dụng nguyên tắc **gộp thông tin gắn liền theo đối tượng** (như gộp hợp đồng, quỹ phép và cấu hình lương vào ngay hồ sơ `users`; gộp ca làm việc, điểm GPS, thiết bị Kiosk và chính sách thuế vào `companies.settings`) để giảm số lần phải nối nhiều bảng khi đọc dữ liệu. Các bảng phát sinh lớn dần theo tháng (như chấm công, đơn từ, bảng lương, thông báo và nhật ký kiểm toán) được tách riêng và nối bằng mã khóa ngoại kèm chỉ mục theo mã công ty `companyId`.

### 3.4.1 Danh sách bảng (11 Collections)

Chi tiết từng trường dữ liệu, kiểu dữ liệu và công dụng của 11 collections được liệt kê từ Bảng 3.5 đến Bảng 3.15.

**Bảng 3.5.** Cấu trúc Collection `companies` (P0 — Cấu hình doanh nghiệp & chính sách 2026)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính định danh công ty. |
| `name`, `code` | `String` | Tên doanh nghiệp và mã công ty duy nhất (`unique: true`). |
| `settings.region` | `String (Enum)` | Vùng lương tối thiểu của doanh nghiệp (`I`, `II`, `III`, `IV`, mặc định `'I'`). |
| `settings.shifts[]` | `Array<Object>` | Danh sách ca làm việc: `shiftCode`, `startTime`, `endTime`, `gracePeriodMinutes` (phút đi trễ cho phép). |
| `settings.locations[]` | `Array<Object>` | Tọa độ GPS các văn phòng: `locationId`, `name`, `latitude`, `longitude`, `radiusMeters`, `isPrimary`. |
| `settings.activeLocationId` | `String` | Mã văn phòng đang kích hoạt để đối chiếu chấm công GPS. |
| `settings.devices[]` | `Array<Object>` | Các máy Kiosk đã cấp phép: `deviceId`, `kioskSecretTokenHash` (mã băm SHA-256), `description`, `isActive`. |
| `settings.minWageByRegion[]` | `Array<Object>` | Mức lương tối thiểu vùng (Vùng I 2026: `5.310.000đ`) kèm ngày áp dụng `effectiveFrom`, `effectiveTo`. |
| `settings.taxPolicies[]` | `Array<Object>` | Hai mốc chính sách năm 2026: giảm trừ bản thân (`15,5M`), người phụ thuộc (`6,2M`), trần ăn ca (`730k` / `1,2M`), biểu thuế 5 bậc `brackets[]`. |
| `settings.insuranceRates[]` | `Array<Object>` | Tỷ lệ trích đóng bảo hiểm của nhân viên (`10,5%`), công ty (`21,5%`), trần BHXH/BHYT (`46,8M` trước 01/07; `50,6M` từ 01/07) và `capBhtn`. |
| `settings.otRates`, `nightShiftRate`, `otNightAdditionalRate` | `Object / Number` | Hệ số OT ngày thường (`1.5`), cuối tuần (`2.0`), ngày lễ (`3.0`), phụ cấp làm đêm (`0.3`) và cộng thêm OT đêm (`0.2`). |
| `settings.holidays[]` | `Array<Object>` | Danh sách ngày nghỉ lễ trong năm (`date`, `name`). |

**Bảng 3.6.** Cấu trúc Collection `users` (P0 — Hồ sơ nhân sự, hợp đồng, phép và bảo mật)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính nhân viên. |
| `companyId` | `ObjectId` | Mã công ty (`immutable: true`), khóa cứng không cho đổi sang công ty khác. |
| `departmentId`, `managerId` | `ObjectId` | Mã phòng ban đang trực thuộc và mã người quản lý trực tiếp. |
| `employeeCode` | `String` | Mã nhân viên (`NVxxxx`), không được trùng trong cùng công ty. |
| `fullName`, `email`, `phone`, `avatarUrl` | `String` | Họ tên, số điện thoại, ảnh đại diện và email đăng nhập duy nhất. |
| `passwordHash` | `String` | Mật khẩu đã băm bằng `bcryptjs` (`select: false` — ẩn khi truy vấn thông thường). |
| `role` | `String (Enum)` | Vai trò: `CEO`, `HR_MANAGER`, `MANAGER`, `EMPLOYEE`. |
| `hireDate`, `isActive` | `Date / Boolean` | Ngày vào làm và trạng thái còn đang làm việc hay đã nghỉ. |
| `contracts[]` | `Array<Object>` | Danh sách hợp đồng lao động: `contractNumber`, `contractType` (`PROBATION`, `DEFINITE`, `INDEFINITE`), `effectiveFrom`, `effectiveTo`, `baseSalary`, `allowance`, `status`, `signedDate`. |
| `leaveBalance` | `Object` | Số ngày phép năm và phép ốm: `annualTotal`, `annualUsed`, `annualRemaining`, `seniorityBonusDays`, `sickUsed`, `sickRemaining`. |
| `salaryConfig` | `Object` | Cấu hình lương (`select: false`): `baseSalary`, `positionAllowance`, `mealAllowance`, `dependentsCount`, `isResident`, `contractDurationMonths`. |
| `refreshTokens[]` | `Array<Object>` | Tối đa 5 phiên đăng nhập gần nhất (`select: false`): `token`, `family`, `deviceId`, `userAgent`, `ip`, `expiresAt`, `rotatedAt`. |
| `passwordReset` | `Object` | Mã OTP khôi phục mật khẩu (`select: false`): `otpHash` (SHA-256), `expiresAt`. |
| `totalWorkingYears`, `numCompaniesWorked` | `Number` | Hai thông số kinh nghiệm phục vụ dự báo nguy cơ nghỉ việc. |

**Bảng 3.7.** Cấu trúc Collection `faceTemplates` (P0 — Mẫu sinh trắc học khuôn mặt)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính bản ghi khuôn mặt. |
| `companyId`, `userId` | `ObjectId` | Bảo đảm mỗi nhân viên chỉ có tối đa 1 hồ sơ khuôn mặt trong công ty. |
| `descriptors` | `Array<Array<Number>>` | Tập 3–5 mẫu vector 128 chiều (không lưu ảnh mặt gốc). |
| `encryptedPayload` | `String` | Chuỗi dữ liệu đã mã hóa AES-256-GCM dạng `iv:authTag:encrypted`, chỉ giải mã tạm trong RAM lúc so khớp. |
| `modelName`, `modelVersion`, `vectorDimension` | `String / Number` | Tên mô hình trích xuất đặc trưng và số chiều (`128`). |
| `hasConsent`, `consentTimestamp`, `consentPolicyVersion` | `Boolean / Date / String` | Ghi nhận sự đồng ý của nhân viên theo Luật Bảo vệ Dữ liệu Cá nhân. |
| `enrolledBy`, `registeredAt` | `ObjectId / Date` | Mã cán bộ nhân sự giám sát lấy mẫu tại văn phòng và thời điểm đăng ký. |

**Bảng 3.8.** Cấu trúc Collection `departments` (P0 — Cây cơ cấu phòng ban 2 cấp)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính phòng ban. |
| `companyId` | `ObjectId` | Mã công ty sở hữu phòng ban. |
| `name`, `code`, `description` | `String` | Tên, mô tả và mã viết tắt của phòng ban (duy nhất trong từng công ty). |
| `parentDepartmentId` | `ObjectId / null` | Mã khối/phòng ban cấp trên để ghép thành cây 2 tầng. |
| `managerId` | `ObjectId / null` | Mã trưởng phòng phụ trách duyệt đơn bước 1. |

**Bảng 3.9.** Cấu trúc Collection `attendanceLogs` (P0 — Nhật ký chấm công)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính bản ghi công ngày. |
| `companyId`, `userId`, `date` | `ObjectId / String` | Chỉ mục duy nhất theo ngày (`YYYY-MM-DD`) giúp mỗi nhân viên có 1 dòng chấm công tổng hợp mỗi ngày. |
| `checkInTime`, `checkOutTime` | `Date` | Giờ vào ca và giờ tan ca thực tế. |
| `method` | `String (Enum)` | Hình thức chấm công: `FACE`, `GPS`, `QR`, `MANUAL_ADJUSTMENT`. |
| `status` | `String (Enum)` | Trạng thái bản ghi: `VALID`, `SUSPICIOUS`, `ABSENT`. |
| `deviceId`, `location` | `String / Object` | Mã Kiosk hoặc tọa độ GPS (`latitude`, `longitude`, `accuracy`, `distanceMeters`). |
| `workDurationMinutes`, `overtimeMinutes`, `nightShiftMinutes` | `Number` | Số phút làm việc trong ca, số phút làm thêm (OT) và số phút làm khung giờ đêm (22h–06h). |
| `isLate`, `isEarlyLeave` | `Boolean` | Đánh dấu có đi muộn hoặc về sớm so với ca làm việc hay không. |
| `adjustmentReason`, `adjustedBy` | `String / ObjectId` | Lý do sửa công và mã người thực hiện điều chỉnh. |

**Bảng 3.10.** Cấu trúc Collection `leaveRequests` (P0 — Đơn từ & quy trình duyệt 2 cấp)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính đơn từ. |
| `companyId`, `userId` | `ObjectId` | Công ty và nhân viên đứng tên gửi đơn. |
| `type` | `String (Enum)` | 6 loại đơn: `ANNUAL`, `SICK`, `OT`, `WFH`, `FORGOT_CHECKIN`, `CUSTOM`. |
| `startDate`, `endDate`, `durationDays`, `otHoursRequested` | `Date / Number` | Thời gian xin nghỉ, tổng số ngày hoặc số giờ đăng ký làm thêm. |
| `forgotDetails` | `Object` | Thông tin cho đơn quên chấm công: `{ targetDate, checkType (CHECK_IN, CHECK_OUT, BOTH), requestedTime }`. |
| `reason`, `attachmentUrl`, `attachmentName`, `cancellationReason` | `String` | Lý do, đường dẫn tệp đính kèm và lý do hủy đơn (nếu hủy). |
| `status` | `String (Enum)` | Trạng thái duyệt: `PENDING`, `MANAGER_APPROVED`, `HR_APPROVED`, `REJECTED`, `CANCELLED`. |
| `managerApproval`, `hrApproval` | `Object` | Lưu người duyệt (`approverId`), kết quả (`decision`), thời điểm (`decidedAt`) và ghi chú (`comment`) ở cả 2 cấp duyệt. |

**Bảng 3.11.** Cấu trúc Collection `payrolls` (P0 — Bảng lương & khóa kỳ nguyên tử)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính phiếu lương tháng. |
| `companyId`, `userId`, `period` | `ObjectId / String` | Chỉ mục duy nhất theo tháng (`YYYY-MM`), tránh tạo trùng phiếu lương. |
| `periodLockedAt`, `lockedBy` | `Date / ObjectId` | Thời điểm chốt khóa kỳ lương và mã người chốt; nếu có giá trị sẽ chặn mọi sửa đổi. |
| `policySnapshot` | `Object` | Lưu nguyên bộ thông số chính sách lúc tính để giữ nguyên lịch sử dù sau này luật có đổi. |
| `standardWorkingDays`, `actualWorkingDays`, `paidLeaveDays`, `otHoursWeekday`, `otHoursWeekend`, `otHoursHoliday`, `otHoursNight`, `nightWorkHours` | `Number` | Số ngày công chuẩn, ngày công thực tế, ngày phép hưởng lương, số giờ OT và giờ làm đêm chi tiết theo từng loại ngày. |
| `baseSalaryProrated`, `allowanceTotal`, `otPayTotal`, `nightPayTotal`, `mealAllowanceTotal`, `bonusTotal`, `grossIncome` | `Number` | Bước 1: Lương thực tế theo công, phụ cấp, tiền OT, làm đêm, ăn ca, thưởng và tổng thu nhập Gross. |
| `taxExemptOt`, `taxExemptMeal`, `taxExemptNight`, `taxExemptLeave`, `taxableIncome` | `Number` | Bước 2: Các khoản được miễn thuế theo luật 2026 và thu nhập chịu thuế. |
| `insurableSalary`, `bhxhEmployee`, `bhytEmployee`, `bhtnEmployee`, `totalInsuranceEmployee`, `totalInsuranceEmployer`, `personalDeductionAmount`, `dependentDeductionAmount`, `assessableIncome`, `personalIncomeTax`, `netSalary` | `Number` | Bước 3: Tiền bảo hiểm NLĐ (10,5%) & DN (21,5%), giảm trừ `15,5M` + `6,2M/NPT`, thuế TNCN 5 bậc và tiền thực nhận Net. |

**Bảng 3.12.** Cấu trúc Collection `notifications` (P0 — Thông báo thời gian thực)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính thông báo. |
| `companyId`, `userId` | `ObjectId` | Công ty và người nhận thông báo. |
| `title`, `message` | `String` | Tiêu đề và nội dung thông báo hiển thị trên chuông thông báo. |
| `type` | `String (Enum)` | 7 nhóm thông báo (`SYSTEM`, `LEAVE_REQUEST`, `ATTENDANCE_ALERT`, `CONTRACT_EXPIRY`, `PAYROLL_READY`, `ROLE_PROPOSAL`, `TRANSFER_PROPOSAL`). |
| `isRead`, `data` | `Boolean / Mixed` | Cờ đánh dấu đã đọc và đường dẫn mở nhanh trang liên quan. |

**Bảng 3.13.** Cấu trúc Collection `auditLogs` (P0 — Nhật ký kiểm toán hệ thống)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính bản ghi kiểm toán. |
| `companyId`, `userId`, `targetUserId` | `ObjectId` | Công ty, người thao tác và người bị tác động (ví dụ khi HR/CEO xem lương nhân viên). |
| `action` | `String` | Tên hành động trong `AUDIT_ACTIONS` (`LOGIN`, `VIEW_SALARY_OTHER`, `LOCK_PAYROLL`, `AI_TOOL_CALL`, `RESET_PASSWORD_SUCCESS`...). |
| `ipAddress`, `userAgent` | `String` | Địa chỉ IP và trình duyệt của người thực hiện thao tác. |
| `details`, `timestamp` | `Mixed / Date` | Thông tin chi tiết bổ sung (tuyệt đối không lưu mật khẩu hay vector khuôn mặt) và thời gian ghi nhận. |

**Bảng 3.14.** Cấu trúc Collection `policyChunks` (P1 — Phân đoạn nội quy lao động cho RAG)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính đoạn nội quy. |
| `companyId` | `ObjectId` | Phân tách tài liệu nội quy riêng theo từng công ty. |
| `title`, `content`, `category` | `String` | Tiêu đề, nội dung đoạn văn bản trích xuất từ quy chế và nhóm chủ đề. |
| `embedding` | `Array<Number>` | Vector 768 chiều biểu diễn ngữ nghĩa để AI tìm đoạn nội quy sát câu hỏi nhất. |
| `sourceDocument` | `String` | Tên tệp quy chế/nội quy gốc đã tải lên. |

**Bảng 3.15.** Cấu trúc Collection `jobPostings` (P1 — Tuyển dụng & Sàng lọc CV AI)

| Trường | Kiểu dữ liệu | Mô tả |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | Khóa chính tin tuyển dụng. |
| `companyId`, `departmentId` | `ObjectId` | Công ty và phòng ban cần tuyển người. |
| `title`, `jobDescription` | `String` | Tên vị trí và mô tả công việc. |
| `requirements`, `salaryRange` | `Object` | Kỹ năng yêu cầu, số năm kinh nghiệm, điểm sàn và khoảng lương dự kiến. |
| `status` | `String (Enum)` | Trạng thái tin tuyển dụng: `OPEN` (đang mở) hoặc `CLOSED` (đã đóng). |
| `candidates[]` | `Array<Object>` | Danh sách ứng viên nộp hồ sơ: `fullName`, `email`, `phone`, `cvUrl`, điểm `aiScore` (0–100), nhận xét `aiSummary`, phân tích kỹ năng `aiScreening`, trạng thái (`APPLIED`, `SCREENED`, `INTERVIEW`, `OFFER`, `REJECTED`), lịch phỏng vấn `interviewDetails` và thời điểm nộp `appliedAt`. |

### 3.4.2 Biểu đồ thực thể liên kết (E-R Diagram)

Hình 3.6 minh họa mối quan hệ giữa toàn bộ 11 collections trong cơ sở dữ liệu MongoDB, phân biệt rõ 9 bảng cốt lõi (P0) và 2 bảng mở rộng (P1).

![Hình 3.6. Biểu đồ thực thể liên kết (E-R Diagram) 11 Collections hệ thống PeopleInsight AI](images/hinh3_6_erd_11_collections.png)

*Hình 3.6. Biểu đồ thực thể liên kết (E-R Diagram) 11 Collections hệ thống PeopleInsight AI*

Trong sơ đồ liên kết ở Hình 3.6, `companies` là gốc phân chia ranh giới dữ liệu cho toàn hệ thống qua liên kết `1 : N` tới các bảng còn lại. Nhờ gộp các thành phần phụ như hợp đồng (`contracts[]`), quỹ phép (`leaveBalance`), cấu hình lương (`salaryConfig`) vào thẳng bảng `users`, màn hình tra cứu hồ sơ hoặc tính lương chỉ cần đọc gọn một tài liệu thay vì nối nhiều bảng rời rạc. Riêng `faceTemplates` được tách làm bảng riêng với quan hệ `1 : 0..1` để bảo mật vector khuôn mặt đã mã hóa AES-256-GCM và cho phép xóa sạch ngay khi nhân viên rút lại sự đồng ý hoặc nghỉ việc.
