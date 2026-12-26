# Mô hình PAD bên thứ ba

- Các tệp MiniFASNet ONNX được lấy từ `QingHeYang/Silent-Face-Anti-Spoofing-onnx`.
- Mã nguồn và các tệp mô hình được kho nguồn công bố theo Apache License 2.0; xem `LICENSE.txt`.
- Mô hình phân loại ba lớp; theo mã kiểm thử của mô hình gốc, lớp 1 là người thật, lớp 0 và 2 là nhóm giả mạo. Không gán riêng hai lớp giả mạo thành ảnh giấy hoặc màn hình nếu không có nhãn được xác nhận. Kiosk chỉ kết luận giả mạo khi cả hai mô hình đều cho điểm giả mạo rất cao trong nhiều khung hình liên tiếp; kết quả chưa chắc chắn sẽ được quét lại.
- Runtime WASM/MJS được nạp từ gói `onnxruntime-web` MIT và đóng gói thành asset bởi Vite; giấy phép gói được quản lý trong `package-lock.json`.
- Sau khi PAD cục bộ đạt, Kiosk gửi ba cặp vùng ảnh 80×80 (BGR) đến máy chủ để chạy lại hai mô hình. Ảnh chỉ được xử lý trong RAM. Máy chủ giữ mã băm chống lặp trong 60 giây, không ghi ảnh vào cơ sở dữ liệu hay nhật ký. Khi triển khai, dùng HTTPS và tắt ghi nội dung yêu cầu tại proxy.
- PAD thụ động có thể bỏ lọt một số video/thiết bị giả mạo và có thể từ chối nhầm trong điều kiện ánh sáng/camera khác tập huấn luyện. Ngưỡng phải được kiểm thử thực tế trước khi dùng chấm công chính thức.
