# Kiểm tra hệ thống và bản BAN_NOP ngày 20/12/2026

## Kết quả mới nhất

Đã kiểm tra lại bản BAN_NOP ở thư mục gốc, tạo bản DOI_CHIEU_PL05 và cập nhật hướng dẫn Word. Phần bên dưới có lưu ghi chú về bản WordFix cũ. Những nhận xét về lỗi liên kết, nội dung và khả năng mở Word của WordFix chỉ áp dụng cho lần kiểm tra trước.

| Phần kiểm tra | Kết quả | Phạm vi |
|---|---|---|
| Máy chủ | 29 bộ, 300 kiểm thử đạt | Xác thực, phân quyền, hồ sơ, QR, GPS, Kiosk, đăng ký khuôn mặt, lương, nghỉ phép, tuyển dụng, chatbot, nội dung, thông báo và các tác vụ định kỳ trong bộ kiểm thử |
| Giao diện | TypeScript và Vite build thành công | Vite phục vụ các đường dẫn /, /careers, /kiosk và App.tsx. Khi mở từ thư mục gốc trong phiên thử có cảnh báo cấu hình content của Tailwind. Chưa xác nhận hiển thị mọi trang bằng trình duyệt |
| Kết nối | Qua proxy Vite cục bộ đến Express, health trả 200, đăng nhập thiếu trường trả 400, năm API cần xác thực trả 401 khi thiếu quyền | Dùng cổng kiểm thử. Chưa gọi cơ sở dữ liệu, email hay Gemini production. Phiên cục bộ báo nạp 0 khóa Gemini |
| Kiosk | Trang giới hạn CEO và HR_MANAGER, API xác thực thiết bị. Lượt ghi công sử dụng POST /api/kiosk/check-in | AUTO có thể ghi ra sớm khi nhận diện lại trong ngày. Bản ghi đã hoàn tất có thể trả 409. Cần thêm kiểm tra khung giờ nếu yêu cầu chỉ ghi ra cuối ca |
| Tuyển dụng | Tỷ lệ dựa theo cụm từ kỹ năng. Đọc tối đa 100.000 ký tự trích từ CV cùng trường ứng viên nhập | Cần kiểm tra thư mời thực nhận và khả năng tải lại CV sau triển khai |
| Tài liệu | Đã đối chiếu nội dung bảng UC_01, mô tả kiểm tra thụ động, hình mô phỏng, danh mục và thống kê kiểm thử | Hai CSV trùng nhau. Script sinh mẫu có hạt giống cố định. Các số liệu sinh từ script không đo tỷ lệ nhận nhầm người thật của webcam |

## Hồ sơ lần trước với WordFix

Ngày rà soát: 20/12/2026  
Phạm vi: mã nguồn hiện có trong repository; DOCX WordFix tại Downloads do người dùng nêu; mẫu PL05 tại Downloads. Đây là đối chiếu tĩnh mã, cấu trúc OOXML và test/build. Không có kết nối tới MongoDB/Resend/Gemini production và Word COM không khởi chạy được trong phiên Windows này, nên không thể xác nhận dữ liệu thật, email thật hay cách phân trang sau khi Word render.

## 1. Kết quả kiểm tra kỹ thuật

- Backend: `npm run test:backend -- --runInBand` — 29/29 test suite, 300/300 test qua.
- Frontend: `npm run build` — TypeScript và Vite build thành công. Asset ONNX Runtime WASM được Vite phát ra ở `dist/assets`, không còn lỗi import trực tiếp `.mjs` từ thư mục `public`.
- Điều này xác nhận build và các test hiện có qua; **không chứng minh** SMTP/Resend, Gemini, camera/webcam ở máy kiosk, quyền DNS, cơ sở dữ liệu production hay luồng thật nhiều người đã được kiểm thử đầu-cuối.
- API được mount trong `backend/src/app.js`; frontend dùng các module `frontend/src/api`. Cần deploy cùng base URL, CORS, JWT/cookie và biến môi trường tương ứng. Tệp `.env` đang dùng cho local không tự được đồng bộ lên Render/Vercel.

## 2. Luồng dữ liệu và chức năng theo mã đang có

| Nghiệp vụ | Luồng ngắn | Nơi lưu / giới hạn |
|---|---|---|
| Tài khoản, hồ sơ, mật khẩu | React page → `frontend/src/api` → auth/user route → controller → service → Mongoose | MongoDB `users`; mật khẩu băm, không lưu mật khẩu rõ. Token reset chỉ lưu hash/thời hạn trong user; email đi qua `backend/src/services/emailService.js`. |
| Công ty, ca, địa điểm, nội dung CMS | Settings/CMS → company API → `companyService.js` | MongoDB `companies.settings`: ca, geofence, kiosk device, chính sách, Careers/news, Employee Hub, bài học/survey. |
| Phòng ban | `DepartmentsPage` → departments API → department service | MongoDB `departments`. |
| FaceID | HR/CEO mở đăng ký; frontend face-api chụp 3–5 descriptor 128 chiều; backend kiểm tra trùng; yêu cầu có thể nằm chờ duyệt; HR/CEO phê duyệt mới thay mẫu đang dùng | MongoDB `faceTemplates`, payload AES-256-GCM. Model vẫn khai báo trường `descriptors` cũ tương thích; không được nói chắc chắn dữ liệu mọi bản cũ đã mã hóa nếu chưa kiểm tra DB. Camera frames không được lưu trong attendance log. |
| Kiosk chấm công | `KioskPage.tsx` → face-api 128D → identify API → nếu đã nhận diện thì PAD thụ động MiniFASNet 2 model → nonce/descriptor API → `kioskAttendanceService.js` kiểm tra lại danh tính, continuity, ca và ghi log | MongoDB `attendanceLogs`: giờ vào/ra, trạng thái, thiết bị, vị trí kiosk. PAD chạy tại browser, không phải MediaPipe. Chưa có căn cứ “chống được 100% mọi ảnh/video”. |
| Tự động vào/ra | Chưa có log hôm nay → CHECK_IN; log có giờ vào, chưa có giờ ra → lần nhận diện sau CHECK_OUT; đã có giờ ra → conflict | `attendanceTransition.js` ngăn ghi đè log đã hoàn tất. Nhân viên rời camera không tự kết thúc ca; cần được nhận diện lần nữa lúc tan ca. Hiện 1 log/ngày/người; đây không phải chấm hiện diện lặp lại liên tục. |
| GPS | Browser lấy tọa độ → attendance API → service kiểm sai số/vùng → ghi công | MongoDB `attendanceLogs.location`. GPS phụ thuộc HTTPS, permission và cài đặt location Company; test endpoint không chứng minh độ chính xác thiết bị thật. |
| Đơn nghỉ/OT/WFH/quên công | Employee tạo → Manager duyệt cấp 1 → HR/CEO cấp cuối; file đính kèm tải lên | Nội dung/approval ở `leaveRequests`, số dư phép trong `users`; file local `uploads/documents` nên phải tính đến ổ đĩa ephemeral của host. |
| Lương | `PayrollPage` → payroll API → tổng hợp attendance/leave + chính sách Company/User → calc → snapshot | MongoDB `payrolls`. Code có tham số lấy từ Company nhưng còn công thức/hệ số hard-code và default công chuẩn khi thiếu log. Không tuyên bố “chuẩn luật/đúng tuyệt đối” trước khi kế toán đối soát chính sách + test cases thực tế. |
| Tuyển dụng công khai | `/careers` gọi public jobs/content; CMS lưu nội dung được publish trong `companies.settings.careerContent`; `/newsroom` đọc bài đã xuất bản | Job và `candidates[]` nhúng trong MongoDB `jobPostings`; CV upload nằm ở `uploads/cvs` local disk. Nhiều instance cần kho file bền vững/chia sẻ. Ứng viên portal dùng token/OTP lưu hash/thời hạn trong hồ sơ. |
| Sàng lọc CV | Parser PDF/DOCX → smart-fill trích trường → so từ khóa kỹ năng → HR xem và quyết định | Điểm phù hợp là keyword match, không phải đánh giá năng lực/kinh nghiệm bằng mô hình CV AI; không tự tuyển/loại ứng viên. Không khẳng định ứng viên được mời tự động nếu không thấy request/route tương ứng cấu hình email. |
| Chat HR AI | ChatWidget gửi câu hỏi + tối đa 3 câu lịch sử tới backend; Gemini nhận nội dung để chọn tool; backend tự truy vấn nghiệp vụ bằng quyền hiện tại rồi render template | Lịch sử UI lưu `localStorage` theo user trên trình duyệt, phiên đang chọn `sessionStorage`; không thấy collection hội thoại bền vững. Câu hỏi/lịch sử được gửi ra Gemini; kết quả dữ liệu DB có thể được render ở server, nhưng không thể kết luận “PII tuyệt đối không rời hệ thống” vì input người dùng đi tới nhà cung cấp AI. Cache trong RAM và audit không thay thế lịch sử hội thoại. |
| AI tài liệu | Browser upload → backend trích xuất → có consent mới gửi phần văn bản tới Gemini | File phân tích trong RAM, không phải kho tài liệu persistent. Không đưa tài liệu bí mật/PII thật vào nếu chưa có phê duyệt xử lý bên thứ ba. |
| Dự báo nghỉ việc | Analytics API → `attritionPredictorService.js` dùng trọng số Logistic Regression được mã hóa trong source và dữ liệu User/Attendance | Kết quả cache RAM ngắn; không có collection dự báo riêng. Trọng số IBM chưa được hiệu chuẩn theo doanh nghiệp; chỉ tham khảo, không dùng tự động quyết định nhân sự. |
| Ảnh | Avatar: Cloudinary nếu cấu hình; fallback Data URI trong User. Ảnh Careers: Cloudinary hoặc `uploads/career-assets`. | Không phải mọi ảnh đều nằm Cloudinary. Local uploads có rủi ro mất khi nền tảng xóa container/redeploy. Ảnh camera FaceID không lưu như ảnh chấm công. |

## 3. Các điểm cần sửa trong DOCX trước khi nộp

Đã đọc XML của `2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_BanDeHieu_DaSuaLoi_WordFix.docx` và mẫu `PL05 5.Mẫu_ĐATN_v2.0 (1).docx`.

### Sai lệch nội dung cần xử lý

1. Báo cáo còn câu “Kiosk dùng face-api… yêu cầu chớp mắt” ở phần tóm tắt, nhưng code hiện có thêm PAD MiniFASNet thụ động. Chỉnh thành luồng face-api nhận diện + PAD thụ động, giải thích rõ `identify → PAD → ghi công`.
2. Hình 1.10 và phần công nghệ mô tả MediaPipe/468 landmarks như phần triển khai. Thực tế kiosk không import MediaPipe; đây chỉ có thể là hình nền tham khảo, phải ghi nhãn tham khảo và không trình bày như code đã dùng.
3. Hình 1.12 ghi 40 lượt/10 người, trong khi repository có hai bản `trials.csv` giống hệt nhau (SHA-256 trùng), mỗi file 146 dòng. CSV có 18 mã cá nhân, 36 genuine, 30 người khác danh tính và 80 lượt tấn công; phần đếm này khớp mô tả trong `docs/report/faceid-round1-evaluation.md`, nên không được nói bộ CSV hoàn toàn không tồn tại hoặc số lượng 146/18 tự thân sai. Tuy nhiên, latency trong CSV có p50 37 ms, p95 52 ms (mean 38 ms), khác báo cáo thí nghiệm ghi 41.2/56.4 ms; phải xác định nguồn phép đo trước khi giữ số. CSV còn ghi bốn challenge chủ động (chớp mắt/quay đầu/mở hàm), trong khi kiosk hiện tại dùng PAD thụ động MiniFASNet; dữ liệu cũ không chứng minh hiệu quả pipeline hiện hành. Cần sửa chú thích Hình 1.12 cho khớp nguồn thực, giải trình chênh lệch latency, ghi rõ phiên bản/method, và không suy rộng kết quả cũ thành cam kết chống giả mạo của PAD hiện nay.
4. Hai caption `Bảng 2.3` bị lặp; `Hình 2.7` bị dính hai phiên bản tiêu đề trong cùng đoạn. Cần giữ một caption cho mỗi số, cập nhật danh mục bảng/hình và số trang.
5. Báo cáo mô tả AI sàng lọc CV tính kinh nghiệm/điểm AI; code hiện tại chủ yếu so từ khóa. Sửa các đoạn UC/luồng/đánh giá để nói keyword match sơ bộ, HR quyết định.
6. Các phát biểu “triệt tiêu 100% hallucination/PII”, “không lộ dữ liệu”, “100% IDOR”, “chặn 100% giả mạo”, “khớp luật 100%”, “130/130 câu hỏi” và “AUC 71.60%” cần bỏ hoặc kèm artefact thí nghiệm có thể tái lập. Chúng không thể suy ra chỉ từ mã/test suite hiện có; API chat còn gửi câu hỏi và lịch sử ngắn tới Gemini.
7. Sơ đồ/đoạn kiến trúc payroll ghi không hard-code nhưng `backend/src/services/payroll/calc.js` còn công thức/hệ số hard-code. Diễn đạt là tham số cấu hình + phần quy tắc được cài trong code.
8. Đồ án nhắc Nghị quyết 110/2025/UBTVQH15 ở tài liệu tham khảo nhưng hyperlink [6] hiện trỏ về trang chủ chung `thuvienphapluat.vn`. Cần gắn link đúng văn bản chính thức; thêm link trực tiếp Luật 91/2025/QH15 nếu nội dung viện dẫn Luật này. Bộ luật Lao động có thể trỏ văn bản hợp nhất hiện hành/nguồn chính thức, không chỉ văn bản cũ.
9. Một số số liệu/mốc chính sách 2026 trong báo cáo cần rà lại từng claim với văn bản áp dụng ngày nộp; riêng Nghị quyết 110/2025/UBTVQH15 là điều chỉnh giảm trừ gia cảnh, không tự chứng minh biểu thuế 5 bậc, mức OT được miễn thuế hay các mốc 1/7 nêu trong báo cáo.
10. Tài liệu [14] React `Preserving and Resetting State` nói về state theo vị trí component trong render tree, không phải “Virtual DOM/diffing” như diễn giải tại nội dung. Sửa diễn giải hoặc đổi nguồn.

### Định dạng và hình/bảng

- Cả mẫu và báo cáo khai báo khổ A4; lề trong `sectPr` đều top/bottom/right 1134 twips (~2 cm), trái 1701 twips (~3 cm), header/footer 567 twips (~1 cm). Đây gần với thông số lề mẫu trong tài liệu quy định.
- Font mặc định cả hai là Times New Roman 13 pt. Báo cáo có run trực tiếp 12, 14, 15, 16, 18, 25, 28 pt; cỡ lớn có thể đúng với tiêu đề nhưng cỡ 12 pt trong bảng/nội dung cần rà lại, không áp 13 pt máy móc cho tiêu đề.
- Mẫu PL05 có default spacing riêng; file `docs/QUY_DINH_TRINH_BAY_NTU.md` là tài liệu hướng dẫn do repository giữ, không tự chứng minh đó là mọi quy định chính thức trong file mẫu. Cần so style từng loại đoạn với PL05.
- Báo cáo có 43 mục media nhưng chỉ kiểm đếm cấu trúc XML; chưa thể nhìn từng ảnh, chữ trong ảnh, vị trí/cắt trang hoặc đảm bảo bảng/hình khớp với UI triển khai do Word không mở/render được ở môi trường kiểm tra này. Các hình 4.x cần đối chiếu ảnh chụp mới từ chính phiên bản đang chạy.
- Báo cáo WordFix có lỗi hiển thị chữ rời rạc ở một số dòng bìa trong ảnh Word người dùng gửi (ví dụ tên giảng viên/sinh viên bị phân tán thành nhiều khoảng trắng). Cần sửa bảng/tab/đoạn bìa, không chỉ font.

## 4. Link tham khảo đã rà qua metadata và nội dung

- [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 — Cổng văn bản Chính phủ](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160&typegroup=): ngày hiệu lực được ghi 01/01/2026.
- [Bộ luật Lao động — bản hợp nhất 18/VBHN-VPQH năm 2026](https://vanban.chinhphu.vn/?docid=217002&pageid=27160): dùng nguồn hợp nhất mới hơn cho nội dung hiện hành.
- [Nghị quyết 110/2025/UBTVQH15 — bản PDF](https://cdn.thuvienphapluat.vn/uploads/khoinghiep/2025/11/08/nq-110.pdf): link hiện tại của báo cáo [6] chưa trỏ tới đây.
- [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker): trang tồn tại và mô tả landmark/blendshape; chỉ dùng làm tài liệu nền nếu báo cáo nói rõ hệ thống không dùng MediaPipe.
- [Gemini function calling](https://ai.google.dev/gemini-api/docs/function-calling): tài liệu nhà cung cấp; không phải bằng chứng Gemini không nhận input, cũng không chứng minh chatbot không thể sai.
- [React preserving/resetting state](https://react.dev/learn/preserving-and-resetting-state): tồn tại; nội dung nói về React state, không nói về thuật toán diffing như câu hiện tại trong báo cáo.

Các URL [1], [5], [6] hiện thiếu đích dẫn cụ thể hoặc không đủ cụ thể trong Word; những link cụ thể trích ở trên chưa thay thế việc kiểm tra từng trang trong Word trực tiếp. Cần mở thử từ bản nộp và kiểm tra ngày truy cập/cơ quan ban hành.

## 5. Việc chưa thể xác nhận từ workspace

- Không có credential production để gọi DB thật, email thật, Gemini thật hay test nhiều nhân viên/camera vật lý.
- Word COM không tạo được phiên đăng nhập trong môi trường này, nên không thể xác nhận trang cuối, mục lục/page field sau khi Word repaginate, hoặc kiểm tra thị giác từng ảnh/bảng.
- Kết quả công cụ đọc XML chứng minh DOCX là gói zip/XML đọc được, không chứng minh Word sẽ không hiện hộp “unreadable content”. Hãy lưu bản sao cục bộ và thử mở bản dùng để nộp trong Word; nếu vẫn báo repair, không bấm lưu đè trước khi giữ bản gốc.
- Chưa sửa file gốc trong Downloads vì workspace chỉ cho phép ghi trong repository. Danh sách trên là các chỉnh sửa bắt buộc; phần báo cáo gốc không được đánh dấu “đã sửa” khi chưa thực hiện trên đúng file nộp.

## 6. Quyết định trước khi báo cáo

Build và test hiện có đều qua, nhưng báo cáo Word hiện **chưa nên nộp nguyên trạng** vì có mô tả công nghệ và số liệu thực nghiệm chưa khớp/không truy vết được, caption lặp, và bìa bị lệch khoảng cách theo ảnh người dùng gửi. Ưu tiên: sửa nội dung sai → loại số liệu không có minh chứng → chuẩn hóa tài liệu tham khảo → sửa bìa/caption/danh mục → mở trong Word, cập nhật field, xuất PDF và xem lại từng trang.
