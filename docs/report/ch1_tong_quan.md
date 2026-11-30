# CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI VÀ NỀN TẢNG CÔNG NGHỆ

---

## 1.1. TỔNG QUAN VỀ ĐỀ TÀI

### 1.1.1. Khái quát về lĩnh vực quản trị nhân sự doanh nghiệp (HRM)
Quản trị nguồn nhân lực (Human Resource Management, viết tắt là HRM) bao gồm toàn bộ các hoạt động tuyển dụng, lưu trữ hồ sơ, chấm công, tính lương và phát triển đội ngũ nhân viên trong doanh nghiệp [1]. Tại các công ty có từ vài chục đến hàng trăm người, công việc này đòi hỏi dữ liệu giữa các bộ phận phải khớp với nhau từng ngày. Chỉ cần ghi nhận nhầm một ngày nghỉ phép hay giờ làm thêm là bảng lương cuối tháng sẽ sai lệch theo, dễ dẫn đến thắc mắc và khiếu nại từ người lao động [3].

Một phần mềm quản trị nhân sự hiện đại thường kết nối bốn nhóm nghiệp vụ chính:
- **Quản lý hồ sơ và cơ cấu tổ chức (Core HR):** Lưu sơ yếu lý lịch, quá trình công tác, sơ đồ phòng ban và nhắc hạn hợp đồng lao động.
- **Quản lý thời gian và ngày công (Time & Attendance):** Ghi nhận giờ vào/ra qua Kiosk khuôn mặt, điện thoại GPS, theo dõi đi muộn, về sớm, làm thêm giờ (OT) và duyệt đơn từ trực tuyến.
- **Tính lương và phúc lợi (C&B):** Tự động tổng hợp ngày công để tính lương thực nhận (Net), bảo hiểm bắt buộc và thuế thu nhập cá nhân (TNCN).
- **Đánh giá và giữ chân nhân sự (Talent Retention):** Phân tích dữ liệu làm việc để sớm nhận biết nhân viên có nguy cơ nghỉ việc.

![Hình 1.1. Kiến trúc bốn phân hệ chức năng cốt lõi và chu trình dòng chảy dữ liệu trong hệ thống Quản trị nguồn nhân lực doanh nghiệp (HRM).](images/hinh1_0_hrm_core_modules.png)

---

### 1.1.2. Mô hình hoạt động truyền thống trong quản lý nhân sự
Nhiều doanh nghiệp vừa và nhỏ ở Việt Nam hiện nay vẫn quản lý nhân sự bằng nhiều công cụ rời rạc ghép lại với nhau: máy chấm công vân tay hoặc thẻ từ đặt ở cửa, hợp đồng lưu trong thư mục máy tính cá nhân, xin nghỉ phép qua tin nhắn Zalo, còn cuối tháng kế toán tự cộng giờ trên bảng tính Excel.

![Hình 1.2. Sơ đồ mô hình hoạt động phân mảnh truyền thống trong quản trị nhân sự và các điểm nghẽn rủi ro tại doanh nghiệp.](images/hinh1_1_mo_hinh_truyen_thong.png)

Cách làm truyền thống này thường gặp bốn vấn đề lớn:

1. **Bất cập trong khâu chấm công:**
   - Nhân viên có thể đưa thẻ từ cho đồng nghiệp quẹt hộ.
   - Máy vân tay thường không nhận diện được khi tay người lao động bị ướt, bám bụi hoặc mờ vân tay, làm hàng chờ trước cửa bị dồn ứ vào giờ cao điểm.
   - Dữ liệu lưu rời rạc trên từng máy chấm công nên cuối tháng bộ phận nhân sự phải cắm USB tải thủ công và lọc lại các lượt quẹt trùng rất mất thời gian.

2. **Lỗ hổng ở các máy nhận diện khuôn mặt 2D giá rẻ:**
   - Nhiều máy chấm công khuôn mặt thông thường chỉ chụp một tấm ảnh phẳng rồi so sánh độ giống nhau, hoàn toàn không kiểm tra xem người đứng trước ống kính có phải người thật đang sống hay không (Liveness Detection).
   - Vì vậy, kẻ gian chỉ cần đưa ảnh chân dung in màu hoặc bật đoạn video quay sẵn trên màn hình điện thoại là đánh lừa được máy chấm công.

![Hình 1.3. Kịch bản tấn công giả mạo 2D đối với máy chấm công khuôn mặt thiếu cơ chế kiểm tra độ sống.](images/hinh1_2_tan_cong_gia_mao_2d.png)

3. **Rủi ro tính sai lương khi chính sách năm 2026 thay đổi:**
   - Năm 2026 áp dụng nhiều quy định mới từ Luật Thuế TNCN số 109/2025/QH15, Luật Bảo hiểm xã hội 2024 và Nghị quyết 110/2025/UBTVQH15 [3, 5, 6].
   - Biểu thuế TNCN rút gọn còn 5 bậc: đến 10 triệu đồng đóng 5%; từ 10 đến 30 triệu đóng 10%; từ 30 đến 60 triệu đóng 20%; từ 60 đến 100 triệu đóng 30%; trên 100 triệu đóng 35%. Mức giảm trừ gia cảnh tăng lên 15,5 triệu đồng/tháng cho bản thân và 6,2 triệu đồng/tháng cho mỗi người phụ thuộc [6].
   - Đặc biệt, trong năm 2026 có hai giai đoạn áp dụng mức trần khác nhau:
     + *Từ 01/01/2026 đến 30/06/2026:* Trần đóng BHXH/BHYT tối đa là 46.800.000 đồng/tháng; mức tiền ăn ca được miễn thuế là 730.000 đồng/tháng.
     + *Từ 01/07/2026 trở đi:* Trần đóng BHXH/BHYT tăng lên 50.600.000 đồng/tháng; mức tiền ăn ca miễn thuế tăng lên 1.200.000 đồng/tháng.
     + *Tiền làm thêm giờ (OT):* Toàn bộ tiền OT hợp lệ nằm trong giới hạn của Điều 98 Bộ luật Lao động 2019 (tối đa 4 giờ/ngày, 40 giờ/tháng, 200 giờ/năm) đều được miễn thuế TNCN; chỉ phần vượt hạn mức mới phải đóng thuế [3].
   - Nếu kế toán dùng file Excel với hàng chục cột công thức lồng nhau, việc đổi mức trần giữa năm rất dễ bị nhầm công thức và kéo theo khiếu nại tiền lương.

4. **Yêu cầu bảo vệ dữ liệu cá nhân theo Luật 91/2025/QH15:**
   - Luật Bảo vệ dữ liệu cá nhân có hiệu lực từ 01/01/2026 xếp ảnh khuôn mặt và thông tin lương thưởng vào nhóm dữ liệu cá nhân nhạy cảm [4]. Lưu ảnh mặt gốc của nhân viên trên máy chủ hoặc gửi file bảng lương qua các nhóm chat công cộng đều tiềm ẩn nguy cơ rò rỉ thông tin và bị xử phạt hành chính.

---

### 1.1.3. Xu hướng ứng dụng công nghệ và trí tuệ nhân tạo trong HRM
Để khắc phục các khó khăn trên, phần mềm nhân sự thế hệ mới kết hợp xử lý thời gian thực ngay tại trình duyệt và dùng AI theo ba hướng chính:

1. **Kiểm tra người thật ngay tại thiết bị Kiosk:** Sử dụng thư viện thị giác máy tính chạy trực tiếp trên trình duyệt (nhờ công nghệ WebAssembly) để đo độ mở mí mắt, cử động miệng và hướng quay đầu theo yêu cầu ngẫu nhiên trước khi cho phép điểm danh [8]. Nhờ đó không cần mua phần cứng đắt tiền mà vẫn ngăn được ảnh in và video giả mạo.
2. **Trợ lý ảo tra cứu nội bộ nhưng không lộ dữ liệu lương:** Khi nhân viên hỏi thông tin bằng tiếng Việt tự nhiên, mô hình ngôn ngữ lớn (LLM) như Google Gemini sẽ phân tích câu hỏi để chọn đúng chức năng cần chạy (`Function Calling`) [9]. Sau bước này, máy chủ nội bộ tự tra cứu cơ sở dữ liệu và lắp số liệu vào mẫu câu trả lời có sẵn mà không gửi số tiền lương ra ngoài đám mây [4].
3. **Dự báo nghỉ việc bằng học máy dựa trên dữ liệu công việc:** Thay vì đánh giá cảm tính, mô hình học máy dùng các con số khách quan (giờ OT, thu nhập, số năm gắn bó, khoảng cách đi làm) từ tập dữ liệu chuẩn IBM HR Attrition [11], đồng thời bỏ qua tuổi tác, giới tính hay hôn nhân để bảo đảm công bằng [3, 10].

---

## 1.2. NỀN TẢNG CÔNG NGHỆ

### 1.2.1. Nền tảng phát triển giao diện ReactJS và TypeScript

#### a. Thư viện ReactJS
ReactJS là thư viện JavaScript phổ biến dùng để xây dựng giao diện web [14]. React chia màn hình thành từng khối nhỏ độc lập (Component) như thanh menu, thẻ thống kê, bảng danh sách để dễ viết lại và bảo trì. Thay vì vẽ lại toàn bộ trang web mỗi khi dữ liệu thay đổi, React dùng Cây DOM ảo (Virtual DOM) để so sánh phần nào vừa đổi và chỉ cập nhật đúng chỗ đó trên trình duyệt [14]. Cách làm này giúp bảng chấm công hàng trăm dòng hay khung hình camera Kiosk giữ được độ mượt 60 khung hình/giây.

![Hình 1.4. Cơ chế cập nhật giao diện thông qua Cây DOM ảo và thuật toán Diffing trong ReactJS.](images/hinh1_3_react_virtual_dom.png)

#### b. Ngôn ngữ TypeScript
TypeScript là phiên bản nâng cấp của JavaScript có bổ sung bước kiểm tra kiểu dữ liệu ngay lúc viết code [14]. Nhờ quy định rõ cấu trúc của từng gói dữ liệu (như phiếu lương `IPayslipSummary` hay kết quả đo Kiosk `IFaceBenchmarkMetrics`), lập trình viên phát hiện được ngay lỗi gõ nhầm tên trường hoặc thiếu dữ liệu trước khi chạy thử trên trình duyệt.

![Hình 1.5. Hệ thống kiểu tĩnh TypeScript và cơ chế bảo đảm an toàn dữ liệu Props và State trong ReactJS. (Nguồn: Mã nguồn frontend PeopleInsight AI)](images/hinh1_10_typescript_react_typesystem.png)

---

### 1.2.2. Kiến trúc REST API và nền tảng Node.js / Express 5

#### a. Môi trường thực thi Node.js
Node.js giúp chạy mã JavaScript ở phía máy chủ dựa trên nhân V8 tốc độ cao của Google [13]. Nhờ cơ chế vòng lặp sự kiện (Event Loop) và xử lý vào/ra không chặn (Non-blocking I/O), khi có một yêu cầu đang chờ đọc dữ liệu từ MongoDB, máy chủ vẫn tiếp tục tiếp nhận yêu cầu của những người khác mà không bị đứng đợi [13]. Điều này rất phù hợp vào giờ cao điểm buổi sáng khi nhiều nhân viên cùng mở điện thoại và đứng trước Kiosk chấm công cùng lúc.

![Hình 1.6. Sơ đồ kiến trúc Vòng lặp sự kiện (Event Loop) và cơ chế bất đồng bộ từ tài liệu kỹ thuật Node.js. (Nguồn: Node.js Documentation [13])](images/official_event_loop.png)

#### b. Khung ứng dụng Express phiên bản 5
Express là thư viện máy chủ gọn nhẹ hàng đầu của Node.js [13]. Phiên bản Express 5 hỗ trợ bắt lỗi tự động cho các hàm bất đồng bộ, giảm thiểu tình trạng sót lỗi làm sập máy chủ. Mọi yêu cầu gửi lên đều đi qua chuỗi các bộ lọc trung gian (Middleware): kiểm tra bảo mật tiêu đề (Helmet), giới hạn số lượt gọi tránh tấn công, kiểm tra dữ liệu hợp lệ bằng thư viện Zod và xác thực người dùng trước khi xử lý.

![Hình 1.7. Sơ đồ hoạt động của hàm Middleware Function trong Express.js. (Nguồn: Express.js Official Documentation [13])](images/official_express_middleware.png)

#### c. Chuẩn REST API và Cơ chế tách biệt dữ liệu nhiều công ty
Hệ thống giao tiếp giữa máy khách và máy chủ theo chuẩn REST API qua dữ liệu JSON:
- Các thao tác đọc, thêm, sửa, xóa dùng đúng các phương thức `GET`, `POST`, `PUT`/`PATCH`, `DELETE` và trả về mã trạng thái chuẩn (`200`, `201`, `400`, `401`, `403`, `409`...).
- Đăng nhập bằng cặp mã phiên bảo mật: **Access Token** sống ngắn hạn (15 phút) và **Refresh Token** sống dài hơn (7 ngày) cất an toàn trong cookie `HttpOnly` để tránh bị mã độc trình duyệt đọc trộm.
- **Cô lập dữ liệu nhiều công ty (Multi-tenancy):** Hệ thống sử dụng `AsyncLocalStorage` của Node.js để nhớ mã công ty (`companyId`) của người đang thao tác trong suốt quá trình xử lý yêu cầu. Nhờ plugin gắn sẵn trên tầng dữ liệu, mọi câu lệnh tìm kiếm hay lưu trữ đều tự động khóa chặt theo `companyId` đó, bảo đảm nhân viên công ty A không bao giờ xem nhầm hoặc sửa được dữ liệu của công ty B.

![Hình 1.8. Chuỗi Middleware Pipeline phân tầng và cơ chế cách ly đa công ty an toàn trong Express 5. (Nguồn: Mã nguồn backend PeopleInsight AI)](images/hinh1_9_rest_api_express_pipeline.png)

---

### 1.2.3. Hệ quản trị cơ sở dữ liệu NoSQL MongoDB

#### a. Hệ quản trị cơ sở dữ liệu MongoDB
MongoDB lưu trữ dữ liệu dưới dạng các tài liệu JSON (BSON) linh hoạt [12]. Thay vì phải tách thông tin của một nhân viên ra nhiều bảng rồi ghép lại phức tạp như cơ sở dữ liệu truyền thống, MongoDB cho phép gộp các thông tin đi kèm (như danh sách hợp đồng `contracts[]`, quỹ ngày phép `leaveBalance`, các phiên đăng nhập `refreshTokens[]`) nằm gọn ngay trong hồ sơ nhân viên [12]. Cách tổ chức này giúp đọc hồ sơ nhanh hơn hẳn và dễ mở rộng về sau.

#### b. Thư viện Mongoose ODM và Thiết kế 11 Collections
Hệ thống dùng Mongoose làm lớp cầu nối giúp kiểm soát đúng kiểu dữ liệu, bắt buộc điền trường quan trọng và hỗ trợ cập nhật nguyên tử (cập nhật trọn vẹn một lượt, lỗi thì hủy toàn bộ để không lệch số liệu). Cơ sở dữ liệu được quy hoạch gọn trong đúng **11 bảng tài liệu (Collections)** như Bảng 1.1:

![Hình 1.9. Mô hình dữ liệu tài liệu BSON và cấu trúc nhúng Embedded Subdocuments trong MongoDB. (Nguồn: Thiết kế kiến trúc CSDL PeopleInsight AI [12])](images/hinh1_8_mongodb_document_model.png)

Bảng 1.1. Danh mục 11 Collections trong hệ thống PeopleInsight AI.
| STT | Tên Collection | Mục đích lưu trữ và Thiết kế dữ liệu |
| :---: | :--- | :--- |
| 1 | `companies` | Cấu hình công ty: điểm GPS văn phòng, ca làm việc, mã thiết bị Kiosk, chính sách thuế, bảo hiểm và ngày nghỉ lễ. |
| 2 | `users` | Hồ sơ nhân sự: thông tin cá nhân, chức vụ, hợp đồng `contracts[]`, quỹ phép `leaveBalance`, cấu hình lương `salaryConfig`, phiên đăng nhập `refreshTokens[]` (các trường nhạy cảm mặc định bị ẩn khi truy vấn). |
| 3 | `faceTemplates` | Lưu chuỗi số đặc trưng khuôn mặt 128 chiều đã mã hóa; tách riêng khỏi `users` để xóa ngay khi nhân viên rút đồng ý hoặc nghỉ việc. |
| 4 | `departments` | Cây cơ cấu phòng ban 2 cấp gắn với người phụ trách `managerId`. |
| 5 | `attendanceLogs` | Nhật ký chấm công từng ngày (phương thức Face, GPS, QR, mã thiết bị và tọa độ). |
| 6 | `leaveRequests` | Đơn xin nghỉ phép, nghỉ ốm, làm thêm giờ, WFH và giải trình quên chấm công theo luồng duyệt 2 cấp. |
| 7 | `payrolls` | Bảng lương hàng tháng kèm bản sao tham số lúc tính và dấu chốt khóa kỳ (`periodLockedAt`). |
| 8 | `notifications` | Danh sách thông báo gửi thời gian thực và trạng thái đã đọc. |
| 9 | `auditLogs` | Sổ ghi nhật ký kiểm toán các thao tác nhạy cảm: xem lương, sửa quyền, chấm công Kiosk, gọi công cụ AI. |
| 10 | `policyChunks` | Các đoạn văn bản nội quy công ty đã cắt nhỏ kèm vector để AI tìm kiếm (tính năng mở rộng P1). |
| 11 | `jobPostings` | Tin tuyển dụng và danh sách hồ sơ ứng viên kèm điểm chấm CV của AI (tính năng mở rộng P1). |

---

### 1.2.4. Nền tảng Trí tuệ nhân tạo (MediaPipe, Google Gemini, Scikit-learn)

#### a. Thị giác máy tính Google MediaPipe và Nhận diện khuôn mặt
Phân hệ chấm công khuôn mặt kết hợp hai công nghệ xử lý hình ảnh:
- **Kiểm tra người thật bằng Google MediaPipe Face Landmarker:** Mô hình này bám vết 468 điểm mốc 3D trên khuôn mặt và đo 52 biểu cảm cơ mặt ngay trên trình duyệt với tốc độ hơn 50 khung hình/giây [8].

![Hình 1.10. Lưới 468 điểm mốc không gian 3 chiều và các chỉ số hình học khuôn mặt từ Google AI Edge. (Nguồn: Google MediaPipe Documentation [8])](images/official_mediapipe_keypoints.png)

Dựa vào vị trí các điểm mốc, hệ thống tính ba thông số sinh học:
  + **Độ mở mí mắt (EAR):** Tính tỷ lệ chiều cao khe mắt so với chiều rộng khóe mắt; dưới `0.2` là đang nhắm mắt, trên `0.35` là mở mắt bình thường.
  $$EAR = \frac{|p_{159} - p_{145}| + |p_{158} - p_{153}|}{2 \times |p_{33} - p_{133}|}$$
  + **Độ mở miệng (MAR):** Tính tỷ lệ khoảng cách hai môi so với khóe miệng:
  $$MAR = \frac{|p_{13} - p_{14}|}{|p_{61} - p_{291}|}$$
  + **Góc quay đầu (Yaw, Pitch, Roll):** Đọc từ ma trận xoay không gian 4×4 để xác định người dùng có thực sự quay đầu sang trái hoặc phải ít nhất 25° khi thực hiện thử thách ngẫu nhiên hay không, từ đó loại bỏ ảnh in và video giả mạo [8].

![Hình 1.11. Ảnh chụp thực nghiệm nhận diện và bám vết điểm mốc khuôn mặt thời gian thực qua webcam tại Kiosk. (Nguồn: Engine @vladmandic/face-api)](images/screenshot-webcam.png)

- **Nhận diện danh tính bằng vector 128 chiều:** Khi người thật vượt qua bước kiểm tra, mạng nơ-ron MobileNet rút trích khuôn mặt thành một dãy gồm 128 con số (`Float32Array`). Máy chủ so sánh dãy số này với dữ liệu mẫu của công ty bằng khoảng cách Euclid (`d_E <= 0.60`) và Cosine (`d_C <= 0.35`) trong chưa tới 45 mili-giây.

![Hình 1.12. Biểu đồ phân bố khoảng cách Euclid thực nghiệm từ 40 lượt đo và hiệu năng thời gian thực tại Kiosk. (Nguồn: Nhật ký đo thực nghiệm trials.csv của đề tài)](images/hinh1_5_faceid_benchmark_margin.png)

Thử nghiệm thực tế với 40 lượt đo trên 10 người cho thấy: khoảng cách giữa ảnh cùng một người nằm trong đoạn `0.290 – 0.535` (trung bình `0.404`), còn giữa hai người khác nhau là `0.760 – 1.084` (trung bình `0.885`). Khoảng cách an toàn tách biệt hai nhóm đạt `Δ = 0.225`, cho thấy ngưỡng `0.60` phân biệt rõ người thật và người lạ. Tốc độ trung bình đạt `54.5 FPS` với độ trễ `42.8 ms`.

#### b. Mô hình Google Gemini và Cơ chế Gọi hàm (Function Calling)
Hệ thống dùng bộ công cụ `@google/genai` kết nối với Google Gemini để hiểu tiếng Việt tự nhiên [9]. Để AI không tự bịa ra số liệu lương hay ngày phép, hệ thống bật chế độ bắt buộc chọn công cụ (`mode: 'ANY'`) đi kèm bộ kiểm tra tham số chặt chẽ bằng Zod.

Khi nhân viên hỏi *"Tháng 10 lương của tôi bao nhiêu?"*, Gemini chỉ làm nhiệm vụ dịch câu nói đó thành tên hàm và tháng năm (`functionCall: get_payslip(10, 2026)`). Ngay lập tức, máy chủ ngắt kết nối với Gemini, tự kiểm tra quyền của người hỏi, tự đọc số liệu từ MongoDB rồi điền vào mẫu văn bản Markdown trả về cho người dùng. Dữ liệu lương và bảo hiểm hoàn toàn không rời khỏi máy chủ [4].

![Hình 1.13. Luồng xử lý câu hỏi của trợ lý ảo HR Chatbot có cơ chế bảo vệ dữ liệu tài chính theo Phương án A.](images/hinh1_6_chatbot_gemini_flow.png)

#### c. Thư viện Học máy Scikit-learn
Scikit-learn là thư viện học máy phổ biến trên Python dùng để phân tích dữ liệu và huấn luyện mô hình dự đoán [10].

![Hình 1.14. So sánh ranh giới phân loại của các thuật toán Học máy từ tài liệu Scikit-learn. (Nguồn: Scikit-learn Documentation [10])](images/official_scikit_learn_classifiers.png)

Để dự báo nhân viên có nguy cơ nghỉ việc, hệ thống huấn luyện mô hình trên tập dữ liệu 1.470 nhân viên của IBM HR Attrition [11] với hai nguyên tắc:
- **Chỉ dùng 6 chỉ số công việc khách quan:** Số giờ làm thêm trong tháng (`OverTime`), số năm làm tại công ty (`YearsAtCompany`), tổng số năm kinh nghiệm (`TotalWorkingYears`), thu nhập hàng tháng (`MonthlyIncome`), số công ty từng làm (`NumCompaniesWorked`) và khoảng cách từ nhà đến công ty (`DistanceFromHome`) [11]. Các yếu tố nhạy cảm như giới tính, tuổi hay tình trạng hôn nhân bị loại bỏ hoàn toàn [3, 10].
- **Đánh giá và tích hợp:** Sau khi so sánh Hồi quy Logistic (Logistic Regression) và Rừng ngẫu nhiên (Random Forest), mô hình tốt nhất được xuất sang tệp trọng số gọn nhẹ để chạy trực tiếp trong Node.js.

![Hình 1.15. Đường cong ROC và ma trận nhầm lẫn của mô hình học máy Scikit-learn dự báo nguy cơ thôi việc. (Nguồn: Kết quả thực nghiệm đề tài trên tập dữ liệu IBM)](images/hinh1_7_scikit_learn_roc_auc.png)

Kết quả kiểm thử cho thấy Hồi quy Logistic đạt chỉ số phân loại tổng thể AUC-ROC cao nhất (**71.60%**), nhỉnh hơn Rừng ngẫu nhiên (**71.01%**) và quy tắc tĩnh (**68.43%**). Đáng chú ý, tỷ lệ bắt đúng người sắp nghỉ việc (Recall) đạt **42.55%** (gần gấp đôi Rừng ngẫu nhiên ở mức 23.40%). Nhờ bản chất mô hình tuyến tính dễ giải thích, hệ thống có thể chỉ rõ luôn Top 3 nguyên nhân khiến một nhân viên có điểm rủi ro cao (như OT nhiều hoặc đi làm quá xa) với thời gian tính dưới `0.005 ms` mỗi người.

---

## TỔNG KẾT CHƯƠNG 1
Chương 1 đã nêu rõ các bất cập phổ biến trong quản lý nhân sự truyền thống gồm chấm công dễ gian lận, tính lương dễ sai lệch khi luật năm 2026 thay đổi và rủi ro lộ dữ liệu cá nhân. Đồng thời, chương đã trình bày ngắn gọn vai trò của các công nghệ được lựa chọn gồm ReactJS/TypeScript [14], Node.js/Express 5 [13], MongoDB 11 collections [12], MediaPipe [8], Google Gemini [9] và Scikit-learn [10, 11] làm nền tảng cho giai đoạn khảo sát và phân tích trong Chương 2.
