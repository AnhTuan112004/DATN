# Hướng dẫn PeopleInsight AI: chức năng, luồng xử lý và nơi lưu dữ liệu

Ngày rà soát: 20/12/2026. Tài liệu này mô tả mã nguồn đang có trong repository, không phải cam kết rằng mọi cấu hình triển khai hoặc quy tắc pháp lý đã được kiểm chứng. Khi mở số dòng, hãy dùng đúng commit hiện tại vì lần sửa code sau có thể làm thay đổi số dòng.

## Cách trình bày hệ thống trong buổi bảo vệ

Hãy bắt đầu từ một tin tuyển dụng. HR đăng tin, ứng viên nộp hồ sơ và HR xem tỷ lệ khớp kỹ năng. Hồ sơ ứng viên thuộc tin tuyển dụng. Để đăng nhập nội bộ cần có tài khoản nhân viên riêng. Sau khi đăng nhập, nhân viên có thể chấm công, gửi đơn và xem phiếu lương theo quyền. Mỗi bước dưới đây chỉ ra nơi có thể kiểm tra lại dữ liệu.

### Từ trang công khai đến lịch phỏng vấn

1. Mở /careers. LandingPage hiển thị nội dung doanh nghiệp và danh sách việc làm. Tin đang mở đến từ JobPosting. Phần giới thiệu, ảnh và tin tức lấy từ cấu hình careerContent của Company. /newsroom/:slug mở bài, /careers/:slug mở vị trí và /careers/teams/:teamId mở nhóm. Khi sửa nội dung mà trang chưa đổi, kiểm tra công ty đang chọn, trạng thái xuất bản, phản hồi API và URL ảnh.
2. Khi ứng viên dùng điền nhanh, máy chủ trích chữ từ tệp. PDF chỉ có ảnh quét có thể thiếu từ khóa. Ứng viên cần xác nhận lại thông tin. Lúc nộp, hệ thống lưu đường dẫn CV và thông tin hồ sơ trong phần candidates của tin tương ứng.
3. Tại recruitmentService.js dòng 434–478, máy chủ loại kỹ năng trùng trong yêu cầu, so khớp cụm từ và làm tròn tỷ lệ phần trăm. Nếu tìm được 3 trong 4 kỹ năng, điểm là 75%. Với ngưỡng mặc định 70, hồ sơ đạt ngưỡng tham khảo. Khi thiếu danh sách kỹ năng, điểm có thể là null. HR cần xem CV vì từ khóa xuất hiện trong văn bản chưa chứng minh kinh nghiệm.
4. HR mở hồ sơ, cập nhật trạng thái và đặt lịch. Xem nhánh gửi thư mời ở dòng 935. Muốn kiểm tra một lời mời, đối chiếu thời gian trong hồ sơ, kết quả dịch vụ gửi thư và hộp thư nhận. Cổng ứng viên dùng liên kết hoặc mã riêng, phần tạo quyền truy cập nằm quanh dòng 585–604.

### Cách lần theo một nội dung trên giao diện

- Tại LandingPage.tsx dòng 276, giao diện gọi careerContentApi.getPublic(). Dòng 304 lọc ảnh theo nhóm đang chọn. Dòng 628 dùng logo doanh nghiệp nếu có URL. Dòng 669–672 có sẵn lời giới thiệu dự phòng. Vì thế trang vẫn có thể hiện chữ khi API nội dung chưa trả về dữ liệu.
- LearningPage.tsx dòng 16 và 67 lưu mục tiêu học trên trình duyệt. Dòng 31–34 tìm bài chưa hoàn thành để gợi ý bước tiếp. Khi chuyển máy, cần phân biệt mục tiêu chọn riêng trên máy với tiến độ đã lưu trong hồ sơ.
- recruitmentService.js dòng 445 kết hợp tóm tắt, kinh nghiệm tự khai, danh sách kỹ năng và tối đa 100.000 ký tự trích từ CV để kiểm tra từ khóa. Dòng 447–448 tách nhóm đã khớp và nhóm còn thiếu. Lặp lại một từ khóa nhiều lần không làm tăng số kỹ năng yêu cầu đã khớp.
- KioskPage.tsx dòng 746 gửi vectơ nhận diện. Dòng 761 xin mã phiên kiểm tra thụ động. Hàm gửi kết quả ở dòng 450 gọi POST /api/kiosk/check-in. Máy chủ nhận tại kioskRoutes.js sau dòng 105. attendanceTransition.js dòng 14–24 chỉ cập nhật bản ghi còn mở. Khi ca đã kết thúc, yêu cầu lặp lại có thể trả HTTP 409.
- authService.js dòng 405–424 tạo mã sáu chữ số, lưu giá trị băm và gửi thư. Dòng 449–462 kiểm tra thời hạn 15 phút, sau đó phân biệt mã số với chuỗi trong liên kết. Nếu người dùng không nhận được thư, cần kiểm tra kết quả gửi của nhà cung cấp trước khi kết luận mã sai.

### Ba câu hỏi thường gặp về AI

- **Mô hình nào trả lời?** backend/src/config/env.js và backend/src/ai/gemini.js dòng 110–112 dùng GEMINI_MODEL và GEMINI_MODEL_FALLBACK. Giá trị mặc định lần lượt là gemini-3.5-flash và gemini-3.1-flash-lite. Khi triển khai có thể thay đổi. Chỉ xác nhận mô hình thực tế sau khi kiểm tra cấu hình và lần gọi thành công.
- **Nếu hỏi tôi còn mấy ngày phép thì sao?** Máy chủ lấy danh tính từ phiên đăng nhập. Khi Gemini chọn công cụ tra cứu, máy chủ kiểm tra quyền và đọc dữ liệu phép của tài khoản. Kết quả phụ thuộc số dư trong User và các đơn đã được xử lý. Với câu hỏi về nội quy, kiểm tra nội dung PolicyChunk và cách tìm từ khóa. Với câu hỏi về tài liệu vừa tải lên, kiểm tra phần văn bản trích được và sự đồng ý gửi ra ngoài.
- **Đổi máy có thấy chat cũ không?** ChatWidget.tsx dòng 294–347 đọc danh sách phiên từ localStorage và mã phiên hiện tại từ sessionStorage. Trình duyệt khác có thể không thấy lịch sử này. Xóa dữ liệu trình duyệt có thể làm mất bản lưu tại máy. Thao tác đó không xóa hồ sơ nhân sự trong MongoDB.

### Kết quả chạy lại Vite và Express ngày 20/12/2026

Vite chuyển tiếp /api tới Express trên cổng thử nghiệm cục bộ. Máy chủ trả 200 cho /api/health và tải được App.tsx. Khi thiếu thông tin xác thực, GET /api/users, /api/payrolls, /api/attendance và POST /api/kiosk/identify, /api/ai/chat đều trả 401. Gửi biểu mẫu đăng nhập trống trả 400. Đây là kiểm tra kết nối HTTP và các nhánh từ chối. Phiên này chưa đăng nhập bằng dữ liệu thật.

**Điểm cần xử lý trước khi demo Kiosk.** App.tsx giới hạn trang cho CEO và HR_MANAGER. Nhân viên chỉ đứng trước camera. Nếu nhân viên tự đề nghị đăng ký, máy chủ kiểm tra trùng cả mẫu hiện hành và mẫu chờ, lưu pendingEncryptedPayload và tìm người duyệt ở faceEnrollmentService.js dòng 106–182. Đăng ký trực tiếp của HR hoặc CEO có luồng riêng. Chỉ mẫu hoạt động mới dùng để chấm công.

Ví dụ nhân viên vào lúc 08 giờ và được nhận diện lại lúc 08 giờ 10. Kiosk hiển thị hướng dẫn nhận diện lại khi tan ca nhưng kioskAttendanceService.js dòng 188–196 chọn giờ ra dựa trên bản ghi đã mở. Khi lần quét mới vượt qua các kiểm tra, ca có thể kết thúc sớm. Chưa có điều kiện buộc phải tới giờ tan ca trong nhánh này. Để trình diễn, người quản trị có thể đặt chế độ Vào ca trước và chuyển sang Tan ca ở cuối buổi.

## Cách đọc sơ đồ chức năng

Thông thường yêu cầu đi theo đường: trang React trong `frontend/src/pages` → hàm HTTP trong `frontend/src/api` → route Express trong `backend/src/routes` → controller → service nghiệp vụ → model Mongoose → MongoDB hoặc dịch vụ lưu tệp. Frontend chủ yếu hiển thị và gửi dữ liệu; kiểm tra quyền quan trọng nằm ở backend. API được gắn tại `backend/src/app.js:109-122`.

## Bức tranh dữ liệu: lưu ở đâu?

CSDL nghiệp vụ là MongoDB thông qua Mongoose (`backend/src/config/db.js:9-21`). Các model tương ứng các collection thực tế:

| Collection / model | Nội dung chính | Tệp schema |
|---|---|---|
| `companies` | Tên công ty, địa điểm GPS, ca, thiết bị kiosk, chính sách thuế/bảo hiểm/OT, nội dung trang Careers và Employee Hub | `backend/src/models/Company.js:260-296` |
| `users` | Hồ sơ nhân viên, mật khẩu băm, token phiên, phòng ban, hợp đồng, quỹ phép, cấu hình lương, ảnh đại diện dạng URL | `backend/src/models/User.js:102-159` |
| `departments` | Cây phòng ban và quản lý | `backend/src/models/Department.js:1-26` |
| `attendanceLogs` | Ngày, giờ vào/ra, phương thức FACE/GPS/QR, tọa độ/sai số GPS, phút làm, OT, trạng thái đi muộn/về sớm và điều chỉnh | `backend/src/models/AttendanceLog.js:10-64` |
| `faceTemplates` | Vector nhận diện khuôn mặt, metadata model, phiên bản và thông tin đồng ý | `backend/src/models/FaceTemplate.js:1-122` |
| `leaveRequests` | Đơn nghỉ, OT, WFH, quên chấm công, minh chứng, lý do và lịch sử duyệt | `backend/src/models/LeaveRequest.js:20-74` |
| `payrolls` | Snapshot bảng lương từng người/kỳ, dữ liệu công, gross, khấu trừ, thuế, net và trạng thái khóa | `backend/src/models/Payroll.js:1-91` |
| `notifications` | Thông báo, trạng thái đọc, nhắc lại | `backend/src/models/Notification.js:11-36` |
| `auditLogs` | Hành động nhạy cảm, người thao tác, đối tượng, IP/thời điểm và chi tiết audit | `backend/src/models/AuditLog.js:12-32` |
| `jobPostings` | Tin tuyển dụng và ứng viên nhúng trong từng tin; CV được lưu bằng URL/đường dẫn | `backend/src/models/JobPosting.js:36-113` |
| `policyChunks` | Đoạn chính sách/nội quy, nội dung, nguồn và embedding nếu có | `backend/src/models/PolicyChunk.js:10-22` |

**Ảnh/video chấm công:** luồng kiosk gửi hai vector 128 chiều cho server, không gửi ảnh selfie để ghi vào `AttendanceLog` (`backend/src/services/kioskAttendanceService.js:22-48`). Vector đăng ký được mã hóa AES-256-GCM và lưu trong `faceTemplates.encryptedPayload` (`backend/src/models/FaceTemplate.js:14-30, 80-104`; đăng ký ở `backend/src/services/faceEnrollmentService.js:103`). Thu hồi đồng ý xóa bản ghi mẫu ở `faceEnrollmentService.js:383`. Dữ liệu này là dữ liệu sinh trắc học nhạy cảm; cần quản lý khóa mã hóa và quyền truy cập ở môi trường triển khai.

**GPS:** tọa độ thiết bị, độ chính xác và khoảng cách đến địa điểm được lưu trong attendance log khi chấm công GPS (`backend/src/services/gpsAttendanceService.js:51-80` và `backend/src/models/AttendanceLog.js:26-34`). QR lưu bản ghi công như các phương thức khác; nonce/mã QR ngắn hạn nằm trong Map bộ nhớ tiến trình ở `backend/src/services/qrAttendanceService.js` (phần khai báo đầu file và `:66-105`), không phải kho nonce bền vững qua restart.

**CV tuyển dụng:** upload hồ sơ ứng tuyển qua `backend/src/middleware/cvUpload.js:1-49` ghi tệp vào `process.cwd()/uploads/cvs`; hồ sơ ứng viên và `cvUrl` nằm nhúng trong `jobPostings.candidates` (`backend/src/services/recruitmentService.js:373-470`, schema `JobPosting.js:36-85`). Mặc dù route CV được chặn static (`app.js:67`), dịch vụ có endpoint tải CV kiểm tra quyền và đường dẫn (`recruitmentService.js:765-793`). Đây là ổ đĩa backend cục bộ, không tự đồng bộ giữa nhiều instance; cần backup/kho lưu bền vững nếu triển khai production nhiều máy. Smart Fill dùng buffer trong RAM, không lưu tệp đầu vào (`backend/src/middleware/cvSmartFillUpload.js:1-43`, `recruitmentService.js:61-108`).

**Ảnh đại diện và ảnh trang tuyển dụng:** ảnh đại diện được gửi vào RAM rồi tải lên Cloudinary; nếu cấu hình thiếu/lỗi, code trả Data URI và lưu chuỗi ảnh dạng data URI trong User thay vì Cloudinary URL (`backend/src/middleware/upload.js:1-53`, `backend/src/config/cloudinary.js:50-108`, `backend/src/services/userService.js:899-927`). Ảnh Careers/CMS tải Cloudinary; nếu thiếu cấu hình Cloudinary hoặc upload lỗi, fallback lưu `uploads/career-assets` (`cloudinary.js:111-164`), metadata/URL lưu ở Company CMS. Không có cơ sở để nói rằng mọi ảnh đã được lưu Cloudinary.

**Tài liệu đơn từ:** middleware tải tài liệu dùng disk storage ở `uploads/documents` (`backend/src/middleware/documentUpload.js:1-55`); controller/service lưu URL/metadata vào đơn (`LeaveRequest.attachmentUrl` ở `models/LeaveRequest.js:55-56`; xem `leaveRequestController.js` upload handler). Không nhầm file chứng minh phép với tài liệu phân tích AI.

**Tài liệu phân tích bằng AI:** `backend/src/ai/document.service.js:15, 61` trích xuất từ buffer và gửi nội dung giới hạn lên Gemini; kết quả trả về client và audit log chủ yếu lưu loại thao tác/độ dài/model, không phải kho lưu tài liệu gốc. Không gửi bí mật/PII thật lên dịch vụ AI nếu chưa được doanh nghiệp cho phép.

**Biểu đồ:** biểu đồ trong Dashboard/Attendance/Payroll/Attrition được dựng từ dữ liệu API trong trình duyệt; dữ liệu nguồn nằm ở các collection nêu trên. Mã biểu đồ UI nằm trong trang tương ứng, không phải ảnh chart được tự động lưu riêng. Ảnh marketing/CMS là nhóm tài sản khác.

## Đăng nhập, quên mật khẩu, bảo mật và quyền

1. Đăng nhập: `authRoutes.js` → `authController.js:30` → `authService.js:48`. Backend tìm user, so sánh mật khẩu bằng bcrypt, cấp access JWT khoảng 15 phút và refresh token 7 ngày, ghi refresh token vào mảng trong `users` và ghi audit (`authService.js:48`, `User.js` schema). Token có giới hạn phiên và luồng refresh xoay token/grace window trong `authService.js:165`.
2. Đổi mật khẩu khi đã đăng nhập: `authController.js:180`, service `authService.js:341-395`; kiểm tra mật khẩu cũ, băm mật khẩu mới, thu hồi refresh sessions và audit.
3. Quên mật khẩu: `authController.js:218`, service `authService.js:397-435`; phản hồi chung để không tiết lộ email tồn tại, tạo link token/OTP 15 phút, chỉ lưu hash trong `users.passwordReset`, gửi email qua `EmailService`.
4. Đặt lại: `authController.js:246`, service `authService.js:437`; kiểm tra hạn và OTP/hash, cập nhật password hash, xóa reset data, refresh tokens và passkeys, ghi audit.
5. JWT middleware: `backend/src/middleware/auth.js:20`; RBAC: `backend/src/middleware/rbac.js:9`; định nghĩa route/quyền: `backend/src/routes/userRoutes.js:52-172` và route từng phân hệ. Không dựa vào việc ẩn nút trên giao diện làm kiểm soát quyền.
6. Cô lập công ty: `backend/src/plugins/tenantPlugin.js:14` dùng AsyncLocalStorage và tự chèn `companyId` cho một số operation Mongoose liệt kê rõ trong `TENANT_QUERY_OPS`/`TENANT_UPDATE_OPS`; có `skipTenant` cho luồng nội bộ. Plugin **không móc vào mọi loại thao tác Mongoose**, nên không nên mô tả là bảo vệ tuyệt đối mọi truy vấn/ghi. Có thể xem cách gọi context và ngoại lệ ngay trong tệp.
7. Audit: `backend/src/middleware/audit.js:11`, model `AuditLog.js`. Rate limit và middleware nền nằm ở `backend/src/middleware/rateLimiter.js`, `backend/src/app.js:98-122`.

## Hồ sơ, tổ chức và thao tác CRUD

- Giao diện: `frontend/src/pages/UsersPage.tsx`; API: `frontend/src/api/users.ts`; route: `backend/src/routes/userRoutes.js:52-172`; controller: `backend/src/controllers/userController.js`; service: `backend/src/services/userService.js`.
- Tạo nhân viên: `userController.js:143` → `userService.js:214`; sửa: controller `:167` → service `:308`; xóa/vô hiệu hóa: controller `:342` → service `:837`; schema đầu vào ở `backend/src/validations/userValidation.js:8`.
- Vai trò chính/đề xuất vai trò, chuyển phòng ban: `userRoutes.js:119-131`, `userService.js:403-738`; quyền chuyên biệt: `roleAssignmentService.js:7` và route `userRoutes.js:64-66`.
- Lương cấu hình và hợp đồng được nhúng vào User, không phải collection riêng: `models/User.js` (schema `SalaryConfigSchema`, `ContractSchema` trước dòng 102); thao tác lương `userService.js:739-778`; thêm hợp đồng `:779-836`; nhắc hạn hợp đồng ở `contractReminderService.js:14`, lịch chạy ở `jobs/cronScheduler.js`.
- Phòng ban: UI `DepartmentsPage.tsx`, API `departments.ts`, route/controller/service `departmentRoutes.js`, `departmentController.js`, `departmentService.js:13`; dữ liệu ở `departments`.
- Thông tin công ty, địa điểm văn phòng, ca, chính sách lương, Careers/Employee Hub nằm trong `Company.settings`, xem `models/Company.js:260-296`; route ở `companyRoutes.js`.

## Chấm công: kiosk khuôn mặt, GPS, QR và sửa giải trình

**Kiosk FACE (mã hiện tại):** UI `frontend/src/pages/KioskPage.tsx`; trích xuất mặt bằng `@vladmandic/face-api` (SSD MobileNet + descriptor 128 chiều), còn kiểm tra PAD chạy ở trình duyệt qua `frontend/src/services/facePad.ts` bằng hai ONNX MiniFASNet (`2.7_80x80_MiniFASNetV2.onnx` và `4_0_0_80x80_MiniFASNetV1SE.onnx`). Luồng dự kiến: phát hiện một mặt → gọi `POST /api/kiosk/identify` để tìm mẫu đã đăng ký → nếu không có mẫu thì báo chưa đăng ký → nếu đã khớp mới chạy PAD → khi PAD đạt mới gửi hai descriptor/nonce tới `POST /api/kiosk/check-in` → backend kiểm tra nonce một lần, tính liên tục descriptor, đối sánh lại 1:N, rồi ghi vào `AttendanceLog`. Đây là PAD thụ động theo điểm hai mô hình, **không phải MediaPipe, không có kiểm thử được chứng minh chặn tuyệt đối ảnh/video, và chưa được hiệu chuẩn trên bộ dữ liệu webcam/điều kiện thật của doanh nghiệp**. Các lỗi mô hình tải, điểm thấp hoặc hai model bất đồng phải được coi là chưa chắc chắn và không chấm công; không được thông báo chắc chắn “đã phát hiện giả mạo” khi chỉ thiếu bằng chứng người thật. Kiosk gửi descriptor, không lưu khung hình camera vào AttendanceLog. Đăng ký khuôn mặt là một luồng riêng do HR/CEO khởi tạo; yêu cầu nhân viên được lưu mã hóa ở trạng thái chờ, HR/CEO phê duyệt mới thay mẫu đang hoạt động (`faceEnrollmentService.js`).

**Chế độ tự động vào/ra:** `mode: AUTO` trong `kioskAttendanceService.js` chọn CHECK_IN nếu chưa có log ngày đó, còn log nhưng chưa có giờ ra thì chọn CHECK_OUT. Nếu đã có giờ ra, server trả `ATTENDANCE_CONFLICT`; đây không phải cơ chế “ghi nhận đang có mặt liên tục”. Vì vậy nhân viên nên được nhận diện lại đúng lúc tan ca; rời khỏi khung hình không tự kết thúc ca. Nếu cần điểm danh hiện diện lặp lại trong ngày thì đó phải là một yêu cầu nghiệp vụ khác, chưa phải thiết kế hiện tại.

**GPS:** trang Attendance, API `frontend/src/api/attendance.ts`, route `attendanceRoutes.js`; `gpsAttendanceService.js:12` xác thực tọa độ, kiểm sai số (<50m), tính Haversine và so geofence địa điểm đã cấu hình trong Company; sau đó tạo/cập nhật attendance log. Tọa độ được lưu cùng bản ghi nếu hợp lệ.

**QR:** cấp QR động ký HMAC/nonce ở `backend/src/services/qrAttendanceService.js:44`; verify và xử lý quét bắt đầu `:139`; route Kiosk `backend/src/routes/kioskRoutes.js:148`. QR có thời hạn ngắn và chống dùng lại trong bộ nhớ của tiến trình.

**Giờ vào/ra:** `attendanceClock.js` quy đổi ngày/giờ theo `Asia/Ho_Chi_Minh`; `attendanceTransition.js` chặn kết thúc ca không hợp lệ và cập nhật có điều kiện. Schema/index một nhân viên mỗi ngày ở `models/AttendanceLog.js:58-59`.

**Sửa công/giải trình:** gửi đơn `leaveRequestService.js:55`; loại đơn và nội dung trong `models/LeaveRequest.js:20-74`; duyệt cấp 1 `leaveRequestService.js:234`, cấp 2 `:364`, hủy `:617`. Đơn quên chấm công và đính kèm lưu thông tin trong LeaveRequest; điều chỉnh log được ghi trong AttendanceLog (lý do/người sửa). Màn hình `AttendancePage.tsx`, `LeaveRequestsPage.tsx`.

## Đơn nghỉ, OT, WFH và phê duyệt

Màn hình `frontend/src/pages/LeaveRequestsPage.tsx`, API `frontend/src/api/leave.ts`, route `backend/src/routes/leaveRequestRoutes.js:39-65`, controller `leaveRequestController.js:16`, nghiệp vụ `leaveRequestService.js`. Tạo đơn ở service `:55`; Manager cấp 1 `:234`; HR/CEO cấp cuối `:364`; hủy `:617`; danh sách/chi tiết `:716, :844`. Hai bước và nhận xét/approver lưu ngay trong `leaveRequests.managerApproval`/`hrApproval`; số dư phép nằm trong User `leaveBalance`. Không phải mọi loại đơn làm thay đổi attendance/payroll ngay khi gửi; chỉ khi các điều kiện duyệt/nghiệp vụ trong service đạt mới tác động.

## Tính lương, thuế, bảng lương và khóa kỳ

- UI `frontend/src/pages/PayrollPage.tsx`; API `frontend/src/api/payroll.ts`; routes `backend/src/routes/payrollRoutes.js:17`; controller `payrollController.js:10`; tổng hợp công `payrollAggregationService.js:13`; điều phối tính và lưu `payrollService.js:32`; công thức `payroll/calc.js:15`; cấu hình chính sách theo kỳ/ngày chi trả `policyResolver.js:8`.
- Luồng: chọn kỳ → lấy log công/đơn đã duyệt → tính ngày công/OT/nghỉ → lấy lương cấu hình từ User và policy từ Company → tính gross, khoản miễn/thu nhập chịu thuế, bảo hiểm, giảm trừ, thuế TNCN, net → upsert snapshot trong Payroll. Từng phiếu/kỳ được lưu trong `payrolls` và có unique index công ty-người-kỳ (`models/Payroll.js:91`).
- Các công thức hiện đang viết trong `calc.js`: `calculatePIT` dòng 16; `calculatePayroll` dòng 47; tổng thu nhập, phân loại OT, bảo hiểm, giảm trừ, thuế và net trong thân hàm. Các con số chính sách lấy một phần từ `Company.settings.taxPolicies`, `insuranceRates`, `minWageByRegion`; hệ số/công thức khác còn hard-code trong hàm. Kết quả phụ thuộc cấu hình và cách diễn giải hiện tại trong code.
- **Cảnh báo khi giải thích:** đây là mô tả mã, không phải xác nhận tuân thủ luật hiện hành. Các quy tắc thuế/bảo hiểm và cách phân loại OT phải được HR/kế toán đối chiếu văn bản pháp luật áp dụng trước khi dùng tính lương thật. `payrollAggregationService.js` hiện mặc định đủ ngày công chuẩn nếu nhân viên không có attendance log; đã thêm comment cảnh báo ở đoạn đó. Vì vậy phải đối soát dữ liệu đầu vào.
- Khóa kỳ: `payrollService.js:240`, mở khóa `:339`; model có middleware chặn cập nhật nếu đã khóa (`models/Payroll.js` phần `pre` trước dòng 91). Xem phiếu cá nhân `payrollService.js:404`; bảng công ty `:472`; quyền route `payrollRoutes.js`.

## Tuyển dụng, CV, phỏng vấn và Candidate Portal

- Trang công khai: `CareerJobDetailPage.tsx`, `LandingPage.tsx`; quản trị: `RecruitmentPage.tsx`, `RecruitmentCmsPage.tsx`; ứng viên: `CandidatePortalPage.tsx`. API `frontend/src/api/recruitment.ts`, `careerContent.ts`, `candidatePortal.ts`.
- Route công khai và có quyền HR trong `backend/src/routes/recruitmentRoutes.js:48-174`. Tạo vị trí `RecruitmentService.createJobPosting` dòng 795; nộp CV `applyJobPublic` dòng 373; cập nhật trạng thái/đặt lịch `updateCandidateStatus` dòng 886; xóa ứng viên `:965`; tải CV có kiểm tra đường dẫn `getCandidateCvResource` dòng 765.
- Ứng viên được lưu nhúng trong `JobPosting.candidates`; lịch sử trạng thái, lịch phỏng vấn, phản hồi, portfolio và tóm tắt cũng ở đó (`models/JobPosting.js:36-85`). Candidate Portal cấp OTP/token, lưu hash/thời hạn trong ứng viên; token thô không nên bị log.
- “AI screening” trong luồng apply thực tế ở `recruitmentService.js` là **đếm cụm từ kỹ năng có trong CV/hồ sơ**, tính tỉ lệ khớp và tạo gợi ý. Nó không đánh giá thật năng lực, không kiểm chứng số năm kinh nghiệm và không tự quyết định tuyển. `smartFillCandidateCv` ở `:61` trích tên/email/điện thoại và từ khóa theo quy tắc; review thủ công vẫn cần thiết. `cvParserService.js:16` trích xuất PDF/DOCX.
- Email mời phỏng vấn/gửi thông báo do `emailService.js` và `notificationService.js`; lịch sử trạng thái vẫn ở MongoDB.

## AI HR, đọc tài liệu, chính sách và thông báo

- Chat UI/API: `frontend/src/api/ai.ts`, trang/khung AI trong giao diện; backend `routes/aiRoutes.js` → `aiController.js` → `ai/chat.service.js:506`. Gemini được gọi qua `ai/gemini.js`; tool definitions ở `ai/tools/declarations.js`; render kết quả ở `ai/templates/index.js`. Tool service truy vấn dữ liệu backend theo user hiện tại; đây vẫn là tích hợp Gemini bên ngoài, không gọi là “không có dữ liệu nào rời hệ thống” trừ khi đã kiểm chứng cấu hình/nhà cung cấp.
- Phân tích file: controller `aiController.js:62`, trích xuất `ai/document.service.js:15-60`, phân tích bắt đầu `:61`; tệp xử lý trong RAM, nội dung có thể được gửi Gemini, log audit lưu metadata. AI có thể tóm tắt sai; không coi là tư vấn pháp lý/ra quyết định thay HR.
- Nội quy: `RagKnowledgePage.tsx`, `frontend/src/api/policies.ts`; route `policyRoutes.js:20-37`; controller `policyController.js:9`; service `policyService.js:14`; nội dung và embedding nếu có nằm trong `policyChunks`. Code service hiện cho thấy tìm kiếm chính là regex/cụm từ và từ khóa; không khẳng định Vector Search/RAG ngữ nghĩa đang hoạt động chỉ vì schema có trường `embedding`.
- Thông báo app: `Notification` collection, `notificationService.js:27`, UI/API `notification.ts` và `SocketContext.tsx`. Socket realtime khởi tạo trong `backend/src/socket.js:16`; thông báo vẫn được lưu Mongo.

## Dự báo nghỉ việc và biểu đồ

Trang `frontend/src/pages/AttritionAnalyticsPage.tsx`, API `frontend/src/api/analytics.ts:120`; service `backend/src/services/attritionPredictorService.js:15`. Hệ số Logistic Regression được nhúng trong source; dữ liệu nhân sự/công lấy từ User/AttendanceLog, phân tích được cache trong RAM 10 giây (`:186`), không tạo bảng dự báo riêng trong DB. Một số đầu vào hiện dùng giá trị suy ra hoặc mặc định: OT từ log, lương quy đổi, năm làm việc, số công ty cũ mặc định 1, khoảng cách mặc định 5 km (`:260`). Code tự ghi disclaimer rằng mô hình dùng trọng số IBM chưa hiệu chỉnh cho công ty và không dùng làm quyết định nhân sự. Đây là gợi ý thử nghiệm, không phải dự báo đã được kiểm chứng cho từng nhân viên.

## Những điểm tài liệu/kế hoạch cũ cần tránh nói quá

- `docs/PLAN.md` và một số tài liệu thí nghiệm cũ mô tả kiến trúc mục tiêu/phiên bản trước; chúng không hoàn toàn trùng code hiện tại. Kiosk hiện lấy vector 128 chiều bằng `face-api` và dùng PAD thụ động MiniFASNet trong `frontend/src/services/facePad.ts`; không chạy challenge chớp mắt và không dùng MediaPipe Landmarker. Trước khi trích số liệu thử nghiệm cũ vào báo cáo, đối chiếu phiên bản mô hình và dữ liệu gốc với pipeline này.
- Mã tenant plugin bảo vệ các operation được khai báo, không phải mọi đường truy cập MongoDB.
- CORS trong `backend/src/app.js` hiện có nhánh fallback cho phép origin bất kỳ; không nên mô tả allowlist là đang chặn toàn bộ origin lạ.
- Candidate matching đang dựa cụm từ kỹ năng; Attrition dùng dữ liệu mặc định; payroll thiếu log thì mặc định ngày công chuẩn. Các điểm này cần được trình bày đúng nếu thuyết trình.
- Tài liệu cũ `docs/CODEBASE_MAP.md` có tuyên bố tổng quát không còn khớp từng file; dùng file hướng dẫn này và mã nguồn hiện tại làm bản đồ đối chiếu.

## Cách tự tìm đúng vị trí trong VS Code

1. Nhấn `Ctrl+P`, nhập tên tệp, ví dụ `payrollService.js`.
2. Nhấn `Ctrl+G`, nhập số dòng trong bảng trên.
3. Đọc cả route/controller/service/model liên quan, không chỉ một dòng; nghiệp vụ thường trải qua nhiều lớp.
4. Dùng `Ctrl+Shift+F` tìm tên API, service hoặc collection. Không mở/đưa `.env` hoặc khóa API vào ảnh chụp/tài liệu.

## Thay đổi chú thích trong lượt rà soát này

Đã bổ sung/làm rõ comment tiếng Việt ở `backend/src/plugins/tenantPlugin.js`, `backend/src/app.js`, `backend/src/services/payroll/calc.js`, `backend/src/services/recruitmentService.js`, `backend/src/services/attritionPredictorService.js`, `backend/src/middleware/cvUpload.js`, `backend/src/services/kioskAttendanceService.js`, `backend/src/services/payroll/payrollAggregationService.js`. Các comment tập trung vào giới hạn thật của bảo mật, lưu trữ, dữ liệu ước lượng và chính sách tính lương. Không thêm comment cho từng dòng cú pháp vì như vậy sẽ làm code rối; tài liệu này giải thích luồng đầy đủ hơn.



## Kết quả kiểm tra tích hợp và cách hiểu đúng các luồng đang chạy (20/12/2026)

### Luồng camera kiosk hiện tại

1. Trình duyệt mở camera và `@vladmandic/face-api` tìm một khuôn mặt, rồi tạo descriptor 128 chiều.
2. Gọi `/api/kiosk/identify` trước PAD. Server tìm mẫu được đồng ý trong `faceTemplates` và đối chiếu. Không có mẫu hoặc không khớp thì trả “chưa đăng ký/không khớp”; lúc đó chưa chạy PAD và chưa ghi attendance.
3. Khi đã nhận diện được nhân viên, browser lấy challenge `PASSIVE_PAD` và chạy hai mô hình ONNX MiniFASNet trong `frontend/src/services/facePad.ts`. Nếu điểm còn lưỡng lự, kiosk tự thử lại; nếu model không tải được hoặc vẫn không chắc chắn thì dừng, không ghi công.
4. Nếu PAD đạt, gửi nonce và hai descriptor. Backend kiểm tra thiết bị/nonce/continuity, đối sánh một lần nữa rồi mới tạo hoặc cập nhật log. Việc kiểm tra server lần hai tránh tin vào kết quả nhận diện do browser tự khai.
5. Trong `AUTO`, một lần nhận diện đầu tiên trong ngày là giờ vào; lần nhận diện kế tiếp khi log vẫn chưa có giờ ra là giờ ra. Log đã có giờ ra thì báo conflict. Không dùng rời khỏi khung hình làm sự kiện tan ca. Nhân viên không phải bấm nút để camera nhận diện trong luồng tự động, nhưng thiết bị/kiosk vẫn phải được cấp quyền camera và chạy trên HTTPS (localhost được browser cho phép riêng).

MiniFASNet là mô hình PAD được gắn vào frontend, nhưng ngưỡng trong code chưa chứng minh độ chính xác với webcam cụ thể của công ty. Giao diện không nên gọi là “đã phát hiện ảnh/video” chỉ vì score không đạt; thông báo phù hợp là “chưa xác minh chắc chắn, thử lại/nhờ HR”. Không tuyên bố chặn triệt để ảnh, video hoặc deepfake khi chưa có bộ đánh giá tấn công và kết quả độc lập.

### Những luồng người dùng hay cần trình bày

- **Quên mật khẩu:** frontend gửi email → auth service tạo token/OTP dùng một lần, lưu hash + thời hạn ở `users.passwordReset` → `EmailService` gửi qua nhà cung cấp cấu hình (`EMAIL_PROVIDER=resend` + `RESEND_API_KEY` + `EMAIL_FROM` ở production, hoặc SMTP khi chọn cấu hình SMTP) → người dùng gửi mã/link → backend so hash và hạn, đặt lại bcrypt password, thu hồi phiên cũ. Nếu credential chưa có, code báo không gửi được; tạo token trong DB không có nghĩa email đã tới hộp thư.
- **Trang tuyển dụng công khai:** Careers lấy tin `jobPostings` đang mở và nội dung public đã duyệt từ `companies.settings.careerContent`; `/newsroom` đọc nội dung bài viết đã publish trong cùng settings. Candidate upload PDF/DOCX → parser/smart-fill đọc buffer → hồ sơ được lưu nhúng trong `jobPostings.candidates`; tệp CV lưu riêng ở `uploads/cvs`. HR cập nhật stage/lịch phỏng vấn trên quản trị. Public assistant/FAQ match chủ yếu dùng dữ liệu công khai và luật/keyword trong recruitment service; không đọc dữ liệu nội bộ HR như chatbot đăng nhập.
- **Chat HR AI:** React lưu danh sách hội thoại tại browser localStorage, còn backend giữ cache ngắn trong RAM, audit sự kiện và dữ liệu nghiệp vụ ở collection gốc. Chat API gửi message + tối đa ba câu history tới Gemini để xác định tool. Backend thực thi tool với identity/role từ JWT và tự dựng phần lớn câu trả lời từ dữ liệu ứng dụng. Kết quả DB không nhất thiết gửi lại model; tuy nhiên input câu hỏi/history có đi tới Gemini, vì vậy không hứa “không có PII đi ra ngoài”. Upload tài liệu là nhánh riêng: chỉ gửi trích xuất ra Gemini khi người dùng đã đồng ý xử lý ngoài.
- **Dữ liệu học tập/nội dung nhân viên:** bài học, sự kiện, khảo sát và onboarding do HR/CEO sửa trong Company Employee Hub. Trạng thái hoàn thành từng mục học được lưu trong User; mục tiêu cá nhân/tuỳ chọn giao diện có thể chỉ nằm ở localStorage. Không phải toàn bộ dữ liệu hiển thị trong trang Learning đều là file trong DB.
- **Khi hệ thống chạy trên host:** CV, đơn đính kèm, fallback ảnh Careers đặt trong thư mục `uploads/` trên đĩa backend. Nếu host dùng disk ephemeral hoặc nhiều replica, cần cấu hình storage bền vững/đồng bộ và backup. Cloudinary là nhánh upload có cấu hình; không thể suy ra từ code rằng mọi ảnh đã lên Cloudinary.

### Kết quả build/test gần nhất

- Lệnh backend `npm run test:backend -- --runInBand`: 29 test suite, 300 test passed.
- Frontend `npm run build`: `tsc` và Vite production build passed. Runtime WASM được Vite phát thành asset hash dưới `dist/assets`.
- Đây là kết quả code/test trong workspace tại ngày rà soát, không phải smoke test production. Chưa xác thực email thật, Mongo production, camera thiết bị kiosk, Gemini key, nhiều khuôn mặt cùng lúc hoặc thao tác HR phê duyệt trên deployment thật.
- Bảng kiểm báo cáo, các phát biểu chưa có bằng chứng, caption trùng và link cần sửa nằm trong `docs/BAO_CAO_RA_SOAT_TONG_THE.md`.
