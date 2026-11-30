# CHƯƠNG 2. KHẢO SÁT VÀ PHÂN TÍCH HỆ THỐNG

Chương 2 phân tích yêu cầu chức năng, yêu cầu phi chức năng, xác định 6 nhóm người dùng (tác nhân) và mô hình hóa 6 quy trình nghiệp vụ chính của hệ thống PeopleInsight AI. Mọi quy trình đều gắn với các quy định pháp luật mới năm 2026 gồm Luật Thuế TNCN số 109/2025/QH15, Luật Bảo vệ Dữ liệu Cá nhân số 91/2025/QH15 và Bộ luật Lao động 2019, làm căn cứ cho phần thiết kế kiến trúc và cơ sở dữ liệu ở Chương 3.

---

## 2.1 Chức năng của hệ thống

Phần này khái quát các tính năng chính và tiêu chuẩn kỹ thuật mà hệ thống PeopleInsight AI cần đạt được để giải quyết các khó khăn đã nêu ở Chương 1.

### 2.1.1 Một số chức năng chính

Hệ thống được xây dựng để tự động hóa việc ghi nhận công, tính lương và quản lý nhân sự, đồng thời ứng dụng AI theo cách an toàn cho dữ liệu doanh nghiệp.

### Bảng 2.1. Một số chức năng chính của hệ thống PeopleInsight AI

| Yêu cầu chức năng | Mô tả |
| :--- | :--- |
| **Đăng ký và xác thực tài khoản** | Đăng nhập bằng email và mật khẩu, cấp mã phiên JWT và tự động gia hạn an toàn khi hết hạn. Hệ thống có khoảng chờ ngắn (Grace Window) để tránh văng đăng nhập khi người dùng mở nhiều tab cùng lúc và tự động thu hồi phiên khi có dấu hiệu bất thường. |
| **Đổi mật khẩu & Quên mật khẩu qua Email OTP** | Người dùng đã đăng nhập có thể đổi mật khẩu sau khi xác nhận mật khẩu cũ; hệ thống tự động hủy các phiên đăng nhập cũ để bảo vệ tài khoản. Khi quên mật khẩu, người dùng nhập email để nhận mã OTP 6 số (có hạn trong 10 phút) gửi qua Gmail SMTP rồi đặt lại mật khẩu mới an toàn. |
| **Phân quyền 4 cấp (RBAC)** | Chia rõ quyền hạn theo 4 vai trò: Ban Giám đốc (`CEO`), Trưởng phòng Nhân sự (`HR_MANAGER`), Trưởng bộ phận (`MANAGER`) và Nhân viên (`EMPLOYEE`). Trưởng bộ phận chỉ được duyệt đơn và theo dõi chuyên cần, tuyệt đối không xem được mức lương của nhân viên. |
| **Quản lý sơ đồ phòng ban 2 cấp** | Tạo cây phòng ban gồm 2 tầng (Khối chức năng → Phòng ban trực thuộc), gán trưởng bộ phận phụ trách và theo dõi số lượng nhân sự trong từng đơn vị. |
| **Quản lý hồ sơ nhân sự và hợp đồng** | Quản lý thông tin cá nhân, cấp mã nhân viên dạng `NVxxxx`, theo dõi các loại hợp đồng (thử việc, có thời hạn, không xác định thời hạn) và tự động gửi thông báo nhắc trước khi hợp đồng sắp hết hạn (trước 30 và 60 ngày). |
| **Điểm danh khuôn mặt Kiosk FaceID 1 chạm** | Chấm công trực tiếp tại màn hình Kiosk văn phòng: camera theo dõi 468 điểm khuôn mặt, chỉ nhận diện khi có đúng 1 người đứng ổn định (~0,25 giây) và trả kết quả dưới 0,5 giây. Hỗ trợ 3 chế độ (`Tự Động`, `Vào Ca`, `Tan Ca`), hiện thẻ thông báo kết quả (họ tên, phòng ban, giờ vào/ra, số phút đi muộn) và ghi vào danh sách lượt quét gần nhất. |
| **Chấm công di động GPS & Mã QR** | Cho phép nhân viên điểm danh bằng điện thoại khi đang đứng trong bán kính văn phòng (GPS) hoặc quét mã QR động tự làm mới mỗi 30 giây, tránh tình trạng chụp ảnh mã gửi chấm công hộ. |
| **Quản lý và phê duyệt đơn từ 2 cấp** | Hỗ trợ 6 loại đơn: nghỉ phép năm, nghỉ ốm, làm thêm giờ (OT), làm việc từ xa (WFH), giải trình quên chấm công và đơn đề xuất đính kèm tệp. Đơn đi qua 2 bước: Trưởng bộ phận duyệt chuyên môn → Trưởng phòng Nhân sự duyệt cuối rồi tự động trừ hoặc hoàn ngày phép an toàn. |
| **Tính lương tự động chuẩn năm 2026** | Tính lương qua 3 bước rõ ràng: Tổng thu nhập (Gross) → Thu nhập chịu thuế → Thu nhập tính thuế và Thực nhận (Net). Áp dụng biểu thuế 5 bậc mới, mức giảm trừ `15,5M` / `6,2M`, hai mốc trần bảo hiểm và ăn ca năm 2026, miễn thuế cho tiền OT hợp lệ và hỗ trợ chốt khóa sổ kỳ lương. |
| **Trợ lý ảo HR AI đa năng & An toàn dữ liệu** | Trò chuyện bằng tiếng Việt tự nhiên gồm 3 khả năng: (1) Hỏi đáp công việc và tra cứu nội quy công ty; (2) Đọc, tóm tắt và kiểm tra hợp đồng Word (`.docx`) hoặc bảng tính Excel (`.xlsx`) đính kèm; (3) Tra cứu ngày phép, phiếu lương, ngày công theo cơ chế ngắt AI (Phương án A) để không gửi số liệu lương lên đám mây. |
| **Dự báo nguy cơ nghỉ việc (Machine Learning)** | Dùng 6 chỉ số công việc khách quan (giờ OT, thu nhập, thâm niên, khoảng cách đi làm...) để tính điểm rủi ro nghỉ việc của nhân viên (Thấp, Trung bình, Cao) và chỉ ra Top 3 nguyên nhân chính giúp nhân sự kịp thời trao đổi, giữ chân người làm việc. |
| **Quản lý tuyển dụng & Sàng lọc CV bằng AI** | Đăng tin tuyển dụng công khai lên trang `/careers` (`OPEN`, `CLOSED`), tiếp nhận CV trực tuyến và chấm điểm độ phù hợp (0–100%). Nhân sự và CEO xem phân tích điểm mạnh/yếu từ AI, hẹn lịch phỏng vấn và gửi email mời ứng viên qua Gmail SMTP. |
---

### 2.1.2 Yêu cầu phi chức năng

Ngoài các tính năng nghiệp vụ, hệ thống cần đáp ứng các yêu cầu về tốc độ, bảo mật và trải nghiệm sử dụng như Bảng 2.2.

### Bảng 2.2. Yêu cầu phi chức năng của hệ thống PeopleInsight AI

| Yêu cầu | Mô tả chi tiết |
| :--- | :--- |
| **Hiệu năng (Performance)** | - Camera Kiosk xử lý tốc độ từ 45 khung hình/giây trở lên, độ trễ so khớp dưới 50 ms mỗi khung hình.<br>- Thời gian phản hồi trung bình của các API đạt dưới 380 ms khi kiểm thử tải đồng thời.<br>- Bộ tính lương xử lý bảng lương 50 nhân viên trong chưa tới 100 ms. |
| **Bảo mật (Security)** | - Mật khẩu được băm một chiều bằng `bcryptjs`; mã phiên đăng nhập tự xoay vòng an toàn và tự dọn các phiên hết hạn.<br>- Dữ liệu giữa các công ty được tách biệt tự động ở lớp truy vấn cơ sở dữ liệu, không cho phép công ty này xem dữ liệu công ty khác.<br>- Chuỗi vector khuôn mặt được mã hóa AES-256-GCM; hệ thống không lưu ảnh chụp mặt nhân viên theo đúng Luật Bảo vệ Dữ liệu Cá nhân 91/2025/QH15. |
| **Tương thích (Compatibility)** | - Chạy ổn định trên các trình duyệt phổ biến như Chrome, Edge, Safari, Firefox.<br>- Giao diện tự co giãn phù hợp cả màn hình máy tính, điện thoại (390 px) và máy tính bảng Kiosk.<br>- Kết nối trực tiếp với webcam máy tính hoặc camera thiết bị di động mà không cần cài thêm phần mềm. |
| **Dễ sử dụng (Usability)** | - Bố cục rõ ràng, độ tương phản chữ cao ở cả chế độ sáng lẫn tối.<br>- Khảo sát đánh giá mức độ dễ dùng đạt **82,50 / 100 điểm** theo thang đo chuẩn SUS (Xếp hạng A).<br>- Cửa sổ chat Trợ lý ảo có sẵn các nút gợi ý câu hỏi nhanh giúp nhân viên bấm chọn ngay. |
| **Khả năng mở rộng (Scalability)** | - Máy chủ xử lý không lưu trạng thái phiên trên bộ nhớ cục bộ nên dễ nâng cấp mở rộng quy mô người dùng.<br>- Cơ sở dữ liệu gọn đúng 11 collections với chỉ mục tìm kiếm theo mã công ty, dễ triển khai trên môi trường đám mây. |
---

### 2.1.3 Các tác nhân tham gia hệ thống

Hệ thống xác định 6 nhóm tác nhân (người dùng và thiết bị) tương tác trực tiếp với phần mềm:
- **4 nhóm người dùng nội bộ:** Ban Giám đốc (`CEO`) cấu hình công ty, xem báo cáo quỹ lương và phê duyệt nhân sự cấp cao; Trưởng phòng Nhân sự (`HR_MANAGER`) quản lý hồ sơ, tuyển dụng, tính lương và duyệt đơn cấp 2; Trưởng bộ phận (`MANAGER`) theo dõi chấm công phòng ban và duyệt đơn cấp 1; Nhân viên (`EMPLOYEE`) thực hiện chấm công, gửi đơn từ, xem phiếu lương và hỏi Trợ lý ảo.
- **1 nhóm người dùng bên ngoài:** Ứng viên / Khách vãng lai (`CANDIDATE`) truy cập trang tuyển dụng công khai để xem vị trí đang mở và nộp CV.
- **1 tác nhân thiết bị:** Thiết bị Kiosk (`Kiosk Device`) bật camera kiểm tra người thật và gửi dữ liệu nhận diện khuôn mặt về máy chủ.

---

### 2.1.4 Quy trình nghiệp vụ trong hệ thống

Hệ thống chuẩn hóa và tự động hóa 6 quy trình làm việc cốt lõi sau đây:

1. **Quy trình điểm danh khuôn mặt Kiosk FaceID 1 chạm:**
   - *Đối tượng tham gia:* Nhân viên (`EMPLOYEE`), Thiết bị Kiosk (`Kiosk Device`), Máy chủ hệ thống.
   - *Mục đích:* Chấm công nhanh dưới 0,5 giây, tránh chấm công hộ và cảnh báo nếu có từ hai người đứng chung trước ống kính.
   - *Các bước thực hiện:* Nhân viên đứng cách camera 0,5–1,2 m → Kiosk vẽ khung định vị và kiểm tra độ ổn định khuôn mặt (~0,25 giây) → Khi xác nhận có đúng 1 khuôn mặt hợp lệ, Kiosk trích xuất vector 128 chiều gửi về máy chủ → Máy chủ giải mã kho mẫu trong RAM để so khớp, tính giờ vào/tan ca và số phút đi muộn → Màn hình Kiosk bật thẻ thông báo kết quả trong 3,5 giây và lưu vào danh sách lượt chấm công gần nhất.

2. **Quy trình nộp và phê duyệt đơn từ 2 cấp:**
   - *Đối tượng tham gia:* Nhân viên (`EMPLOYEE`), Trưởng bộ phận (`MANAGER`), Trưởng phòng Nhân sự (`HR_MANAGER`).
   - *Mục đích:* Số hóa quy trình xin nghỉ phép, OT, WFH, giải trình công; bảo đảm quản lý trực tiếp nắm được lịch làm việc và phòng nhân sự kiểm soát đúng quỹ phép.
   - *Các bước thực hiện:* Nhân viên tạo đơn mới → Hệ thống kiểm tra số ngày phép còn lại và giới hạn giờ OT → Đơn chuyển tới Trưởng bộ phận duyệt bước 1 (`MANAGER_APPROVED`) → Tiếp tục chuyển tới Trưởng phòng Nhân sự duyệt hoàn tất (`HR_APPROVED`) → Hệ thống cập nhật trạng thái và trừ đúng số ngày phép vào tài khoản nhân viên.

3. **Quy trình tính và chốt khóa bảng lương tự động năm 2026:**
   - *Đối tượng tham gia:* Trưởng phòng Nhân sự (`HR_MANAGER`), Ban Giám đốc (`CEO`), Bộ máy tính lương.
   - *Mục đích:* Tổng hợp ngày công và tính lương chính xác theo Luật Thuế TNCN 2026, khóa sổ cố định số liệu hàng tháng.
   - *Các bước thực hiện:* HR chọn tháng cần tính lương → Hệ thống tự động lấy ngày công, giờ OT và đơn nghỉ phép đã duyệt → Áp dụng đúng chính sách bảo hiểm và thuế theo ngày hiệu lực (trước hoặc sau 01/07/2026), tính lương qua 3 bước và hiển thị bảng tổng hợp để rà soát → Khi chốt xong, HR bấm khóa kỳ lương để lưu cố định kết quả và gửi thông báo phát hành phiếu lương tới từng nhân viên.

4. **Quy trình hỏi đáp và đọc tài liệu với Trợ lý ảo HR AI:**
   - *Đối tượng tham gia:* Người dùng nội bộ, Mô hình Google Gemini, Bộ đọc tệp Word/Excel, Cơ sở dữ liệu MongoDB.
   - *Mục đích:* Hỗ trợ nhân viên hỏi đáp nội quy, đọc phân tích file hợp đồng/bảng lương và tra cứu số liệu cá nhân mà không làm lộ thông tin nhạy cảm ra ngoài.
   - *Các bước thực hiện:*
     + *Nhánh 1 (Hỏi đáp chung & nội quy):* Người dùng hỏi về giờ làm việc, quy định công ty → Hệ thống tìm trong kho nội quy (`policyChunks`) và trả lời bằng tiếng Việt tự nhiên.
     + *Nhánh 2 (Đọc tài liệu đính kèm):* Người dùng tải tệp Word (`.docx`) hoặc Excel (`.xlsx`) qua nút kẹp ghim (📎) → Hệ thống trích xuất nội dung chữ/bảng để AI tóm tắt điều khoản, kiểm tra theo Bộ luật Lao động 2019 và trả lời câu hỏi.
     + *Nhánh 3 (Tra cứu số liệu cá nhân theo Phương án A):* Khi hỏi về phiếu lương, ngày phép hay chấm công, Gemini chỉ trả về tên hàm cần gọi (`Function Calling mode: ANY`). Máy chủ lập tức dừng gọi Gemini, tự kiểm tra quyền của người hỏi, lấy số liệu từ MongoDB và điền vào mẫu Markdown có sẵn rồi trả về giao diện.

5. **Quy trình dự báo nguy cơ nghỉ việc:**
   - *Đối tượng tham gia:* Trưởng phòng Nhân sự (`HR_MANAGER`), Ban Giám đốc (`CEO`), Mô hình học máy.
   - *Mục đích:* Sớm phát hiện nhân viên có dấu hiệu muốn nghỉ việc để HR kịp thời trao đổi và hỗ trợ.
   - *Các bước thực hiện:* Hệ thống gom 6 chỉ số công việc khách quan của từng người (giờ OT, thu nhập, số năm gắn bó, khoảng cách đi làm...) → Đưa vào mô hình Hồi quy Logistic để tính xác suất nghỉ việc và phân thành 3 nhóm rủi ro (Thấp, Trung bình, Cao) → Hiển thị biểu đồ cùng 3 nguyên nhân ảnh hưởng lớn nhất lên màn hình quản trị.

6. **Quy trình tuyển dụng, sàng lọc CV bằng AI và gửi thư mời phỏng vấn:**
   - *Đối tượng tham gia:* Ứng viên (`CANDIDATE`), Trưởng phòng Nhân sự (`HR_MANAGER`), Ban Giám đốc (`CEO`), Bộ lọc AI ATS, Dịch vụ Email SMTP.
   - *Mục đích:* Tiếp nhận CV từ trang tuyển dụng công khai, dùng AI chấm điểm độ phù hợp sơ bộ và gửi email mời phỏng vấn tự động.
   - *Các bước thực hiện:* Ứng viên vào trang `/careers` chọn vị trí và tải CV lên → Hệ thống lưu vào danh sách ứng viên (`jobPostings.candidates[]`) và nhờ AI chấm điểm AI Match Score (0–100%), chỉ ra kỹ năng đạt/thiếu → HR hoặc CEO xem danh sách trên trang `/recruitment`, chọn ứng viên đạt yêu cầu để đặt lịch phỏng vấn → Hệ thống chuyển trạng thái sang `INTERVIEW` và tự động gửi email thư mời qua Gmail SMTP.
---

### 2.1.5 Phân định vai trò và chức năng nghiệp vụ theo tác nhân

Bảng 2.3 tóm tắt nhiệm vụ cụ thể của từng tác nhân trong hệ thống.

### Bảng 2.3. Một số chức năng chính theo tác nhân

| STT | Tên tác nhân | Chức năng nghiệp vụ chính |
| :---: | :--- | :--- |
| **1** | **Ban Giám đốc (`CEO`)** | - Cấu hình thông tin công ty: tọa độ GPS văn phòng, ca làm việc, ngày nghỉ lễ và chính sách lương 2026.<br>- Quản lý phòng ban 2 cấp, phê duyệt bổ nhiệm Trưởng bộ phận và Trưởng phòng Nhân sự.<br>- Đăng, đóng hoặc ẩn tin tuyển dụng; theo dõi toàn bộ bảng lương và báo cáo dự báo nghỉ việc.<br>- Đổi mật khẩu và khôi phục mật khẩu qua Email OTP. |
| **2** | **Trưởng phòng Nhân sự (`HR_MANAGER`)** | - Quản lý hồ sơ nhân viên, cấp mã `NVxxxx`, theo dõi và gia hạn hợp đồng lao động.<br>- Trực tiếp giám sát và đăng ký mẫu khuôn mặt cho nhân viên tại văn phòng.<br>- Duyệt bước 2 (bước cuối) đối với các đơn xin nghỉ phép, OT, WFH và giải trình công.<br>- Chạy tính lương hàng tháng, rà soát và bấm chốt khóa kỳ lương.<br>- Xem báo cáo dự báo nghỉ việc, duyệt hồ sơ ứng viên đã qua AI chấm điểm và gửi email mời phỏng vấn.<br>- Đổi mật khẩu và khôi phục mật khẩu qua Email OTP. |
| **3** | **Trưởng bộ phận (`MANAGER`)** | - Xem bảng công hàng ngày, tình hình đi muộn/về sớm của nhân viên trong phòng ban.<br>- Duyệt bước 1 các đơn từ của nhân viên cấp dưới.<br>- *Giới hạn:* Không được phép xem mức lương và thu nhập của nhân viên.<br>- Đổi mật khẩu và khôi phục mật khẩu qua Email OTP. |
| **4** | **Nhân viên (`EMPLOYEE`)** | - Chấm công vào/ra ca bằng khuôn mặt tại Kiosk hoặc bằng GPS/mã QR trên điện thoại.<br>- Xem hồ sơ cá nhân, đổi ảnh đại diện, xem hợp đồng và số ngày phép còn lại.<br>- Gửi đơn xin nghỉ phép, OT, WFH, giải trình công; xem phiếu lương các tháng đã chốt.<br>- Hỏi đáp nội quy, tra cứu thông tin cá nhân và phân tích tệp Word/Excel qua Trợ lý ảo HR AI.<br>- Đổi mật khẩu và khôi phục mật khẩu qua Email OTP. |
| **5** | **Thiết bị Kiosk (`Kiosk Device`)** | - Kết nối với máy chủ bằng mã thiết bị bảo mật (`x-kiosk-token`).<br>- Bật camera, phát hiện khung mặt và cảnh báo nếu có từ 2 người trở lên đứng trước camera.<br>- Hỗ trợ chọn 3 chế độ (`Tự Động`, `Vào Ca`, `Tan Ca`), bật tắt/lật gương camera và hiện thẻ thông báo kết quả chấm công. |
| **6** | **Ứng viên / Khách vãng lai (`CANDIDATE`)** | - Xem thông tin giới thiệu doanh nghiệp và danh sách việc làm đang mở tuyển trên trang công khai.<br>- Điền biểu mẫu và tải CV ứng tuyển trực tuyến.<br>- Nhận email thông báo lịch phỏng vấn từ phòng nhân sự. |
---

### 2.1.6 Biểu đồ use case tổng quát

Biểu đồ Use Case tổng quát ở Hình 2.1 thể hiện ranh giới phần mềm PeopleInsight AI cùng mối liên hệ giữa 6 tác nhân và 14 chức năng chính của hệ thống.

![Hình 2.1. Sơ đồ Use Case tổng quát](images/hinh2_1_use_case_tong_quat.png)

*Hình 2.1. Sơ đồ Use Case tổng quát hệ thống PeopleInsight AI*

*Mô tả biểu đồ Use Case tổng quát:*
- **Ban Giám đốc (CEO):** Thiết lập cấu hình công ty, phê duyệt chức vụ quản lý, theo dõi quỹ lương tổng thể và xem phân tích dự báo nghỉ việc.
- **Trưởng phòng Nhân sự (HR_MANAGER):** Quản lý hồ sơ, đăng ký khuôn mặt cho nhân viên, duyệt đơn bước 2, chạy và chốt bảng lương, lọc CV tuyển dụng và xem báo cáo nghỉ việc.
- **Trưởng bộ phận (MANAGER):** Theo dõi chuyên cần phòng ban và duyệt bước 1 cho đơn từ của nhân viên dưới quyền.
- **Nhân viên (EMPLOYEE):** Chấm công Kiosk/GPS/QR, nộp đơn từ, xem phiếu lương, trao đổi với Trợ lý ảo HR AI và đăng ký hoặc rút lại dữ liệu khuôn mặt.
- **Thiết bị Kiosk (Kiosk Device):** Quét camera, kiểm tra người thật và gửi dữ liệu nhận diện về máy chủ.
- **Ứng viên (CANDIDATE):** Xem tin tuyển dụng và nộp CV trực tuyến.

---

## 2.2 Biểu đồ use case phân rã chức năng

Mục này trình bày sơ đồ phân rã và bảng đặc tả chi tiết cho 6 ca sử dụng quan trọng nhất của hệ thống, nêu rõ tác nhân tham gia, điều kiện kích hoạt, luồng xử lý chính và cách xử lý khi có tình huống ngoại lệ.

---

### 2.2.1 Đặc tả use case UC_01: Điểm danh khuôn mặt Kiosk FaceID

![Hình 2.2. Usecase Điểm danh khuôn mặt Kiosk FaceID](images/hinh2_2_usecase_faceid.png)

*Hình 2.2. Usecase Điểm danh khuôn mặt Kiosk FaceID Trực tiếp 1 Chạm*

### Bảng 2.4. Bảng đặc tả use case UC_01: Điểm danh khuôn mặt Kiosk FaceID

| Mã use case | **UC_01** |
| :--- | :--- |
| **Tên use case:** | **Điểm danh khuôn mặt Kiosk FaceID (Chế độ Trực tiếp 1 Chạm)** |
| **Mô tả sơ lược:** | Cho phép nhân viên chấm công vào/tan ca ngay khi bước vào trước camera Kiosk văn phòng mà không cần bấm nút nhiều lần. |
| **Actor chính:** | Nhân viên (`EMPLOYEE`) |
| **Actor phụ:** | Thiết bị Kiosk (`Kiosk Device`), Máy chủ hệ thống |
| **Tiền điều kiện:** | Thiết bị Kiosk đang bật camera; nhân viên đã được HR giám sát đăng ký mẫu khuôn mặt tại văn phòng. |
| **Hậu điều kiện:** | Lượt chấm công được lưu vào `attendanceLogs`; màn hình Kiosk hiện thẻ thông báo kết quả (Vào/Tan ca, họ tên, mã NV, phòng ban, số phút đi muộn nếu có) và cập nhật danh sách quét gần nhất. |
| **Luồng sự kiện chính** | **Luồng sự kiện chính** |
| **Người dùng** | **Hệ thống** |
| 1. Nhân viên bước vào trước camera Kiosk (cách 0,5 – 1,2 m). | 2. Camera phát hiện khuôn mặt, hiện khung ngắm và thanh tiến trình nhận diện theo thời gian thực. |
| 3. Nhân viên giữ mặt ổn định trong khoảnh khắc ngắn. | 4. Kiosk xác nhận chỉ có 1 người trong khung hình, giữ ổn định khoảng 0,25 giây (6 khung hình liên tiếp) rồi rút trích vector 128 chiều gửi về máy chủ. |
| | 5. Máy chủ giải mã dữ liệu mẫu trong RAM, so khớp 1:N để tìm ra đúng nhân viên. |
| | 6. Máy chủ xác định lượt Vào ca hay Tan ca, tính số phút đi muộn (nếu có) và lưu vào sổ chấm công. |
| | 7. Kiosk bật thẻ thông báo kết quả ở chân màn hình trong 3,5 giây kèm âm thanh báo nhận diện xong, rồi sẵn sàng đón người tiếp theo. |
| **Luồng thay thế** | **Luồng thay thế** |
| **Người dùng** | **Hệ thống** |
| 1.1 Có từ 2 người trở lên đứng chung trước camera. | 2.1 Khung ngắm chuyển sang màu đỏ, tạm dừng nhận diện và nhắc *"Vui lòng chỉ từng người một bước vào điểm danh"*. |
| 3.1 Người đứng trước camera chưa đăng ký khuôn mặt hoặc không khớp mẫu nào. | 4.1 Hiện thông báo *"Không tìm thấy khuôn mặt phù hợp"* trong 3 giây và gợi ý dùng mã QR trên điện thoại. |
| 5.1 Nhân viên muốn chọn thủ công Vào ca hoặc Tan ca. | 6.1 Bấm chọn `🟢 Vào Ca` hoặc `🔵 Tan Ca` trên thanh công cụ Kiosk thay cho chế độ `⚡ Tự Động`. |
| 7.1 HR hoặc CEO cần đổi camera hoặc tắt thiết bị. | 8.1 Dùng nút *"Chỉnh Sửa Cam"* (đổi độ phân giải, lật gương) hoặc nút *"Tắt Cam"*. |

---

### 2.2.2 Đặc tả use case UC_02: Nộp và phê duyệt đơn nghỉ phép 2 cấp

![Hình 2.3. Usecase Nộp và phê duyệt đơn nghỉ phép 2 cấp](images/hinh2_3_usecase_leave.png)

*Hình 2.3. Usecase Nộp và phê duyệt đơn nghỉ phép 2 cấp*

### Bảng 2.5. Bảng đặc tả use case UC_02: Nộp và phê duyệt đơn nghỉ phép 2 cấp

| Mã use case | **UC_02** |
| :--- | :--- |
| **Tên use case:** | **Nộp và phê duyệt đơn nghỉ phép 2 cấp** |
| **Mô tả sơ lược:** | Nhân viên tạo đơn trực tuyến có kiểm tra số phép còn lại; đơn được duyệt lần lượt qua Trưởng bộ phận (Cấp 1) và Trưởng phòng Nhân sự (Cấp 2) rồi tự động trừ phép. |
| **Actor chính:** | Nhân viên (`EMPLOYEE`), Trưởng bộ phận (`MANAGER`), Trưởng phòng Nhân sự (`HR_MANAGER`) |
| **Actor phụ:** | Hệ thống thông báo Socket.io |
| **Tiền điều kiện:** | Nhân viên và các cấp duyệt đã đăng nhập vào hệ thống. |
| **Hậu điều kiện:** | Đơn chuyển sang trạng thái `HR_APPROVED` và số ngày nghỉ được trừ chính xác khỏi quỹ phép năm trong `users.leaveBalance`. |
| **Luồng sự kiện chính** | **Luồng sự kiện chính** |
| **Người dùng** | **Hệ thống** |
| 1. Nhân viên vào mục *"Đơn từ"*, bấm *"Tạo đơn mới"*. | 2. Hiện biểu mẫu tạo đơn kèm số ngày phép năm còn lại của nhân viên. |
| 3. Nhân viên chọn loại đơn, ngày nghỉ và nhập lý do. | 4. Kiểm tra ngày kết thúc không nhỏ hơn ngày bắt đầu, số ngày xin nghỉ không vượt quỹ phép còn lại. |
| | 5. Lưu đơn ở trạng thái `PENDING` và gửi thông báo tới Trưởng bộ phận. |
| 6. Trưởng bộ phận mở đơn và bấm *"Phê duyệt Cấp 1"*. | 7. Cập nhật trạng thái đơn sang `MANAGER_APPROVED` và báo cho Trưởng phòng Nhân sự. |
| 8. Trưởng phòng Nhân sự kiểm tra và bấm *"Phê duyệt Cấp 2"*. | 9. Trong một giao dịch cơ sở dữ liệu trọn vẹn (Transaction), chuyển đơn thành `HR_APPROVED`, trừ số ngày nghỉ khỏi quỹ phép và báo cho nhân viên. |
| **Luồng thay thế** | **Luồng thay thế** |
| **Người dùng** | **Hệ thống** |
| 1.1 Xin nghỉ nhiều hơn số ngày phép còn lại. | 2.1 Từ chối tạo đơn và thông báo số dư ngày phép không đủ. |
| 6.1 Trưởng bộ phận hoặc HR từ chối đơn. | 6.2 Yêu cầu nhập lý do từ chối, chuyển trạng thái sang `REJECTED` và báo lại nhân viên. |
| 6.3 Người duyệt cố ý tự duyệt đơn của chính mình. | 6.4 Hệ thống chặn thao tác để bảo đảm quy trình kiểm tra độc lập. |
| 8.1 Nhân viên xin hủy đơn đã được duyệt trước đó. | 8.2 Chuyển trạng thái sang `CANCELLED` và tự động cộng trả lại số ngày phép vào quỹ của nhân viên. |

---

### 2.2.3 Đặc tả use case UC_03: Tính toán và khóa sổ kỳ lương 2026

![Hình 2.4. Usecase Tính toán và khóa sổ kỳ lương 2026](images/hinh2_4_usecase_payroll.png)

*Hình 2.4. Usecase Tính toán và khóa sổ kỳ lương 2026*

### Bảng 2.6. Bảng đặc tả use case UC_03: Tính toán và khóa sổ kỳ lương 2026

| Mã use case | **UC_03** |
| :--- | :--- |
| **Tên use case:** | **Tính toán và khóa sổ kỳ lương 2026** |
| **Mô tả sơ lược:** | Tổng hợp chấm công, OT, đơn từ trong tháng; áp dụng công thức tính lương 3 bước chuẩn năm 2026 và khóa sổ cố định số liệu tháng. |
| **Actor chính:** | Trưởng phòng Nhân sự (`HR_MANAGER`), Ban Giám đốc (`CEO`) |
| **Actor phụ:** | Bộ máy tính lương, Cơ sở dữ liệu hệ thống |
| **Tiền điều kiện:** | Đã chốt dữ liệu chấm công và đơn từ trong tháng; người thực hiện có quyền quản trị lương. |
| **Hậu điều kiện:** | Tạo đủ bảng lương cho nhân viên; đánh dấu khóa sổ (`periodLockedAt`) để ngăn chỉnh sửa nhầm dữ liệu công và lương của tháng đó. |
| **Luồng sự kiện chính** | **Luồng sự kiện chính** |
| **Người dùng** | **Hệ thống** |
| 1. HR chọn tháng cần tính (ví dụ `2026-10`) và bấm *"Tính toán kỳ lương"*. | 2. Kiểm tra kỳ này chưa bị khóa, sau đó gom ngày công, giờ OT, giờ làm đêm và cấu hình lương của từng nhân viên. |
| | 3. Tra đúng bộ tham số 2026 theo ngày hiệu lực (trần BHXH 46,8M hoặc 50,6M; ăn ca 730k hoặc 1,2M; giảm trừ 15,5M / 6,2M). |
| | 4. Tính lần lượt 3 bước: Tổng thu nhập Gross → Miễn thuế tiền OT hợp lệ & ăn ca → Trừ 10,5% bảo hiểm và tính thuế TNCN theo 5 bậc mới. |
| | 5. Hiển thị bảng lương toàn công ty để HR và CEO kiểm tra lại. |
| 6. Sau khi rà soát xong, HR bấm *"Khóa sổ kỳ lương"*. | 7. Lưu kèm bản sao tham số chính sách lúc tính, gán dấu thời gian khóa `periodLockedAt` và phát hành thông báo xem phiếu lương đến từng nhân viên. |
| **Luồng thay thế** | **Luồng thay thế** |
| **Người dùng** | **Hệ thống** |
| 1.1 Yêu cầu tính lại tháng đã được khóa sổ. | 2.1 Từ chối và nhắc kỳ lương đã khóa, cần mở khóa có lý do (hoặc chỉ người đủ thẩm quyền mới mở). |
| 1.2 Có nhân viên chưa được nhập lương cơ bản. | 2.2 Báo rõ nhân viên thiếu thông tin lương để HR cập nhật bổ sung. |

---

### 2.2.4 Đặc tả use case UC_04: Trợ lý ảo HR AI đa năng & An toàn thông tin

![Hình 2.5. Usecase Trợ lý ảo HR AI đa năng](images/hinh2_5_usecase_chatbot.png)

*Hình 2.5. Sơ đồ Use Case phân rã: Trợ lý ảo HR AI đa năng & An toàn thông tin*

### Bảng 2.7. Bảng đặc tả use case UC_04: Trợ lý ảo HR AI đa năng & An toàn thông tin

| Mã use case | **UC_04** |
| :--- | :--- |
| **Tên use case:** | **Tương tác & Tra cứu qua Trợ lý ảo HR AI đa năng** |
| **Mô tả sơ lược:** | Trò chuyện tiếng Việt giải đáp nội quy, đọc phân tích tệp Word/Excel đính kèm và tra cứu số liệu cá nhân (lương, phép, ngày công) theo Phương án A an toàn dữ liệu. |
| **Actor chính:** | Nhân viên (`EMPLOYEE`), Trưởng bộ phận (`MANAGER`), Trưởng phòng Nhân sự (`HR_MANAGER`), Ban Giám đốc (`CEO`) |
| **Actor phụ:** | Google Gemini API, Bộ đọc tệp Word/Excel, Cơ sở dữ liệu MongoDB |
| **Tiền điều kiện:** | Người dùng đã đăng nhập hợp lệ vào hệ thống. |
| **Hậu điều kiện:** | Hiển thị câu trả lời đã lọc an toàn mã độc HTML (qua DOMPurify) trên khung chat; dữ liệu lương cá nhân không bị gửi ra bên ngoài. |
| **Luồng sự kiện chính** | **Luồng sự kiện chính** |
| **Người dùng** | **Hệ thống** |
| 1. Người dùng mở cửa sổ Trợ lý ảo ở góc màn hình. | 2. Xác thực tài khoản và nạp danh sách nút câu hỏi gợi ý phù hợp theo vai trò của người dùng. |
| 3. Người dùng chọn 1 trong 3 cách tương tác: | |
| *Cách 1 (Hỏi đáp nội quy & trò chuyện):* Nhập câu hỏi về giờ làm, quy chế công ty. | 4. Tìm đoạn nội quy phù hợp (`policyChunks`) và phản hồi tự nhiên bằng tiếng Việt. |
| *Cách 2 (Đọc tệp Word/Excel đính kèm):* Bấm nút kẹp ghim (📎) chọn file `.docx` hoặc `.xlsx` và đặt câu hỏi. | 5. Tách văn bản từ tệp tải lên để AI tóm tắt điều khoản, kiểm tra số liệu công/lương và giải đáp cho người dùng. |
| *Cách 3 (Tra cứu số liệu cá nhân — Phương án A):* Hỏi về phiếu lương, phép năm, chấm công của bản thân. | 6. Gemini chỉ trả về tên hàm và tháng năm (`Function Calling mode: ANY`).<br>7. Máy chủ dừng gọi Gemini, tự kiểm tra quyền, truy vấn MongoDB theo mã của chính người hỏi.<br>8. Điền số liệu vào mẫu Markdown tách riêng khối Thực nhận (Net) và khối Tham chiếu tính thuế rồi hiển thị. |
| **Luồng thay thế** | **Luồng thay thế** |
| **Người dùng** | **Hệ thống** |
| 1.1 Tải lên tệp sai định dạng hoặc quá dung lượng. | 2.1 Từ chối tệp và thông báo rõ các định dạng hỗ trợ (`.docx`, `.xlsx`, `.csv`, `.txt`). |
| 1.2 Hỏi xem lương của đồng nghiệp hoặc sếp. | 2.2 Chặn truy cập sai quyền vì công cụ không nhận tham số `userId` từ người dùng nhập. |
| 1.3 Gửi câu lệnh đánh lừa AI (Prompt Injection). | 2.3 Từ chối thực thi theo danh sách hàm được phép (Allowlist). |
| 1.4 Mạng lỗi hoặc Gemini hết hạn mức phản hồi. | 2.4 Chuyển sang bộ phân tích từ khóa dự phòng chạy ngay tại máy chủ nội bộ. |

---

### 2.2.5 Đặc tả use case UC_05: Dự báo nguy cơ thôi việc Machine Learning

![Hình 2.6. Usecase Dự báo nguy cơ thôi việc Machine Learning](images/hinh2_6_usecase_attrition.png)

*Hình 2.6. Usecase Dự báo nguy cơ thôi việc Machine Learning*

### Bảng 2.8. Bảng đặc tả use case UC_05: Dự báo nguy cơ thôi việc Machine Learning

| Mã use case | **UC_05** |
| :--- | :--- |
| **Tên use case:** | **Dự báo nguy cơ thôi việc Machine Learning** |
| **Mô tả sơ lược:** | Tính điểm rủi ro nghỉ việc của từng nhân viên dựa trên 6 chỉ số công việc khách quan, phân loại 3 mức và nêu rõ 3 nguyên nhân chính. |
| **Actor chính:** | Trưởng phòng Nhân sự (`HR_MANAGER`), Ban Giám đốc (`CEO`) |
| **Actor phụ:** | Dịch vụ phân tích học máy, Cơ sở dữ liệu hệ thống |
| **Tiền điều kiện:** | Người xem thuộc nhóm `HR_MANAGER` hoặc `CEO`; hệ thống có dữ liệu hồ sơ và chấm công. |
| **Hậu điều kiện:** | Hiển thị danh sách nhân viên kèm xác suất rủi ro, mức độ (Thấp, Trung bình, Cao) và gợi ý can thiệp. |
| **Luồng sự kiện chính** | **Luồng sự kiện chính** |
| **Người dùng** | **Hệ thống** |
| 1. HR hoặc CEO mở trang *"Phân tích Rủi ro Thôi việc"*. | 2. Kiểm tra quyền truy cập và gom dữ liệu nhân sự toàn công ty. |
| | 3. Lấy đúng 6 chỉ số khách quan (giờ OT, số năm tại công ty, tổng kinh nghiệm, thu nhập, số công ty đã làm, khoảng cách đi làm). |
| | 4. Chuẩn hóa dữ liệu và chạy mô hình Hồi quy Logistic để tính xác suất nghỉ việc. |
| | 5. Phân loại nhân viên vào 3 nhóm (Thấp, Trung bình, Cao) và xếp hạng 3 yếu tố ảnh hưởng mạnh nhất của từng người. |
| 6. Người quản lý bấm vào một nhân viên cụ thể. | 7. Mở bảng giải thích chi tiết từng yếu tố và gợi ý giải pháp (giảm OT, xem xét lại đãi ngộ...). |
| **Luồng thay thế** | **Luồng thay thế** |
| **Người dùng** | **Hệ thống** |
| 1.1 Nhân viên thường mở đường dẫn báo cáo thôi việc. | 2.1 Chặn truy cập (403 Forbidden) do không đúng vai trò quản lý. |
| 1.2 Nhân viên mới chưa có dữ liệu OT tháng trước. | 2.2 Tạm tính giờ OT bằng 0 để vẫn dự báo sơ bộ theo các chỉ số còn lại. |

---

### 2.2.6 Đặc tả use case UC_06: Quản lý tuyển dụng, sàng lọc hồ sơ AI ATS và gửi thư mời phỏng vấn

![Hình 2.7. Usecase Tuyển dụng và sàng lọc hồ sơ ứng viên AI ATS](images/hinh2_7_usecase_recruitment.png)

*Hình 2.7. Usecase Tuyển dụng, sàng lọc hồ sơ ứng viên AI ATS và gửi thư mời phỏng vấn*

### Bảng 2.9. Bảng đặc tả use case UC_06: Quản lý tuyển dụng và sàng lọc hồ sơ AI ATS

| Mã use case | **UC_06** |
| :--- | :--- |
| **Tên use case:** | **Quản lý tuyển dụng, sàng lọc hồ sơ AI ATS và gửi thư mời phỏng vấn** |
| **Mô tả sơ lược:** | Ứng viên nộp CV trực tuyến trên cổng tuyển dụng; AI tự động chấm điểm độ phù hợp và nhân sự duyệt hẹn lịch phỏng vấn qua email. |
| **Actor chính:** | Ứng viên (`CANDIDATE`), Trưởng phòng Nhân sự (`HR_MANAGER`) |
| **Actor phụ:** | Ban Giám đốc (`CEO`), Bộ lọc AI ATS, Dịch vụ Email SMTP |
| **Tiền điều kiện:** | Tin tuyển dụng đang ở trạng thái mở (`OPEN`); ứng viên có tệp CV hợp lệ. |
| **Hậu điều kiện:** | Hồ sơ ứng viên được lưu kèm điểm AI; khi được mời phỏng vấn, ứng viên nhận được email hẹn lịch. |
| **Luồng sự kiện chính** | **Luồng sự kiện chính** |
| **Người dùng** | **Hệ thống** |
| 1. Ứng viên mở trang việc làm (`/careers`). | 2. Hiển thị các vị trí đang tuyển (`OPEN`) cùng mô tả và khung lương. |
| 3. Ứng viên chọn vị trí và bấm *"Ứng tuyển ngay"*. | 4. Mở biểu mẫu nhập thông tin liên hệ và tải tệp CV. |
| 5. Ứng viên điền họ tên, email, số điện thoại và gửi CV. | 6. Lưu hồ sơ vào mảng `jobPostings.candidates[]`. |
| | 7. Bộ chấm CV AI đọc nội dung hồ sơ, so với yêu cầu công việc để chấm điểm `aiScore` (0–100), tóm tắt kỹ năng khớp và kỹ năng còn thiếu. |
| 8. HR hoặc CEO mở trang *"Tuyển dụng"* (`/recruitment`). | 9. Hiển thị danh sách ứng viên theo từng vị trí cùng điểm AI chấm. |
| 10. Nhân sự bấm *"Mời phỏng vấn"* và điền ngày giờ, địa điểm/link họp. | 11. Chuyển trạng thái ứng viên sang `INTERVIEW`, lưu lịch hẹn và tự động gửi email mời phỏng vấn qua Gmail SMTP. |
| **Luồng thay thế** | **Luồng thay thế** |
| **Người dùng** | **Hệ thống** |
| 1.1 Thiếu trường thông tin hoặc tệp CV vượt dung lượng. | 2.1 Báo lỗi ngay trên biểu mẫu để ứng viên bổ sung. |
| 8.1 Nhân viên hoặc Trưởng bộ phận truy cập trái phép trang tuyển dụng. | 9.1 Từ chối truy cập theo phân quyền RBAC. |
| 10.1 HR thấy hồ sơ chưa đạt yêu cầu hoặc đợt tuyển đã đủ người. | 11.1 Đổi trạng thái ứng viên thành `REJECTED`, hoặc đóng tin tuyển dụng sang `CLOSED` để ngừng nhận hồ sơ mới. |
| 12.1 Máy chủ email gặp sự cố kết nối. | 13.1 Vẫn giữ lịch phỏng vấn đã lưu và hiện nút *"Gửi lại thư mời"* để nhân sự bấm gửi lại. |

---

## 2.3 Biểu đồ tuần tự (Sequence Diagram)

Biểu đồ tuần tự mô tả trình tự trao đổi thông điệp theo thời gian giữa người dùng, giao diện trình duyệt, bộ điều khiển máy chủ, tầng dịch vụ và cơ sở dữ liệu cho 3 quy trình quan trọng nhất.

### 2.3.1 Biểu đồ tuần tự: Điểm danh Kiosk FaceID trực tiếp 1 chạm

![Hình 2.8. Sơ đồ tuần tự Điểm danh Kiosk FaceID Liveness 2 tầng](images/hinh2_7_sequence_faceid.png)

*Hình 2.8. Biểu đồ tuần tự: Quy trình điểm danh Kiosk FaceID trực tiếp 1 chạm*

*Trình tự hoạt động:*
1. Nhân viên bước vào vùng quét trước camera Kiosk (khoảng 0,5 – 1,2 m).
2. Trình duyệt Kiosk đọc khung hình liên tục, bám vết khuôn mặt bằng MediaPipe Face Landmarker và hiện khung ngắm dẫn hướng.
3. Khi thấy đúng 1 khuôn mặt giữ yên trong 6 khung hình (~0,25 giây), Kiosk trích xuất vector 128 chiều rồi gửi lên đường dẫn `POST /api/kiosk/check-in` kèm mã xác thực thiết bị `x-kiosk-token`.
4. Máy chủ xác nhận thiết bị hợp lệ, giải mã danh sách vector mẫu của công ty trong RAM và tính khoảng cách so khớp 1:N.
5. Khi tìm đúng nhân viên, máy chủ xác định trạng thái vào/tan ca, tính số phút đi muộn và ghi vào `attendanceLogs`.
6. Màn hình Kiosk nhận kết quả trả về, bật thẻ thông báo kèm âm thanh xác nhận trong 3,5 giây rồi sẵn sàng đón người tiếp theo.

---

### 2.3.2 Biểu đồ tuần tự: Tính lương và chốt sổ kỳ lương nguyên tử

![Hình 2.9. Sơ đồ tuần tự Tính toán và Khóa sổ kỳ lương nguyên tử 2026](images/hinh2_8_sequence_payroll.png)

*Hình 2.9. Biểu đồ tuần tự: Quy trình tính toán & khóa sổ bảng lương nguyên tử (Payroll 2026)*

*Trình tự hoạt động:*
1. HR bấm tính lương kỳ `YYYY-MM` gửi yêu cầu tới máy chủ.
2. Máy chủ kiểm tra kỳ đó chưa bị khóa (`periodLockedAt == null`), rồi đọc dữ liệu chấm công, đơn từ và lương cơ bản của nhân viên từ MongoDB.
3. Động cơ tính lương `calc.js` lấy đúng mốc chính sách năm 2026 (trước hoặc sau 01/07/2026) để tính qua 3 bước: Gross → Miễn thuế tiền OT hợp lệ → Trừ 10,5% bảo hiểm và tính thuế TNCN 5 bậc.
4. Kết quả bảng lương hiển thị để HR rà soát.
5. Khi HR bấm chốt khóa kỳ, máy chủ lưu bản sao tham số tính lương vào `policySnapshot`, gán dấu thời gian `periodLockedAt` và gửi thông báo có phiếu lương mới tới toàn bộ nhân viên. Kể từ lúc này, dữ liệu công và lương của tháng đã chốt được bảo vệ không cho sửa đổi nhầm.

---

### 2.3.3 Biểu đồ tuần tự: Xử lý hỏi đáp Trợ lý ảo HR AI Phương án A

![Hình 2.10. Sơ đồ tuần tự Xử lý Trợ lý ảo HR AI Phương án A](images/hinh2_9_sequence_chatbot.png)

*Hình 2.10. Biểu đồ tuần tự: Xử lý Trợ lý ảo HR AI Phương án A (Template Rendering)*

*Trình tự hoạt động:*
1. Nhân viên nhập câu hỏi tiếng Việt vào khung chat, ví dụ: *"Xem phiếu lương tháng 10 của tôi"*.
2. Máy chủ lấy `userId` và `companyId` trực tiếp từ JWT đăng nhập (không tin dữ liệu người dùng tự nhập), lọc danh sách công cụ AI đúng với vai trò người hỏi.
3. Máy chủ gửi câu hỏi tới Google Gemini với chế độ bắt buộc chọn hàm (`mode: 'ANY'`), trong đó các công cụ tuyệt đối không chứa tham số `userId`.
4. Gemini dịch câu hỏi thành lời gọi hàm có cấu trúc `functionCall: get_payslip({ year: 2026, month: 10 })`.
5. **[Dừng gọi AI]** Máy chủ ngắt luồng kết nối Gemini, tự truy vấn bảng lương đã khóa của chính nhân viên đó trong MongoDB.
6. Máy chủ điền số liệu vào mẫu Markdown tĩnh tách rõ 2 phần (Tiền thực nhận và Thông tin tham chiếu tính thuế), ghi vết vào `auditLogs` và làm sạch HTML qua `DOMPurify` trước khi hiện trên màn hình chat.

---

## 2.4 Biểu đồ hoạt động (Activity Diagram)

Biểu đồ hoạt động minh họa các bước xử lý nối tiếp và các nhánh rẽ điều kiện theo từng vai trò (từng làn trách nhiệm) trong 3 quy trình nghiệp vụ nhiều bước.

### 2.4.1 Biểu đồ hành động: Quy trình phê duyệt đơn từ 2 cấp & trừ phép nguyên tử

![Hình 2.11. Sơ đồ hoạt động Quy trình phê duyệt đơn từ 2 cấp](images/hinh2_10_activity_leave.png)

*Hình 2.11. Biểu đồ hành động: Quy trình phê duyệt đơn từ 2 cấp & trừ phép nguyên tử*

*Các bước xử lý theo từng vai trò:*
- **Nhân viên:** Chọn loại đơn (`ANNUAL`, `SICK`, `OT`, `WFH`, `FORGOT_CHECKIN`, `CUSTOM`). Hệ thống kiểm tra số phép còn lại hoặc trần giờ OT rồi lưu đơn ở trạng thái `PENDING`.
- **Trưởng bộ phận (Bước 1):** Nhận thông báo thời gian thực. Nếu từ chối thì nhập lý do và kết thúc ở trạng thái `REJECTED`; nếu đồng ý thì chuyển thành `MANAGER_APPROVED` đẩy lên phòng Nhân sự.
- **Trưởng phòng Nhân sự (Bước 2):** Kiểm tra lần cuối. Nếu đồng ý, hệ thống mở một MongoDB Transaction (giao dịch đồng bộ) để vừa đổi đơn thành `HR_APPROVED`, vừa trừ đúng số ngày phép vào hồ sơ nhân viên — nếu một trong hai thao tác lỗi thì toàn bộ được hoàn tác để tránh trừ nhầm phép.

---

### 2.4.2 Biểu đồ hành động: Quy trình suy luận và cảnh báo nguy cơ thôi việc ML

![Hình 2.12. Sơ đồ hoạt động Quy trình suy luận và cảnh báo nguy cơ thôi việc ML](images/hinh2_11_activity_attrition.png)

*Hình 2.12. Biểu đồ hành động: Quy trình suy luận & dự báo nguy cơ thôi việc Machine Learning*

*Các bước xử lý:*
1. Khởi chạy khi HR/CEO mở trang phân tích rủi ro hoặc khi tác vụ định kỳ chạy kiểm tra.
2. Trích xuất đúng 6 chỉ số công việc khách quan từ cơ sở dữ liệu (`OverTime`, `YearsAtCompany`, `TotalWorkingYears`, `MonthlyIncome`, `NumCompaniesWorked`, `DistanceFromHome`).
3. Quy đổi các giá trị về thang đo chuẩn `[0, 1]` và đưa vào phương trình Hồi quy Logistic để tính xác suất nghỉ việc `P`.
4. Phân nhóm rủi ro theo 3 mức (`Thấp`, `Trung bình`, `Cao`) và xác định 3 yếu tố ảnh hưởng mạnh nhất để hiển thị lên biểu đồ kèm gợi ý hỗ trợ nhân sự.

---

### 2.4.3 Biểu đồ hành động: Quy trình tuyển dụng, sàng lọc hồ sơ AI ATS và gửi thư mời phỏng vấn

![Hình 2.13. Sơ đồ hoạt động Tuyển dụng, Sàng lọc AI ATS và Gửi thư mời phỏng vấn](images/hinh2_13_activity_recruitment.png)

*Hình 2.13. Biểu đồ hành động: Quy trình ứng tuyển, sàng lọc hồ sơ AI ATS và gửi thư mời phỏng vấn*

*Các bước xử lý:*
1. Ứng viên xem vị trí đang tuyển trên `/careers`, điền thông tin và tải tệp CV lên.
2. Máy chủ lưu hồ sơ vào `jobPostings.candidates[]` và gọi bộ AI chấm điểm độ phù hợp (0–100%) dựa trên kỹ năng và số năm kinh nghiệm.
3. HR hoặc CEO vào trang `/recruitment` xem bảng xếp hạng điểm AI. Nếu chưa phù hợp thì từ chối (`REJECTED`); nếu đạt thì nhập lịch phỏng vấn.
4. Hệ thống cập nhật trạng thái ứng viên sang `INTERVIEW` và tự động gửi email thư mời phỏng vấn qua Gmail SMTP.

---

## TỔNG KẾT CHƯƠNG 2

Chương 2 đã tổng hợp đầy đủ yêu cầu chức năng, tiêu chuẩn phi chức năng, 6 tác nhân sử dụng hệ thống và mô hình hóa chi tiết 6 quy trình nghiệp vụ cốt lõi qua các biểu đồ Use Case, biểu đồ tuần tự và biểu đồ hoạt động. Những bản đặc tả này là đầu vào trực tiếp để thiết kế kiến trúc phần mềm, giao diện, lớp xử lý và cơ sở dữ liệu 11 collections ở Chương 3.
