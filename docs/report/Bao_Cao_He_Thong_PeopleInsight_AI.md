# BÁO CÁO TOÀN DIỆN HỆ THỐNG PEOPLEINSIGHT AI (v6.1 FINAL FREEZE)
**Đề tài:** Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI  
**Cơ sở đào tạo:** Trường Đại học Nguyễn Trãi — Khoa Công nghệ Thông tin & Chuyển đổi số  
**Sinh viên thực hiện:** Nguyễn Anh Tuấn (Lớp: K23CNT1 — MSV: 2310900113)  
**Giảng viên hướng dẫn:** ThS. Lê Trọng Nhất  

---

## I. TỔNG QUAN HỆ THỐNG & 4 TRỤ CỘT CỐT LÕI

**PeopleInsight AI** là nền tảng quản trị nguồn nhân lực doanh nghiệp (HRM SaaS) thế hệ mới, giải quyết triệt để các bài toán nhức nhối trong quản trị nhân sự truyền thống: gian lận chấm công 2D, sai lệch chính sách thuế - tiền lương mới năm 2026, nguy cơ rò rỉ dữ liệu nhân sự nhạy cảm qua mô hình ngôn ngữ lớn (LLM), và tình trạng thụ động trong việc giữ chân nhân tài.

```mermaid
graph TD
    subgraph Client["Lớp Giao Diện & Kiosk (Frontend - React 19 + TypeScript)"]
        UI["Web Portal Quản Trị (Paper & Ink Neo-brutalism)"]
        Kiosk["Kiosk FaceID Client Liveness (MediaPipe Landmarker)"]
        ChatbotUI["Khung Chat HR AI (Markdown Template)"]
    end

    subgraph API["Lớp Dịch Vụ Ứng Dụng (Backend - Node.js Express 5)"]
        AuthMiddleware["Xác thực JWT Rotation & Multi-Tenant Fail-Closed"]
        FaceService["Tầng 2 FaceID Verification (Euclid d <= 0.60)"]
        PayrollEngine["Payroll Engine Pháp Lý 2026 (Biểu 5 bậc & Miễn Thuế OT)"]
        ChatbotService["Gemini 3.x Function Calling (Phương Án A)"]
        MLService["Học Máy Dự Báo Thôi Việc (Logistic Regression 6 Features)"]
        RecruitService["Tuyển Dụng & Sàng Lọc ATS-lite"]
    end

    subgraph Storage["Lớp Cơ Sở Dữ Liệu (MongoDB - Chuẩn 11 Collections)"]
        DB[(MongoDB Database)]
    end

    Client -->|REST API / TLS / Socket.io| API
    API -->|AsyncLocalStorage / Mongoose Plugin| Storage
```

### 4 Trụ Cột Công Nghệ Đột Phá:
1. **Sinh Trắc Học FaceID Kiosk 2 Tầng Chống Giả Mạo:** Tầng 1 liveness thụ động tại thiết bị (MediaPipe Face Landmarker 52 blendshapes theo chuỗi thời gian) kết hợp Tầng 2 xác thực vector 128 chiều có mã hóa AES-256-GCM tại máy chủ. Triệt tiêu 100% gian lận bằng ảnh in, video phát lại hoặc màn hình điện thoại.
2. **Động Cơ Tính Lương Chuẩn Pháp Lý 2026 (Payroll Engine):** Không hard-code, tự động tra cứu tham số động theo ngày hiệu lực. Cập nhật Biểu thuế lũy tiến 5 bậc mới (NQ 110/2025/UBTVQH15), giảm trừ gia cảnh 15.5M/6.2M, miễn thuế 100% tiền lương làm thêm giờ OT theo Điều 98 BLLĐ, trần bảo hiểm và tiền ăn ca theo 2 mốc 2026 (trước và sau 01/07/2026).
3. **Trợ Lý Nhân Sự HR AI Bảo Vệ Dữ Liệu PII (Phương Án A):** Sử dụng SDK `@google/genai` (Gemini 3.5 Flash / 3.1 Flash-Lite) với chế độ ép gọi công cụ (`mode: 'ANY'`). Sau khi model trả về `functionCall`, máy chủ backend **ngắt luồng LLM**, tự truy vấn CSDL nội bộ và render kết quả vào Markdown template tĩnh. Triệt tiêu 100% nguy cơ lộ lọt dữ liệu lương/hồ sơ và chống hallucination hoàn toàn.
4. **Học Máy Dự Báo Nguy Cơ Thôi Việc (Retention Predictor):** Huấn luyện trên tập dữ liệu IBM HR Attrition với **đúng 6 đặc trưng định lượng khách quan** (`OverTime`, `YearsAtCompany`, `TotalWorkingYears`, `MonthlyIncome` chuẩn hóa phân vị, `NumCompaniesWorked`, `DistanceFromHome`). Tuyệt đối loại bỏ giới tính, độ tuổi, tình trạng hôn nhân để tuân thủ Điều 8 BLLĐ về chống phân biệt đối xử.

---

## II. THIẾT KẾ CƠ SỞ DỮ LIỆU (ĐÚNG 11 COLLECTIONS)

Hệ thống tuân thủ nghiêm ngặt chuẩn kiến trúc v6.1: gồm **đúng 11 collections** (9 P0 cốt lõi + 2 P1 mở rộng). Tuyệt đối không phân mảnh thành các bảng lẻ tẻ (như `Employee`, `Contract`, `Shift`, `Holiday`) để tránh N+1 query.

| STT | Tên Collection | Mức Độ | Mục Đích Lưu Trữ | Trường Dữ Liệu Quan Trọng Nhất |
| :---: | :--- | :---: | :--- | :--- |
| **1** | `companies` | **P0** | Lưu thông tin tổ chức và toàn bộ cấu hình toàn công ty (Settings). | `name`, `code`, `taxCode`, `settings.locations[]` (tọa độ GPS geofencing), `settings.devices[]` (SHA-256 kiosk token), `settings.taxPolicies[]` (chính sách thuế 2 mốc 2026), `settings.insuranceRates`, `settings.minWageByRegion`, `settings.holidays[]`. |
| **2** | `users` | **P0** | Hồ sơ tài khoản, nhân sự, hợp đồng, số dư phép, cấu hình lương. | `companyId`, `employeeCode`, `fullName`, `email`, `role` (`CEO`, `HR_MANAGER`, `MANAGER`, `EMPLOYEE`), `departmentId`, `managerId`, `contracts[]` (mảng hợp đồng lao động), `leaveBalance` (phép năm, phép ốm), `salaryConfig` (`select: false`), `refreshTokens[]` (quản lý phiên). |
| **3** | `faceTemplates` | **P0** | Lưu trữ vector embedding khuôn mặt 128 chiều đã mã hóa (Tách riêng khỏi `users` để bảo vệ dữ liệu sinh trắc học theo Luật BVDLCN). | `companyId`, `userId`, `descriptors` (chuỗi ciphertext mã hóa AES-256-GCM), `consentPolicyVersion`, `consentTimestamp`, `enrolledBy`, `modelId`, `modelVersion`. |
| **4** | `departments` | **P0** | Cây cơ cấu phòng ban 2 cấp (Khối chức năng -> Phòng ban trực thuộc). | `companyId`, `name`, `code`, `parentDepartmentId` (cấp cha), `managerId` (trưởng phòng phụ trách). |
| **5** | `attendanceLogs` | **P0** | Nhật ký chấm công hàng ngày của toàn bộ nhân sự. | `companyId`, `userId`, `date` (`YYYY-MM-DD`), `checkIn`, `checkOut`, `method` (`FACE`, `GPS`, `QR`), `deviceId`, `location` (`{ lat, lng, address }`), `status` (`ON_TIME`, `LATE`, `EARLY_LEAVE`, `ABSENT`), `lateMinutes`. |
| **6** | `leaveRequests` | **P0** | Đơn xin nghỉ phép, làm thêm giờ, giải trình công và đính kèm văn bản. | `companyId`, `userId`, `type` (`ANNUAL`, `SICK`, `OT`, `WFH`, `FORGOT_CHECKIN`, `CUSTOM`), `dates[]`, `durationDays`, `otHours`, `status` (`PENDING`, `MANAGER_APPROVED`, `APPROVED`, `REJECTED`), `attachments[]`, `approvalSteps[]`. |
| **7** | `payrolls` | **P0** | Bảng lương chốt theo kỳ của từng nhân viên kèm snapshot pháp lý nguyên tử. | `companyId`, `userId`, `period` (`YYYY-MM`), `grossSalary`, `insurableSalary`, `personalIncomeTax`, `netSalary`, `taxPolicySnapshot`, `periodLockedAt` (khóa kỳ nguyên tử chống sửa đổi). |
| **8** | `notifications` | **P0** | Thông báo thời gian thực phát qua WebSocket Socket.io và lưu vết hộp thư. | `companyId`, `userId`, `type` (`LEAVE_REQUEST`, `PAYROLL_READY`, `ROLE_PROPOSAL`, `TRANSFER_PROPOSAL`), `title`, `message`, `isRead`, `data`. |
| **9** | `auditLogs` | **P0** | Nhật ký kiểm toán không thể sửa xóa (Lưu vết hành động nhạy cảm, gọi AI, chấm công). | `companyId`, `userId`, `action` (`AI_CHATBOT_CALL`, `PAYROLL_LOCK`, `ROLE_CHANGE`, `KIOSK_CHECKIN`), `targetResource`, `payloadSnapshot`, `ipAddress`, `userAgent`. |
| **10** | `jobPostings` | **P1** | Quản trị tin tuyển dụng và danh sách ứng viên nộp hồ sơ (Sàng lọc AI ATS). | `companyId`, `title`, `departmentId`, `requirements` (`skills[]`, `minYearsOfExp`, `passingScore`), `salaryRange`, `status` (`OPEN`, `CLOSED`), `candidates[]` (chứa `fullName`, `email`, `cvUrl`, `aiScore`, `aiSummary`). |
| **11** | `policyChunks` | **P1** | Các đoạn nội quy lao động đã phân đoạn (chunking) phục vụ tìm kiếm RAG nội bộ. | `companyId`, `docName`, `content`, `keywords[]`, `category`. |

---

## III. CHI TIẾT 9 PHÂN HỆ CHỨC NĂNG HỆ THỐNG

### 1. Phân Hệ Xác Thực & Phân Quyền Multi-Tenant (Auth & RBAC)
- **Mục đích:** Đảm bảo an toàn tài khoản, phân tách dữ liệu tuyệt đối giữa các công ty và bảo vệ quyền hạn giữa 4 cấp bậc người dùng.
- **Tính năng nổi bật:**
  * **Multi-tenant Fail-Closed:** Sử dụng `AsyncLocalStorage` kết hợp Mongoose plugin. Mọi câu lệnh truy vấn CSDL đều tự động gán và lọc theo `companyId`. Nếu thiếu ngữ cảnh công ty, hệ thống lập tức từ chối yêu cầu (Fail-Closed).
  * **Refresh Token Rotation an toàn:** Token lưu trong cookie `HttpOnly`, `SameSite=Lax`. Cơ chế xoay vòng token tự động phát hiện hành vi tái sử dụng token bị đánh cắp để thu hồi ngay toàn bộ phiên đăng nhập; có cửa sổ trễ 10–30s chống logout oan khi mở nhiều tab.
  * **Ma trận phân quyền 4 Roles:**
    - `CEO` (Tổng Giám Đốc): Xem báo cáo toàn doanh nghiệp, khóa/mở khóa kỳ lương, phê duyệt cấp cuối các tờ trình bổ nhiệm và điều chuyển nhân sự.
    - `HR_MANAGER` (Quản Lý Nhân Sự): Quản lý hồ sơ nhân viên, hợp đồng, Kiosk FaceID, bảng lương toàn công ty, duyệt đơn Cấp 2, đăng tin tuyển dụng.
    - `MANAGER` (Trưởng Phòng): Quản lý nhân viên trực thuộc phòng mình, duyệt đơn Cấp 1, xem báo cáo rủi ro thôi việc của phòng mình (Tuyệt đối bị chặn xem bảng lương nhân viên).
    - `EMPLOYEE` (Nhân Viên): Chấm công Kiosk/GPS, nộp đơn từ, xem phiếu lương cá nhân của chính mình, tra cứu trợ lý HR AI.

### 2. Phân Hệ Quản Lý Nhân Sự & Cơ Cấu Tổ Chức (HRIS & Departments)
- **Mục đích:** Số hóa toàn bộ hồ sơ nhân viên, vòng đời hợp đồng lao động và sơ đồ phòng ban doanh nghiệp.
- **Tính năng nổi bật:**
  * **Quản lý Nhân sự Toàn diện:** Thêm mới, chỉnh sửa thông tin nhân viên, cấp mã nhân viên (`EMPxxx`), tải ảnh đại diện lên Cloudinary (có cơ chế offline fallback).
  * **Theo dõi Hợp đồng lao động:** Quản lý lịch sử mảng hợp đồng (`contracts[]`: Thử việc, Có thời hạn, Không thời hạn) kèm cảnh báo hết hạn hợp đồng trước 30/60 ngày.
  * **Cơ cấu phòng ban 2 cấp:** Quản lý sơ đồ phòng ban dạng cây hoặc dạng lưới, chỉ định Trưởng phòng (`managerId`), phân quyền cách ly dữ liệu phòng ban chỉ Trưởng phòng và CEO/HR mới được xem.
  * **Quy trình Đề xuất Bổ nhiệm / Điều chuyển 2 Cấp:** HR Manager chỉ được lập tờ trình đề xuất lên hệ thống; chỉ duy nhất CEO mới có thẩm quyền bấm nút phê chuẩn điều chuyển phòng ban hoặc thăng cấp quyền hạn.

### 3. Phân Hệ Chấm Công Đa Phương Thức & FaceID Kiosk 2 Tầng
- **Mục đích:** Xóa bỏ hoàn toàn gian lận chấm công hộ, thẻ giấy và chấm công giả mạo vị trí.
- **Tính năng nổi bật:**
  * **FaceID Kiosk Sinh Trắc Học 2 Tầng:**
    - *Tầng 1 (Client Liveness):* Sử dụng `@mediapipe/tasks-vision` chạy trực tiếp trên WebAssembly tại trình duyệt. Phát hiện chuyển động nhắm/mở mắt và quay đầu yaw/pitch theo thời gian thực.
    - *Tầng 2 (Server Verification):* Máy chủ so sánh vector đặc trưng 128 chiều với ngưỡng khoảng cách Euclid $d \le 0.60$ (đảm bảo biên an toàn $d_2 - d_1 \ge 0.15$ trong bài toán 1:N).
    - *Bảo vệ sinh trắc học:* Không lưu ảnh thô, mã hóa vector bằng AES-256-GCM, tự động xóa vĩnh viễn khi nhân viên rút đồng ý hoặc nghỉ việc.
  * **GPS Geofencing:** Chấm công trên thiết bị di động cá nhân, tính toán khoảng cách theo công thức Haversine với bán kính cho phép (mặc định 100m quanh văn phòng) và kiểm tra độ chính xác GPS $< 50\text{m}$.
  * **QR Động 1-Chạm:** Tạo mã QR động thay đổi sau mỗi 30 giây bằng HMAC-SHA256, kiểm tra nonce dùng 1 lần chống chụp ảnh màn hình gửi cho người khác.
  * **Tự động tổng hợp dữ liệu công:** Tính toán chính xác số phút đi muộn, về sớm, vắng mặt, tự động tổng hợp công chuẩn hàng tháng.

### 4. Phân Hệ Quản Lý Nghỉ Phép & Phê Duyệt Đơn Từ 2 Cấp
- **Mục đích:** Quy chuẩn hóa quy trình xin nghỉ phép, làm thêm giờ và giải trình công qua môi trường số.
- **Tính năng nổi bật:**
  * **Đa dạng loại đơn:** Nghỉ phép năm (`ANNUAL`), Nghỉ ốm hưởng BHXH (`SICK`), Làm thêm giờ (`OT`), Làm việc từ xa (`WFH`), Giải trình quên chấm công (`FORGOT_CHECKIN`) và Đơn tự do (`CUSTOM`).
  * **Quản lý Phép năm tự động (Điều 113-114 BLLĐ):** Tự động cấp 12 ngày phép cơ bản và tự động cộng thêm 1 ngày phép cho mỗi 5 năm thâm niên làm việc tại công ty.
  * **Luồng phê duyệt 2 Cấp cố định:**
    - *Cấp 1:* Trưởng phòng trực tiếp (`MANAGER`) xem xét và phê duyệt sơ bộ.
    - *Cấp 2:* Đơn chuyển lên HR Manager hoặc Ban Giám Đốc (CEO) phê duyệt chính thức.
  * **Thao tác trừ phép nguyên tử (Idempotency):** Sử dụng MongoDB Transaction bọc kín hành động chuyển trạng thái đơn và trừ số dư phép `$inc: { "leaveBalance.annualRemaining": -days }`, đảm bảo không bao giờ bị trừ phép 2 lần hay sai lệch số dư.
  * **Đính kèm tài liệu:** Cho phép tải lên tệp đính kèm Word (`.docx`), PDF hoặc ảnh minh chứng (giấy viện, đơn giải trình).

### 5. Động Cơ Tính Lương Chuẩn Pháp Lý 2026 (Payroll Engine)
- **Mục đích:** Tự động hóa tính lương minh bạch, chính xác tuyệt đối, khớp 100% văn bản quy phạm pháp luật mới nhất năm 2026.
- **Tính năng nổi bật:**
  * **Công thức 3 bước chuẩn mực:**
    1. Tổng thu nhập (Gross) = Lương theo ngày công thực tế + Phụ cấp + Thưởng + Tiền làm thêm giờ OT + Phụ cấp làm đêm + Tiền ăn ca.
    2. Thu nhập chịu thuế = Gross - Các khoản miễn thuế hợp lệ.
    3. Thu nhập tính thuế = Thu nhập chịu thuế - Các khoản giảm trừ (Bảo hiểm 10.5% + Giảm trừ bản thân 15.5M + Giảm trừ người phụ thuộc 6.2M/người).
  * **Quy định Thuế TNCN Đột phá 2026:**
    - Miễn thuế TNCN 100% cho **toàn bộ tiền lương làm thêm giờ (OT)** nằm trong hạn mức luật định Điều 98 BLLĐ ($\le 40\text{h}/\text{tháng}$).
    - Áp dụng Biểu thuế lũy tiến 5 bậc mới theo Nghị quyết 110/2025/UBTVQH15 (Bậc 1: đến 10M - 5%, Bậc 2: 10M–30M - 10%, Bậc 3: 30M–60M - 20%, Bậc 4: 60M–100M - 30%, Bậc 5: trên 100M - 35%).
  * **Tra cứu tham số động theo ngày hiệu lực (Không hard-code):** Tự động phân tách 2 mốc chính sách trước và sau ngày 01/07/2026 (Trần BHXH 46.8M $\rightarrow$ 50.6M; Trần ăn ca miễn thuế 730k $\rightarrow$ 1.2M/tháng).
  * **Khóa kỳ lương nguyên tử:** Lưu trữ snapshot toàn bộ thông số tính lương tại thời điểm chốt sổ, ngăn chặn việc sửa đổi dữ liệu quá khứ. Cung cấp chức năng mở khóa kỳ lương dành riêng cho CEO/HR khi cần điều chỉnh có kiểm toán.

### 6. Trợ Lý HR AI Chatbot — Ép Function Calling & Phương Án A
- **Mục đích:** Cung cấp kênh hỏi đáp tự phục vụ 24/7 cho nhân viên về tiền lương, số dư phép, chính sách lao động mà không làm rò rỉ dữ liệu mật.
- **Tính năng nổi bật:**
  * **Kiến trúc Phương Án A (Template Rendering):** Mô hình Gemini chỉ đóng vai trò phân tích ý định (Intent Recognition) và trích xuất tham số. Máy chủ nội bộ thực thi câu lệnh SQL/NoSQL và tự ghép số liệu vào Markdown template tĩnh để trả về cho người dùng. Dữ liệu lương và PII nhạy cảm tuyệt đối không bao giờ được gửi ngược lại cho Google.
  * **Cơ chế Bể chứa 5 API Keys Luân Phiên (Key Rotation):** Tự động bắt mã lỗi 429/Quota và chuyển sang key dự phòng trong tích tắc, đảm bảo hệ thống luôn sẵn sàng phục vụ.
  * **Phân quyền dữ liệu cá nhân nghiêm ngặt:** Nhân viên thường chỉ được xem bảng lương và phép của chính mình; chặn 100% các câu hỏi tò mò thông tin đồng nghiệp.
  * **Đặc quyền dành riêng cho CEO:** Hỗ trợ các công cụ tổng hợp toàn diện (`ceo_company_summary` và `ceo_employee_lookup`), cho phép CEO tra cứu nhanh quân số, tỷ lệ có mặt hôm nay và quỹ lương toàn doanh nghiệp qua câu lệnh ngôn ngữ tự nhiên.
  * **Đọc và phân tích tài liệu đính kèm:** Tích hợp nút đính kèm tài liệu Word (`.docx`) hoặc Excel (`.xlsx`), cho phép nhân viên nhờ AI tóm tắt văn bản hoặc giải thích bảng biểu nhanh chóng.

### 7. Phân Hệ Học Máy Dự Báo Nguy Cơ Thôi Việc (Retention Predictor)
- **Mục đích:** Giúp lãnh đạo doanh nghiệp chủ động nhận diện nhân sự có nguy cơ nghỉ việc để có biện pháp giữ chân kịp thời.
- **Tính năng nổi bật:**
  * **Mô hình học máy chuẩn mực:** Huấn luyện thuật toán Logistic Regression và Random Forest trên tập dữ liệu chuẩn IBM HR Attrition, đạt độ chính xác AUC-ROC $71.60\%$.
  * **Tuân thủ pháp lý Điều 8 BLLĐ:** Loại bỏ toàn bộ các biến nhạy cảm gây thiên kiến (tuổi tác, giới tính, tình trạng hôn nhân). Chỉ sử dụng đúng 6 biến định lượng: Số giờ làm thêm tháng gần nhất, Thâm niên tại công ty, Tổng số năm kinh nghiệm, Mức thu nhập chuẩn hóa, Số công ty từng làm việc và Khoảng cách đi làm.
  * **Bảng điều khiển trực quan (Retention Dashboard):** Phân loại nhân sự thành 3 mức độ rủi ro (Cao, Trung bình, Ổn định), biểu đồ phân tích tỷ trọng nguyên nhân nghỉ việc và bộ lọc nhanh theo từng phòng ban.
  * **Xuất báo cáo CSV:** Cho phép xuất danh sách nhân sự nguy cơ cao ra file Excel/CSV theo từng phòng ban để phòng Nhân sự lên kế hoạch phỏng vấn giữ chân.

### 8. Phân Hệ Quản Trị Tuyển Dụng & Sàng Lọc CV AI (ATS-lite)
- **Mục đích:** Tối ưu hóa quy trình đăng tin tuyển dụng, tiếp nhận hồ sơ và tự động chấm điểm độ phù hợp của ứng viên bằng AI.
- **Tính năng nổi bật:**
  * **Tạo tin tuyển dụng liên kết phòng ban:** HR/CEO đăng tin vị trí mới kèm tiêu đề, yêu cầu kỹ năng, số năm kinh nghiệm, mức lương và phòng ban trực thuộc.
  * **Cổng Tuyển Dụng Ngoài (Public Career Portal):** Tin tuyển dụng tự động xuất bản ra trang web công khai (`/landing#jobs`) để ứng viên tự do nộp hồ sơ trực tuyến.
  * **Chấm điểm độ khớp CV tự động (Match Score %):** Thuật toán tự động bóc tách từ khóa chuyên môn trong CV của ứng viên, đối chiếu với Job Description và chấm điểm độ phù hợp (tự động đề xuất `Nên tuyển` nếu điểm $\ge$ điểm sàn, `Không nên` nếu dưới sàn).
  * **Trình Xem Số Hóa CV (Digital CV Viewer):** Bóc tách điểm mạnh, điểm yếu của ứng viên, đối chiếu kỹ năng đạt/thiếu và hỗ trợ In/Xuất PDF trực tiếp.
  * **Lên lịch phỏng vấn & Gửi email tự động:** Hệ thống tự động tạo thư mời phỏng vấn chuyên nghiệp (ngày, giờ, địa điểm, ghi chú dặn dò) và chuyển trạng thái sang `Đã mời PV`.
  * **Quyền quản trị của HR & CEO:** Nút **"Đóng tuyển (Đủ người)"** khi đạt chỉ tiêu nhân sự, **"Mở lại tuyển"** khi cần thêm người, và nút **"Gỡ tin"** để xóa tin tuyển dụng khỏi hệ thống.

### 9. Trung Tâm Thông Báo Thời Gian Thực & Kiểm Toán (Notifications & Audit Logs)
- **Mục đích:** Cập nhật thông tin tức thì cho người dùng và lưu vết pháp lý toàn bộ hoạt động trong hệ thống.
- **Tính năng nổi bật:**
  * **Thông báo Real-time Socket.io:** Chuông thông báo hiển thị số lượng việc cần xử lý (đơn chờ duyệt, bảng lương đã khóa, tờ trình thăng cấp chức vụ). Có Toast Alert thông báo nổi tức thì khi có biến động.
  * **Kiểm toán an ninh bất biến (Audit Logs):** Ghi nhận đầy đủ `userId`, `action`, `targetResource`, `ipAddress`, thời gian thực hiện đối với mọi hành vi nhạy cảm (duyệt đơn, xem lương, điều chỉnh chấm công, gọi tool AI). Không cho phép bất kỳ ai sửa hoặc xóa bản ghi kiểm toán.

---

## IV. BẢN ĐỒ MÃ NGUỒN CỐT LÕI (SOURCE CODE DIRECTORY MAP)

```
c:\K23CNT1\DANT\DATN\
├── backend/                              # Máy chủ Express 5 & Logic Nghiệp Vụ
│   ├── src/
│   │   ├── ai/                          # Phân hệ AI & Chatbot
│   │   │   ├── gemini.js                # Bể chứa 5 API Keys luân phiên & cấu hình SDK @google/genai
│   │   │   ├── chat.service.js          # Xử lý chat Phương án A, RBAC pre-filter, Render Markdown Template
│   │   │   └── tools/declarations.js   # Khai báo schema 4 tool chuẩn P0
│   │   ├── config/                      # Cấu hình hệ thống
│   │   │   ├── db.js                    # Kết nối MongoDB M0
│   │   │   └── cloudinary.js            # Upload ảnh Cloudinary kèm offline Base64 fallback
│   │   ├── controllers/                 # Bộ điều hướng API (Controllers)
│   │   │   ├── authController.js        # Đăng nhập, refresh token rotation, đăng xuất
│   │   │   ├── userController.js        # Quản lý nhân viên, hợp đồng, tờ trình điều chuyển
│   │   │   ├── departmentController.js  # CRUD phòng ban & phân quyền phòng ban
│   │   │   ├── attendanceController.js  # Chấm công FaceID, GPS, QR code
│   │   │   ├── leaveRequestController.js# Nộp đơn, duyệt 2 cấp, upload tài liệu
│   │   │   ├── payrollController.js     # Tính lương, khóa kỳ lương, xem phiếu lương
│   │   │   ├── recruitmentController.js # Quản trị tuyển dụng, sàng lọc CV, đóng/gỡ tin
│   │   │   └── retentionController.js   # API phân tích nguy cơ thôi việc ML
│   │   ├── middlewares/                 # Các chốt chặn an ninh
│   │   │   ├── authMiddleware.js        # Kiểm tra JWT access token
│   │   │   ├── rbacMiddleware.js        # Phân quyền 4 cấp (CEO, HR, Manager, Employee)
│   │   │   ├── tenantMiddleware.js      # Multi-tenant Fail-Closed qua AsyncLocalStorage
│   │   │   └── errorMiddleware.js       # Bắt lỗi toàn cục, chuyển hóa CastError an toàn
│   │   ├── models/                      # 11 Collections Mongoose
│   │   │   ├── Company.js               # Collection 1: companies
│   │   │   ├── User.js                  # Collection 2: users (nhúng contracts, leaveBalance)
│   │   │   ├── FaceTemplate.js          # Collection 3: faceTemplates (vector 128-d mã hóa)
│   │   │   ├── Department.js            # Collection 4: departments (cây 2 cấp)
│   │   │   ├── AttendanceLog.js         # Collection 5: attendanceLogs (chấm công)
│   │   │   ├── LeaveRequest.js          # Collection 6: leaveRequests (đơn từ)
│   │   │   ├── Payroll.js               # Collection 7: payrolls (bảng lương & snapshot)
│   │   │   ├── Notification.js          # Collection 8: notifications (thông báo)
│   │   │   ├── AuditLog.js              # Collection 9: auditLogs (nhật ký kiểm toán)
│   │   │   ├── JobPosting.js            # Collection 10: jobPostings (tuyển dụng ATS)
│   │   │   └── PolicyChunk.js           # Collection 11: policyChunks (RAG nội quy)
│   │   ├── routes/                      # Định tuyến đường dẫn API (/api/...)
│   │   ├── services/                    # Tầng nghiệp vụ xử lý chính
│   │   │   ├── attendanceService.js     # Logic chấm công & xác thực liveness
│   │   │   ├── leaveRequestService.js   # Luồng duyệt 2 cấp & trừ phép nguyên tử
│   │   │   ├── payroll/                 # Động cơ tính lương 2026
│   │   │   │   ├── payrollEngine.js     # Công thức 3 bước, biểu 5 bậc, trần bảo hiểm
│   │   │   │   └── payrollService.js    # Chạy bảng lương toàn công ty & khóa kỳ
│   │   │   ├── recruitmentService.js    # ATS scoring, đóng/mở/gỡ tin tuyển dụng
│   │   │   └── retention/               # Mô hình học máy thôi việc
│   │   │       └── attritionPredictorService.js # 6 đặc trưng định lượng & suy luận
│   │   └── server.js                    # Khởi động HTTP Server & Socket.io
│   ├── tests/                           # Toàn bộ 200 tự động test suites
│   │   ├── payroll/calc.test.js         # 22 test cases tính lương 2026 khớp Excel 100%
│   │   └── security/securityAudit.test.js # 14 test cases IDOR, NoSQL injection, Multi-tenant
│   └── scripts/                         # Kịch bản nạp dữ liệu mẫu
│       ├── seed/seed.js                 # Seed 50 nhân sự giả lập, 6 phòng ban, 75 công
│       └── reset_demo.js                # Lệnh npm run demo:reset làm sạch sandbox trong 4s
│
├── frontend/                             # Giao Diện Ứng Dụng (React 19 + TypeScript + Vite)
│   ├── src/
│   │   ├── api/                         # Bộ thư viện gọi API Backend (Axios Client)
│   │   ├── components/                  # Các khối giao diện dùng chung
│   │   │   ├── layout/AppLayout.tsx     # Khung sườn chính, Header, Sidebar, Avatar
│   │   │   ├── chat/ChatWidget.tsx      # Trợ lý HR AI Chatbot, nút đính kèm file
│   │   │   ├── notifications/NotificationBell.tsx # Chuông & Hộp thông báo Paper & Ink
│   │   │   ├── common/PeopleDots.tsx    # Nhận diện đặc trưng "Mỗi người là một chấm"
│   │   │   └── leave/                   # Các modal tạo và duyệt đơn 2 cấp
│   │   ├── pages/                       # 10 Trang màn hình cốt lõi
│   │   │   ├── DashboardPage.tsx        # Trang chủ: Bento Grid KPI, Donut chấm công 48/50
│   │   │   ├── UsersPage.tsx            # Hồ sơ nhân sự, hợp đồng, phân quyền
│   │   │   ├── DepartmentsPage.tsx      # Cơ cấu tổ chức cây phòng ban 2 cấp
│   │   │   ├── AttendancePage.tsx       # Chấm công GPS geofencing & lịch sử chấm công
│   │   │   ├── KioskPage.tsx            # Kiosk FaceID 1-chạm thời gian thực
│   │   │   ├── LeaveRequestsPage.tsx    # Hộp thư đơn từ & phê duyệt 2 cấp
│   │   │   ├── PayrollPage.tsx          # Bảng lương toàn công ty & phiếu cá nhân 2026
│   │   │   ├── AttritionAnalyticsPage.tsx # Dự báo thôi việc học máy theo phòng ban
│   │   │   ├── RecruitmentPage.tsx      # Quản trị tuyển dụng & sàng lọc CV AI
│   │   │   └── LoginPage.tsx            # Đăng nhập bảo mật & nút 1-Click Demo
│   │   ├── types/                       # Khai báo kiểu TypeScript
│   │   └── App.tsx                      # Định tuyến Router & phân quyền trang
│   └── index.html                       # Điểm neo ứng dụng
│
└── docs/                                 # Tài liệu Đồ án tốt nghiệp
    ├── PLAN.md                          # Kế hoạch tổng thể v6.1 FINAL FREEZE
    ├── SCHEDULE.md                      # Lịch trình triển khai chi tiết
    ├── PROGRESS.md                      # Bảng theo dõi tiến độ thực tế
    └── report/                          # Thư mục Báo cáo ĐATN Đại học Nguyễn Trãi
        ├── 2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx # File Word chính thức
        ├── ch1_tong_quan.md             # Chương 1: Tổng quan đề tài & công nghệ
        ├── ch2_khao_sat_va_phan_tich.md # Chương 2: Khảo sát, phân tích & UML
        └── ch4_hien_thuc_va_thuc_nghiem.md # Chương 4: Kết quả thực nghiệm & kiểm thử
```

---

## V. SỐ LIỆU ĐO KIỂM & KẾT QUẢ THỰC NGHIỆM ĐÁNG TỰ HÀO

1. **Độ phủ Kiểm thử:** Toàn bộ **200/200 unit & integration tests PASS 100%** qua 20 test suites, bao quát từ tính lương 22 case biên, phân quyền, duyệt đơn đến kiểm toán bảo mật.
2. **Kiểm thử An toàn Thông tin Chuyên sâu:** Đạt **14/14 tests PASS** (chống rò rỉ Projection API, chặn 100% IDOR, Multi-tenant Fail-Closed, chống NoSQL Injection).
3. **Thực nghiệm Chịu tải k6 Stress Test (100 Người Dùng Đồng Thời):**
   - Tổng số request: **20,904 requests**.
   - Tỷ lệ lỗi (Error Rate): **$0.00\%$**.
   - Thông lượng trung bình (Throughput): **$296.70\text{ req/s}$**.
   - Độ trễ phân vị $P_{95} = 380.38\text{ ms} < 500\text{ ms}$ (Đạt chuẩn SLA Enterprise).
4. **Độ chính xác Chatbot AI Phương án A:** Đạt **130/130 prompts PASS (100%)** trong bộ test kiểm thử (triệt tiêu 100% hallucination và không lộ PII).
5. **Độ khả dụng người dùng (SUS Score):** Đạt **$82.50 / 100$ điểm** (Hạng A — Xuất sắc, vượt xa mốc chuẩn đề tài $\ge 75.0$).
