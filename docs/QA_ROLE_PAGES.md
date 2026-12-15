# Kiểm thử liên phân hệ PeopleInsight AI

## Phạm vi ngày 15/12/2026

Đợt kiểm tra đầu chạy 27 bộ Jest với 272 ca. Sau khi thêm kiểm thử vòng đời tin tuyển dụng, đã chạy lại hai bộ tuyển dụng với 24 ca, gồm các ca đã có trong đợt đầu.

Bản dựng frontend được thử bằng Chrome. Mỗi lượt mở một đường dẫn với vai trò được phép, kiểm tra lỗi JavaScript, lỗi API, chuyển trang ngoài dự kiến và tràn ngang ở 1440, 768 và 390 px. Mỗi tổ hợp trang và vai trò chỉ tính một lần.

| Vai trò | Số trang | Phạm vi |
|---|---:|---|
| Nhân viên | 6 | Trang chủ, phòng ban, học tập, chấm công, đơn từ, lương |
| Quản lý | 7 | Các trang trên và nhân sự |
| HR | 16 | Các trang của quản lý và địa điểm, nguy cơ nghỉ việc, tuyển dụng, hai trang CMS, cài đặt, kho tri thức, hệ thống thiết kế, Kiosk |
| CEO | 17 | Các trang của HR và nhật ký kiểm toán |

## Thao tác đã kiểm tra

| Phân hệ | Kịch bản và dữ liệu |
|---|---|
| Phòng ban | Tạo khối, mở sửa, lưu, tải lại, hủy xóa và xác nhận xóa qua trình duyệt với MongoDB tạm. Tìm kiếm cây và xem danh sách thành viên với API mô phỏng. |
| Nhân sự | Jest kiểm tra tạo nhân viên, đổi vai trò, thêm hợp đồng, quyền xem lương, ảnh đại diện và xóa mềm. |
| Tin tuyển dụng | Tạo, sửa địa điểm, đóng, mở lại, xóa và đối chiếu API công khai. Kiểm tra từ chối khoảng lương sai và phòng ban không tồn tại. |
| Ứng viên | Nộp hồ sơ, đăng nhập qua liên kết, lưu và tải lại hồ sơ, đổi lịch, phản hồi từ tab cũ, xác nhận lịch mới, hủy xóa, xóa phần bổ sung, đăng xuất. Dùng MongoDB riêng và mô phỏng gửi thư. |
| Tiền lương | Kiểm tra kỳ trống bằng API thật, đảo thứ tự hai phản hồi bằng dữ liệu giả lập. Kiểm tra bản in và PDF với phiếu mẫu. |
| Kiosk | Chưa cấu hình, mã bị từ chối qua phản hồi mô phỏng và mã hợp lệ trên cơ sở dữ liệu tạm. |
| Kho tri thức | Tạo, sửa, xóa, kiểm tra tệp và phục hồi sau lỗi bằng API mô phỏng. |
| Nội dung | Chỉnh banner, lưu nháp, xuất PNG và SVG, kiểm tra phân quyền CMS và trang công khai. |

Các lượt mở trang không bao phủ từng nút hoặc mọi tổ hợp dữ liệu. Quyền camera, nhận diện khuôn mặt thật, gửi thư ra ngoài, thông báo đẩy thật và phản hồi AI trực tuyến cần kiểm tra riêng.

## Chạy lại

Cần MongoDB cục bộ, Chrome và các phụ thuộc dự án. Chạy từ thư mục gốc. Chờ build hoàn tất trước khi chạy các bài sử dụng frontend/dist. Hai tập lệnh tích hợp tự tạo và dọn cơ sở dữ liệu riêng có tên ngẫu nhiên trên localhost.

```sh
npm --prefix frontend run build
node scripts/qa-role-pages.mjs
node scripts/qa-careers-integration.mjs
node scripts/qa-interactive-organization.mjs
node scripts/qa-recruitment-interview-accessibility.mjs
node scripts/qa-payslip-print.mjs
node scripts/qa-rag-knowledge.mjs
```

Để kiểm tra riêng một vai trò, thêm CEO, HR_MANAGER, MANAGER hoặc EMPLOYEE sau tên tập lệnh qa-role-pages.mjs. Với Jest, đặt MONGODB_URI trỏ đến cơ sở dữ liệu kiểm thử riêng trước khi chạy npm --prefix backend test -- --silent --testTimeout=60000. Một số bộ dùng kết nối trong cấu hình ứng dụng.
