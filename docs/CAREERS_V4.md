# PeopleInsight Careers V4

## Kiểm tra nhanh

- Mở /careers, chọn một vị trí, thử mục luyện phỏng vấn. Phản hồi dùng mô hình trên thiết bị nếu trình duyệt hỗ trợ và đã có mô hình, hoặc dùng danh sách tiêu chí. Chức năng nhập giọng nói có thể dùng dịch vụ của trình duyệt.
- Chọn PDF hoặc DOCX có văn bản để xem Career Match và CV Coach. Các gợi ý dựa trên từ khóa. Kiểm tra việc xóa kết quả và thử lại với tệp khác.
- Mở /project để xem sơ đồ, phim và trình chiếu. Dùng phím mũi tên để chuyển trang và Escape để đóng. Mã QR lấy URL hiện tại nên cần mở từ tên miền truy cập được trên điện thoại.
- Trong menu tài khoản, mở Bảo mật tài khoản để xem phiên và lịch sử. Khi bật Authenticator, phiên khác bị thu hồi. Đăng nhập bằng mật khẩu yêu cầu mã mới. Passkey và duyệt QR là các luồng độc lập. Từ V5, xem [hướng dẫn mã dự phòng](CAREERS_V5.md).

## Cấu hình triển khai

- Đặt CLIENT_URL thành địa chỉ web công khai. Chuyển tiếp /sitemap.xml tới backend hoặc /api/sitemap.xml trước quy tắc trả index.html của SPA. Kiểm tra /api/health và URL tin trong sitemap. Metadata chi tiết việc làm được thêm khi trình duyệt chạy JavaScript.
- Cấu hình TOTP_ENCRYPTION_KEY riêng, lưu an toàn và nhất quán giữa các máy chủ trước khi bật Authenticator. Nếu thiếu, hệ thống dùng JWT_REFRESH_SECRET. Việc thay khóa khi chưa chuyển đổi dữ liệu làm mất khả năng đọc các bí mật đã mã hóa.
- Phiên thiết lập QR có hiệu lực 5 phút, lưu tạm trong bộ nhớ tiến trình. Khi chạy nhiều bản sao backend, cần định tuyến yêu cầu bắt đầu và xác nhận về cùng tiến trình hoặc dùng kho tạm dùng chung.
- Access token cấp trước thay đổi chưa có sessionId. Kiểm tra thu hồi tức thời với phiên đăng nhập mới.

## Kiểm thử

Chạy từ thư mục dự án với MongoDB kiểm thử và web cục bộ trên cổng 5173. Bộ kiểm thử trình duyệt cần Chrome và tin đang tuyển. Các lệnh dùng cổng 4174 cần chạy lần lượt sau khi build.

```sh
npm --prefix frontend run build
npm --prefix backend test -- --runInBand --silent --testTimeout=60000 tests/auth tests/recruitment tests/company/careerContent.test.js
node scripts/qa-careers-v2.mjs
node scripts/qa-experience-v3.mjs
node scripts/qa-experience-v4.mjs
node scripts/qa-security-ui.mjs
node scripts/qa-career-hero.mjs
node scripts/qa-login-dashboard-clean-art.mjs
node backend/tests/qa-passkey.mjs
```

Kiểm thử giao diện bảo mật mô phỏng API. Kiểm thử backend dùng mã TOTP được tạo trong ca kiểm thử. Đăng ký email trên trình duyệt dùng phản hồi mô phỏng.
