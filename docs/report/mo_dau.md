# PHẦN MỞ ĐẦU

---

### 1. Đặt vấn đề

Quản lý nhân sự (HRM) là hoạt động thiết yếu giúp doanh nghiệp theo dõi hồ sơ, ngày công, tiền lương và giữ chân nhân viên. Tại nhiều doanh nghiệp vừa và nhỏ ở Việt Nam hiện nay, quy trình này vẫn còn rời rạc và gặp ba vướng mắc rõ rệt.

Thứ nhất là khâu chấm công hàng ngày. Máy quẹt thẻ từ dễ bị người khác chấm công hộ, còn máy vân tay hay lỗi khi tay ướt, dính bụi hoặc mờ vân tay, gây ùn tắc đầu giờ làm việc. Một số nơi chuyển sang máy nhận diện khuôn mặt giá rẻ nhưng chỉ so sánh ảnh chụp phẳng 2D, nên dễ bị qua mặt bằng ảnh in hoặc video quay sẵn trên điện thoại.

Thứ hai là bài toán tính lương trước thay đổi pháp luật năm 2026. Luật Thuế thu nhập cá nhân mới thu gọn biểu thuế còn 5 bậc, nâng mức giảm trừ bản thân lên 15,5 triệu đồng và người phụ thuộc lên 6,2 triệu đồng mỗi tháng. Trong năm 2026 còn có hai mốc thay đổi giữa năm về mức trần đóng bảo hiểm xã hội (46,8 triệu đồng trong 6 tháng đầu năm và 50,6 triệu đồng từ 01/07/2026) cùng mức tiền ăn ca miễn thuế (730.000 đồng và 1.200.000 đồng). Nếu tiếp tục nhập công thức thủ công trên Excel, kế toán tiền lương rất dễ tính nhầm.

Thứ ba là yêu cầu bảo vệ dữ liệu cá nhân khi đưa AI vào doanh nghiệp. Theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, thông tin sinh trắc học khuôn mặt và dữ liệu thu nhập là dữ liệu nhạy cảm. Nếu doanh nghiệp gửi thẳng bảng lương hay ảnh nhân viên lên dịch vụ AI đám mây bên ngoài sẽ có nguy cơ lộ lọt thông tin. Ngoài ra, bộ phận nhân sự cũng cần một công cụ định lượng khách quan để nhận ra sớm nhân viên có ý định nghỉ việc.

Từ các nhu cầu thực tế trên, đề tài *"Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI"* được thực hiện để xây dựng một phần mềm gọn nhẹ, dễ sử dụng, tính lương đúng luật 2026 và dùng AI an toàn.

---

### 2. Mục tiêu đề tài

#### 2.1. Mục tiêu tổng quát
Thiết kế và lập trình hoàn chỉnh hệ thống quản trị nhân sự **PeopleInsight AI** hoạt động trên trình duyệt web, tích hợp chấm công khuôn mặt chống giả mạo, tính lương tự động chuẩn năm 2026, trợ lý ảo tra cứu bảo mật thông tin và dự báo nguy cơ nghỉ việc.

#### 2.2. Mục tiêu cụ thể
1. **Xây dựng màn hình Kiosk chấm công khuôn mặt 1 chạm:**
   - Bước 1 (Tại trình duyệt Kiosk): Dùng thư viện MediaPipe theo dõi 468 điểm trên khuôn mặt theo thời gian thực, bảo đảm chỉ có một người đứng trước camera và phát hiện chuyển động tự nhiên của người thật, loại bỏ ảnh in hoặc video phát lại.
   - Bước 2 (Tại máy chủ): Rút trích dãy số đặc trưng khuôn mặt 128 chiều, so sánh với dữ liệu đã mã hóa với tốc độ dưới 50 mili-giây mỗi khung hình, tự động ghi giờ vào hoặc tan ca và hiện bảng thông báo kết quả ngay trên màn hình.
2. **Xây dựng bộ máy tính lương chuẩn pháp lý năm 2026:**
   - Tự động tính qua 3 bước rõ ràng: Tổng thu nhập (Gross) → Thu nhập chịu thuế → Thu nhập tính thuế và Lương thực nhận (Net).
   - Tự động chọn đúng mức trần bảo hiểm và ăn ca theo từng giai đoạn trước và sau ngày 01/07/2026, miễn thuế cho tiền làm thêm giờ (OT) hợp lệ, khớp 100% với bộ 22 tình huống kiểm thử đối chiếu Excel.
   - Hỗ trợ chốt khóa kỳ lương (lưu bản sao tham số lúc tính vào `periodLockedAt`) để số liệu tháng cũ không bị thay đổi nhầm về sau.
3. **Xây dựng Trợ lý ảo nhân sự an toàn dữ liệu:**
   - Dùng mô hình ngôn ngữ Google Gemini để hiểu câu hỏi tiếng Việt tự nhiên của nhân viên.
   - Khi câu hỏi liên quan đến dữ liệu cá nhân như phiếu lương hay ngày phép, mô hình AI chỉ xác định tên chức năng cần tra cứu rồi dừng lại. Máy chủ nội bộ tự kiểm tra quyền của người hỏi, lấy số liệu từ cơ sở dữ liệu và điền vào mẫu văn bản có sẵn, không gửi số liệu lương ra bên ngoài.
4. **Xây dựng mô hình dự báo nguy cơ nghỉ việc:**
   - Huấn luyện mô hình trên tập dữ liệu chuẩn IBM HR Attrition chỉ với 6 chỉ số đo lường công việc khách quan (như giờ làm thêm, thu nhập, thâm niên, khoảng cách đi làm). Loại bỏ hoàn toàn giới tính, tuổi tác và tình trạng hôn nhân để tránh phân biệt đối xử theo Bộ luật Lao động 2019.
5. **Tổ chức cơ sở dữ liệu gọn và tách biệt nhiều công ty:**
   - Thiết kế cơ sở dữ liệu MongoDB gồm đúng 11 bảng dữ liệu (collection), tránh chia nhỏ gây chậm truy vấn.
   - Cô lập dữ liệu từng doanh nghiệp bằng mã công ty (`companyId`), phân quyền rõ 4 cấp và ghi lại nhật ký các thao tác nhạy cảm (`Audit Logs`).

---

### 3. Phạm vi đề tài

#### 3.1. Phạm vi nghiệp vụ
- **Chức năng hỗ trợ:** Quản lý phòng ban 2 cấp; quản lý hồ sơ và hợp đồng nhân viên; chấm công qua Kiosk khuôn mặt, định vị GPS và mã QR; duyệt đơn nghỉ phép/OT/WFH qua 2 cấp; tính và chốt bảng lương; trợ lý ảo HR AI; dự báo nghỉ việc; đăng tin tuyển dụng và sàng lọc CV.
- **Đối tượng tính lương:** Người lao động cư trú tại Việt Nam có hợp đồng lao động từ 3 tháng trở lên theo Bộ luật Lao động 2019 và Luật Thuế TNCN năm 2026. Đề tài chưa áp dụng cho lao động không cư trú hoặc hợp đồng thời vụ dưới 3 tháng (khấu trừ 10%).

#### 3.2. Phạm vi kỹ thuật và dữ liệu thử nghiệm
- **Thiết bị Kiosk:** Chạy trực tiếp trên trình duyệt web kết nối webcam HD 720p thông thường, không cần mua thiết bị cảm biến chiều sâu chuyên dụng.
- **Dữ liệu kiểm thử:** Đánh giá vận hành trên bộ dữ liệu mô phỏng gồm 50 nhân sự thuộc 6 phòng ban với đầy đủ lịch sử chấm công, đơn từ và bảng lương.
- **Bảo mật sinh trắc học:** Không lưu ảnh mặt nhân viên; chỉ lưu chuỗi số đặc trưng đã mã hóa và xóa bỏ ngay khi nhân viên rút lại đồng thuận hoặc nghỉ việc.

---

### 4. Giải pháp công nghệ

Hệ thống được xây dựng trên bộ công nghệ web và AI phổ biến:
- **Giao diện người dùng (Frontend):** ReactJS kết hợp TypeScript và công cụ đóng gói Vite, hiển thị mượt trên máy tính, điện thoại và màn hình Kiosk.
- **Máy chủ xử lý (Backend):** Node.js và Express 5, tổ chức rõ ràng theo các lớp tiếp nhận yêu cầu, kiểm tra quyền và xử lý nghiệp vụ, kèm cơ chế tự động lọc dữ liệu theo từng công ty bằng `AsyncLocalStorage`.
- **Cơ sở dữ liệu:** MongoDB và Mongoose với 11 collections, hỗ trợ cập nhật dữ liệu an toàn theo giao dịch (lỗi là hoàn tác toàn bộ để không lệch số liệu).
- **Trí tuệ nhân tạo & Học máy:**
  + Google MediaPipe Face Landmarker nhận diện 468 điểm mốc khuôn mặt để kiểm tra người thật.
  + Mạng MobileNet Backbone tạo dãy vector 128 số để so khớp danh tính nhân viên.
  + Google Gemini đọc hiểu câu hỏi tự nhiên, đọc tệp Word/Excel đính kèm và gọi hàm tra cứu an toàn.
  + Scikit-learn huấn luyện mô hình Hồi quy Logistic dự báo nguy cơ nghỉ việc trên 6 chỉ số công việc.

---

### 5. Bố cục của đồ án

Ngoài phần mở đầu, kết luận, phụ lục và tài liệu tham khảo, nội dung chính của đồ án gồm 4 chương theo mẫu của Khoa Công nghệ Thông tin và Chuyển đổi số, Trường Đại học Nguyễn Trãi:
- **Chương 1. Tổng quan đề tài và nền tảng công nghệ:** Trình bày bài toán quản trị nhân sự, các khó khăn thực tế và giới thiệu các công nghệ được chọn để xây dựng hệ thống.
- **Chương 2. Khảo sát và phân tích hệ thống:** Xác định yêu cầu chức năng, phi chức năng, 6 nhóm người dùng (tác nhân), vẽ sơ đồ Use Case, biểu đồ tuần tự và biểu đồ hoạt động cho các quy trình chính.
- **Chương 3. Thiết kế hệ thống và cơ sở dữ liệu:** Trình bày cách chia tầng phần mềm, thiết kế giao diện (wireframe), chi tiết các lớp xử lý chính, sơ đồ lớp và thiết kế 11 collections MongoDB kèm biểu đồ thực thể liên kết.
- **Chương 4. Xây dựng ứng dụng và kết quả thực nghiệm:** Trình bày môi trường cài đặt, giao diện sản phẩm hoàn chỉnh và kết quả chạy thử nghiệm (tốc độ nhận diện khuôn mặt, 22 bài test tính lương, độ trễ hệ thống).
