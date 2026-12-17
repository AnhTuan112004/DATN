# TRIỂN KHAI HỆ THỐNG (DEPLOYMENT)

- Email backend trên Render Free: dùng Resend HTTPS API. Tạo tài khoản Resend, thêm và xác minh tên miền gửi thư, thêm các bản ghi SPF/DKIM do Resend cung cấp vào DNS, rồi tạo API key chỉ có quyền gửi thư. Đặt `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` và `EMAIL_FROM` trong Render. `EMAIL_FROM` phải là địa chỉ thuộc tên miền đã xác minh. Không đưa API key vào Git hoặc chat.
- Giữ `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` và `SMTP_FROM` chỉ cho môi trường triển khai cho phép SMTP. Render Free chặn SMTP cổng 465/587; đổi cổng không khắc phục được giới hạn đó.
- Chạy `cd backend && npm run email:verify` để kiểm tra cấu hình mà không gửi thư. Với Resend, lệnh chỉ xác nhận hai biến cấu hình có mặt; nó không kiểm tra tính hợp lệ của API key hay trạng thái xác minh tên miền.

- Frontend: Vercel (`app.domain.vn`)
- Backend: Render (`api.domain.vn`)
- Apex Domain chung: Đảm bảo cookie `HttpOnly; SameSite=Lax` hoạt động trơn tru trên mọi trình duyệt (kể cả Safari/iOS).
- Keep-alive: Cron-job ping định kỳ 10–14 phút endpoint `/health` để Backend không bị rơi vào trạng thái ngủ đông trên gói miễn phí.
