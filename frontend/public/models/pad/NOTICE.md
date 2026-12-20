# Mô hình PAD bên thứ ba

- Các tệp MiniFASNet ONNX được lấy từ `QingHeYang/Silent-Face-Anti-Spoofing-onnx`.
- Mã nguồn và các tệp mô hình được kho nguồn công bố theo Apache License 2.0; xem `LICENSE.txt`.
- Mô hình phân loại ba lớp: ảnh giấy, người thật và ảnh trên màn hình. Kiosk chạy hai mô hình và kiểm tra nhiều khung hình camera liên tiếp.
- Runtime WASM/MJS được nạp từ gói `onnxruntime-web` MIT và đóng gói thành asset bởi Vite; giấy phép gói được quản lý trong `package-lock.json`.
- Khung hình chỉ được đọc trong bộ nhớ trình duyệt để chạy PAD, không tải lên API và không ghi ra đĩa.
- PAD thụ động có thể bỏ lọt một số video/thiết bị giả mạo và có thể từ chối nhầm trong điều kiện ánh sáng/camera khác tập huấn luyện. Ngưỡng phải được kiểm thử thực tế trước khi dùng chấm công chính thức.
