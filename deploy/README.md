# TRIỂN KHAI HỆ THỐNG (DEPLOYMENT)

- Email backend: cấu hình `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` và tùy chọn `SMTP_FROM` trong Render. Với Gmail, dùng App Password. Không đưa giá trị thật vào Git.
- Chỉ kiểm tra kết nối SMTP bằng `cd backend && npm run email:verify`; lệnh này xác thực máy chủ và tài khoản nhưng không gửi thư.

- Frontend: Vercel (`app.domain.vn`)
- Backend: Render (`api.domain.vn`)
- Apex Domain chung: Đảm bảo cookie `HttpOnly; SameSite=Lax` hoạt động trơn tru trên mọi trình duyệt (kể cả Safari/iOS).
- Keep-alive: Cron-job ping định kỳ 10–14 phút endpoint `/health` để Backend không bị rơi vào trạng thái ngủ đông trên gói miễn phí.
