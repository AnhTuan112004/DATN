# PeopleInsight Experience V3

## Cấu hình

- Đặt `CLIENT_URL` ở backend bằng đúng origin của giao diện, bao gồm giao thức và cổng. Máy phát triển dùng `http://localhost:5173`. Khi thử bằng điện thoại, dùng tên miền HTTPS chung trên hai thiết bị. QR tuyển dụng dùng origin của trang đang mở.
- Chạy một tiến trình API hoặc cấu hình kho lưu trạng thái tạm dùng chung trước khi chạy nhiều tiến trình. Thử thách WebAuthn và yêu cầu QR hiện tồn tại trong bộ nhớ tối đa 120 giây. Khởi động lại API sẽ hủy các yêu cầu đang xử lý.
- Thiết lập SMTP để gửi thông báo việc làm và khôi phục tài khoản. Dùng địa chỉ email nhận được thư của chính người dùng. Mã OTP và liên kết khôi phục chung thời hạn 15 phút. Đặt lại mật khẩu thu hồi các refresh token và xóa Passkey của tài khoản. Người dùng có thể đăng ký lại trong menu tài khoản.
- Chế độ demo chỉ hiện khi chạy Vite dev và đặt `VITE_DEMO_MODE=true`. Để trống `VITE_DEMO_PASSWORD` để tự nhập mật khẩu. Biến VITE được đóng gói cho trình duyệt, tuyệt đối không dùng mật khẩu thật.
- Ảnh tour 360° dùng ảnh toàn cảnh equirectangular 2:1 đã được duyệt ở mục tour văn phòng. Thêm “360” hoặc “panorama” vào tiêu đề điểm tham quan. Trình xem cần WebGL2 và tài nguyên cùng origin hoặc có CORS cho phép. Ảnh thường giữ nguyên chế độ xem tĩnh.
- Câu chuyện thành viên chỉ lấy từ trường memberStory được backend xuất bản khi có storyConsent. Đặt hình ảnh và nội dung giới thiệu trên CMS, ảnh đã duyệt có ưu tiên cao hơn ảnh mặc định.

## Các bước kiểm tra

1. Chạy `npm ci` tại thư mục gốc khi triển khai trên máy khác. Khởi động MongoDB và ứng dụng.
2. Chạy `npm --prefix frontend run build`, sau đó `node scripts/qa-career-hero.mjs` và `node scripts/qa-login-dashboard-clean-art.mjs` lần lượt.
3. Với dữ liệu mẫu và Vite ở localhost:5173, chạy `node scripts/qa-careers-v2.mjs` và `node scripts/qa-experience-v3.mjs`. Kiểm thử dùng CV mẫu tạo trong RAM, không gửi đơn thật.
4. Chạy `node backend/tests/qa-passkey.mjs` với Chrome và MongoDB cục bộ. Kịch bản dùng bộ xác thực ảo và cơ sở dữ liệu peopleinsight_device_qa, dọn dữ liệu kiểm thử sau khi chạy.
5. Trên thiết bị thật, mở menu tài khoản để đăng ký Passkey bằng mật khẩu hiện tại. Sau khi đăng xuất, chọn Passkey ở trang đăng nhập. Với QR, nhập email trên máy tính, quét bằng điện thoại đã đăng nhập cùng tài khoản, kiểm tra nguồn yêu cầu và nhập mã trên máy tính vào điện thoại.

## Phạm vi

Tiếng Anh hiện áp dụng cho điều hướng và các thao tác chính, chưa dịch toàn bộ biểu mẫu và nội dung CMS. Career Match Pro so khớp thuật ngữ và trọng số dựa trên các tin đang tuyển. Lộ trình nghề nghiệp là đề xuất tham khảo. Công cụ không quyết định việc tuyển dụng.
