# PeopleInsight V5

## Dùng thử

- Tại /careers, nhập “Tôi mới tốt nghiệp ngành CNTT”. Gợi ý khi nhập chạy tại máy. Bật “Tìm theo ngữ nghĩa với PeopleAI” rồi gửi để Gemini xếp hạng tối đa 80 vị trí công khai. Tránh nhập thông tin cá nhân. Nếu dịch vụ không phản hồi, trang quay lại tìm theo từ khóa. Mở nhanh hai vị trí rồi chọn “Lộ trình nghề nghiệp và thu nhập” để so sánh. Chọn kỹ năng đã dùng và điều chỉnh tháng thưởng. Mức thưởng này do người xem giả định.
- Lịch sử xem dùng sessionStorage. Lĩnh vực quan tâm chỉ được nhớ khi bật tùy chọn. Khi mất mạng, mục việc làm có thể hiển thị tối đa 20 tiêu đề công khai lần trước. Trạng thái tuyển dụng cần được xác minh lại khi có mạng.
- Trong PeopleAI Career, có thể tắt lời chào và gợi ý. Hiệu ứng nghe phản ánh trạng thái đầu vào giọng nói. Trình duyệt cần hỗ trợ nhận diện giọng nói.
- /candidate-portal hỗ trợ liên kết xác thực hoặc OTP email. CV dùng thông tin đã lưu của từng hồ sơ. Bấm lưu để đồng bộ tối đa 10 bản giới thiệu gần nhất cho từng hồ sơ. Mở lại trình soạn CV hoặc tải lại danh sách trên thiết bị khác sau khi xác thực cùng email. Xóa một bản sẽ xóa trên mọi thiết bị. Chọn in rồi lưu PDF để giữ bản riêng. Google Calendar dùng khoảng thời gian giả định 60 phút. Tệp ICS hiện có dành cho ứng dụng lịch tương thích. Phản hồi lời mời chỉ khả dụng ở trạng thái OFFER và cần xác nhận. Yêu cầu xóa ghi nhận thời gian và chuyển đến HR để xử lý.
- Tại trang chủ nội bộ, kéo các widget hoặc dùng nút điều chỉnh trong phần cá nhân hóa. Menu tài khoản có tuỳ chọn bố cục gọn trên máy tính. Ở màn hình nhỏ, vuốt ngang giữa trang chủ, chấm công và đơn từ khi không có biểu mẫu đang mở.
- Ctrl+K nhận các mẫu lệnh như “Tạo đơn xin nghỉ phép ngày mai”, “Tìm ứng viên có kỹ năng React”, “Mở lịch phỏng vấn” và “Xem bảng lương”. Chọn kết quả để mở phân hệ hoặc chuyển câu hỏi sang PeopleAI dưới dạng bản nháp. Kiểm tra và gửi trong màn hình tương ứng. Chức năng tìm kỹ năng lọc theo vị trí đang chọn.
- /learning theo dõi bài học đã hoàn thành. Mục tiêu lưu theo tài khoản trong trình duyệt. Đây là dữ liệu học tập, không phải kết quả đánh giá nhân sự.
- Tại /project#demonstration, CEO và HR_MANAGER đã đăng nhập có thể chọn “Hiển thị số liệu thật” để xem số liệu tổng hợp của đơn vị, tải Excel hoặc in thành PDF. Phần mô phỏng công khai dùng dữ liệu minh họa trong bộ nhớ. Chọn lần lượt Tuyển dụng, Nhân viên, Quản lý và Ban giám đốc để thực hiện từng bước. Nhấn tên collection để xem các nhóm nghiệp vụ liên quan. Dữ liệu thật và vai trò hiện tại không bị thay đổi.

- Lịch tuyển dụng có chế độ xem tuần. Lịch nghỉ đánh dấu những ngày có nhiều nhân viên nghỉ để người quản lý kiểm tra.
- Chọn EN trên trang công khai để xem nội dung tiếng Anh. Tin mới chưa có bản dịch giữ nguyên ngôn ngữ gốc.

## Xác thực và PWA

- Duy trì TOTP_ENCRYPTION_KEY ổn định giữa các máy chủ như hướng dẫn V4. Khi bật Authenticator, lưu 8 mã dùng một lần ngay trong lần thiết lập. Mã đã dùng bị loại bỏ. Hệ thống chỉ lưu giá trị băm của mã dự phòng. Tài khoản bật từ phiên bản cũ có thể tắt và bật lại bằng mã hợp lệ để nhận bộ mã.
- Đăng nhập từ trình duyệt chưa có trong danh sách phiên tạo thông báo nội bộ dựa trên user agent. Cùng chuỗi trình duyệt có thể xuất hiện trên nhiều máy.
- Web Push cần bản production trên HTTPS hoặc localhost và service worker đã đăng ký. Cấu hình VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY và VAPID_SUBJECT trên máy chủ. Dùng cặp khóa ổn định và địa chỉ liên hệ của đơn vị vận hành. Không đưa khóa riêng vào frontend hoặc Git. Chưa có khóa thì tùy chọn thông báo đẩy được ẩn. Trong Bảo mật tài khoản, chọn bật trên trình duyệt tương thích. Thông báo màn hình khóa chỉ nêu có tin mới.
- Đăng ký gắn với phiên đăng nhập và được kế thừa khi làm mới phiên. Máy chủ chỉ chấp nhận tên miền dịch vụ đẩy đã liệt kê tại backend/src/routes/securityRoutes.js. Trong phần bảo mật tài khoản, bật thông báo và chọn “Gửi thông báo thử đến thiết bị này”. Xác nhận thông báo hiện trên thiết bị của phiên hiện tại.

## Kiểm thử bổ sung

Web dev ở cổng 5173 cần có ít nhất hai vị trí, gồm tin công nghệ đầu vào cho người mới. Các kiểm thử bản dựng dùng Chrome và thư mục frontend/dist.

```sh
npm --prefix backend test -- --runInBand --silent --testTimeout=60000 tests/auth tests/security tests/recruitment tests/payroll/calc.test.js tests/company/careerContent.test.js
npm --prefix frontend run build
node scripts/qa-v5.mjs
node scripts/qa-english.mjs
node scripts/qa-portal-entry.mjs
node scripts/qa-face-bundle.mjs
node scripts/qa-recruitment-interview-accessibility.mjs
node scripts/qa-security-ui.mjs
node scripts/qa-careers-v2.mjs
node scripts/qa-experience-v4.mjs
node scripts/qa-workspace-layout.mjs
node scripts/qa-pwa.mjs
node scripts/qa-payslip-print.mjs
node scripts/qa-login-dashboard-clean-art.mjs
```

Trình duyệt dùng API mô phỏng cho tài khoản nội bộ và phản hồi lời mời. Các ca tích hợp backend kiểm tra quyền phiên ứng viên, ghi nhận phản hồi, chống gửi trùng, mã dự phòng và thu hồi phiên.
