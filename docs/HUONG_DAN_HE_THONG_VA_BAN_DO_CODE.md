01  /  Tổng quan

# PeopleInsight AI

## Cách nhớ toàn hệ thống

Một nhân viên có một hồ sơ. Mỗi ngày làm việc tạo dữ liệu công. Đơn được duyệt có thể làm thay đổi dữ liệu dùng để tính lương. Khi khóa kỳ, người phụ trách có thể đối chiếu phiếu lương với hồ sơ và bảng công.

Tuyển dụng đi theo đường riêng. Ứng viên nộp CV vào một vị trí mở. Hồ sơ nằm trong tin tuyển dụng. Việc đạt điểm kỹ năng không tự tạo tài khoản nhân viên.

## Đi thẳng đến phần bạn cần

02–05 • Hai trợ lý, Gemini, nội quy, lịch sử hội thoại, đọc tài liệu và dự báo nghỉ việc.

06–08 • Trang tuyển dụng, tìm việc, so khớp CV, lịch phỏng vấn và cổng ứng viên.

09–10 • Đăng nhập, đặt lại mật khẩu, email, phân quyền và hồ sơ nhân viên.

11–14 • Đăng ký khuôn mặt, chấm công tự động, GPS, QR, duyệt đơn và tính lương.

15–16 • Ảnh, tin tức, bài học, dữ liệu lưu trữ và phần kiểm tra thực tế. Phụ lục liệt kê các địa chỉ API và dòng khai báo.

## Cách tìm mã khi thầy cô hỏi

Mở thư mục DATN trong VS Code. Nhấn Ctrl+P và nhập đường dẫn kèm số dòng, ví dụ backend/src/ai/chat.service.js:666. Nếu mã nguồn đã đổi, tìm lại tên hàm bằng Ctrl+Shift+F.

> Trong các dòng tra cứu, F là frontend/src, B là backend/src và S là backend/src/services. Số sau tên tệp là dòng của bản mã ngày 21/12/2026. Số mục ở đầu trang là số dùng để tra cứu.

02  /  Trí tuệ nhân tạo

# AI bên ngoài và bên trong

## Người ngoài công ty có thể hỏi gì?

Khách truy cập trang tuyển dụng có thể hỏi về việc làm, địa điểm và cách theo dõi hồ sơ. Máy chủ chuẩn hóa câu hỏi, kiểm tra từ khóa và lấy tin đang mở, nội dung giới thiệu cùng địa điểm công khai. Câu hỏi đòi xem lương hoặc hồ sơ người khác được chuyển sang lời giải thích về giới hạn truy cập.

*F/pages/LandingPage.tsx:1300 • F/components/careers/CareerAssistantWidget.tsx:72–98 • F/api/careerContent.ts:155 • B/routes/recruitmentRoutes.js:52 • S/recruitmentService.js:236–372*

## Tìm việc bằng ngôn ngữ tự nhiên

Ô tìm việc thông minh có thể gọi Gemini để sắp thứ tự tin phù hợp với nhu cầu. Đây là chức năng khác với khung hỏi đáp công khai. Ví dụ, khi nhập “tôi muốn làm bán thời gian ở Hà Nội”, kết quả cần trả về là danh sách việc làm.

*F/components/careers/CareerDiscovery.tsx:14–51 • S/jobSearch.js:9–39*

## Người đã đăng nhập có thể hỏi gì?

Trợ lý nội bộ dùng phiên đăng nhập để xác định người hỏi. Gemini có thể chọn chức năng cần gọi. Máy chủ kiểm tra quyền và tra cứu bằng mã người dùng, mã doanh nghiệp. Với câu hỏi trò chuyện thông thường, một nhánh riêng có thể gọi Gemini để viết câu trả lời.

*F/components/layout/AppLayout.tsx:50 • F/api/ai.ts:39 • B/ai/chat.service.js:434–477, 506–655*

> “Bên ngoài” có hai nghĩa. Một là khách truy cập trang công khai. Hai là dịch vụ của Google chạy ngoài máy chủ doanh nghiệp. Nhân viên dùng trợ lý nội bộ vẫn có thể gửi câu hỏi tới dịch vụ bên ngoài.

03  /  Trí tuệ nhân tạo

# Theo dấu một câu hỏi về lương

## 1. Nhân viên hỏi “Lương tháng 5 của tôi bao nhiêu?”

Khung trò chuyện lấy câu hỏi và một phần tin nhắn trước đó. Giao diện gửi yêu cầu POST /api/ai/chat. Máy chủ kiểm tra nội dung và lấy hồ sơ người đang đăng nhập. Nếu tìm thấy câu trả lời còn hạn trong bộ nhớ tạm, máy chủ có thể trả lại ngay.

*F/components/chat/ChatWidget.tsx:609–613 • B/controllers/aiController.js:9 • B/ai/chat.service.js:506–545*

## 2. Hệ thống chọn cách xử lý

Mã mặc định dùng gemini-3.5-flash và dự phòng gemini-3.1-flash-lite. Hai biến GEMINI_MODEL và GEMINI_MODEL_FALLBACK có thể thay đổi tên thật lúc chạy. Giao diện cho chọn một trong hai nhãn. Khi dịch vụ bận hoặc lỗi, máy chủ có nhánh thử mô hình dự phòng và nhánh nhận biết ý định bằng từ khóa.

*B/config/env.js:31–32 • B/ai/gemini.js:29–74, 110–112 • B/ai/chat.service.js:215–428, 548–632*

## 3. Ai quyết định con số?

Máy chủ kiểm tra tên chức năng được phép dùng và đối chiếu vai trò. Nhánh phiếu lương lấy dữ liệu theo người hỏi và kỳ lương rồi định dạng câu trả lời. Phép tính tiền nằm trong bộ tính lương. Kết quả lấy từ cơ sở dữ liệu ở nhánh này không cần gửi lại Gemini để viết câu trả lời.

*B/ai/chat.service.js:636–683 • S/payroll/payrollService.js:404 • S/payroll/calc.js:227*

> Điểm dễ nhầm khi trình bày • Câu hỏi có thể rời máy chủ. Vì thế, nếu người dùng tự gõ số lương vào câu hỏi, số đó cũng có thể đi kèm nội dung gửi cho mô hình.

04  /  Trí tuệ nhân tạo

# Trợ lý đọc và lưu những gì?

## Lịch sử trên máy người dùng

Khung hỏi đáp tuyển dụng giữ các tin nhắn trong bộ nhớ của trang. Khi tải lại, đoạn chat này có thể mất. Trình duyệt lưu riêng tùy chọn gợi ý và trạng thái đã hiện lời chào.

*F/components/careers/CareerAssistantWidget.tsx:43–48, 72–98, 165*

Danh sách trò chuyện nằm trong localStorage của trình duyệt, theo khóa pi_chat_sessions_ kèm mã người dùng. Đổi máy hoặc đổi tên miền có thể không thấy lịch sử cũ. Phiên đang chọn và phần tài liệu đang làm việc dùng sessionStorage của thẻ trình duyệt. Đóng thẻ không xóa danh sách hội thoại trong localStorage.

*F/components/chat/ChatWidget.tsx:282–374, 388–410*

## Máy chủ và dịch vụ bên ngoài

Máy chủ có bộ nhớ tạm 5 phút và có thể ghi nhật ký gồm người thao tác, công cụ, tham số và độ dài câu hỏi. Tham số có thể chứa chữ do người dùng nhập. Nhánh chọn công cụ có thể gửi câu hỏi cùng tối đa ba tin nhắn gần đây của người dùng tới Gemini. Nhật ký thao tác khác với bản sao toàn bộ hội thoại.

*B/ai/chat.service.js:35, 84–103, 569–574, 1066–1093 • B/models/AuditLog.js:32*

## Nếu tải hợp đồng hoặc bảng tính

Máy chủ trích chữ từ PDF, Word hoặc bảng tính. Nhánh phân tích gửi tối đa 25.000 ký tự đầu của văn bản cùng yêu cầu phân tích đến Gemini. Phần cuối tài liệu dài có thể bị bỏ qua. Nếu dịch vụ lỗi, đọc được chữ trong tệp chưa có nghĩa là AI đã phân tích xong.

*F/api/ai.ts:51 • B/ai/document.service.js:15–84, 134–183*

> Chỉ dùng tài liệu mẫu khi trình diễn. Không nhập mật khẩu, khóa dịch vụ, CV thật hay bảng lương thật để thử. Chính sách lưu trữ phía nhà cung cấp không thể suy ra từ mã ứng dụng.

05  /  Trí tuệ nhân tạo

# Nội quy và dự báo nghỉ việc

## Câu hỏi nào đi đến đâu?

Ngày phép đi đến dòng 660, phiếu lương 666, tổng hợp công 684, thống kê phép của nhóm 738, hợp đồng 824, hồ sơ 829 và nội quy 834. Tổng hợp doanh nghiệp ở 844, tuyển dụng ở 934 và tra cứu nhân viên của giám đốc ở 951. Quyền thực tế còn phụ thuộc vai trò và phạm vi dữ liệu.

*B/ai/chat.service.js:644–655, 660–1039*

## Nội quy được tìm như thế nào?

Máy chủ tìm trong tiêu đề và nội dung của PolicyChunk. Trước hết tìm cả cụm, sau đó thử các từ khóa. Ví dụ, với “nghỉ cưới”, kết quả phụ thuộc vào nội quy doanh nghiệp đã nhập. Tên màn hình RAG không đủ để kết luận hệ thống tìm kiếm bằng các dãy số biểu diễn ngữ nghĩa.

*S/policyService.js:14–63, 64–119 • B/ai/chat.service.js:834–843*

## Điểm nguy cơ nghỉ việc do đâu mà có?

Máy chủ dùng mô hình hồi quy logistic, tức kết hợp sáu thông tin theo trọng số rồi chuyển kết quả về thang 0 đến 1. Sáu thông tin gồm làm thêm, thâm niên, tổng số năm đi làm, thu nhập, số công ty từng làm và khoảng cách tới nơi làm việc. Đoạn tính này chạy bằng JavaScript trên máy chủ.

*S/attritionPredictorService.js:20–98, 193, 270–287*

> Trong mã hiện tại, từ 0,30 là mức trung bình và từ 0,50 là mức cao. Khoảng cách được gán 5, thu nhập có giá trị thay thế khi thiếu và cờ làm thêm bật từ 4 giờ. Điểm 0,60 không chứng minh người đó có 60% khả năng nghỉ việc. Ngưỡng thử nghiệm trên bộ dữ liệu mẫu có thể khác ngưỡng hiển thị.

06  /  Tuyển dụng

# Từ tin tuyển dụng đến trang công khai

## Nhân sự tạo và mở tin

Người phụ trách nhập vị trí, yêu cầu kỹ năng, thông tin công việc và lưu hồ sơ tuyển dụng. Các hàm tạo, chỉnh điều kiện làm việc, đổi trạng thái và xóa tin nằm cạnh nhau trong dịch vụ tuyển dụng. Kiểm tra tin đang mở trước khi tìm lỗi ở giao diện.

*S/recruitmentService.js:795–855 • B/models/JobPosting.js:107–113*

## Trang bên ngoài lấy dữ liệu từ đâu?

Khi mở /careers, LandingPage yêu cầu danh sách vị trí. Hàm getPublicJobPostings chọn công ty tạo gần nhất rồi lọc vị trí đang mở trong phạm vi công ty đó. Khi có nhiều doanh nghiệp, cần chú ý cách chọn này. Trang chi tiết tra cứu theo đường dẫn riêng của từng tin.

*F/pages/LandingPage.tsx:293 • F/pages/CareerJobDetailPage.tsx:58 • S/recruitmentService.js:182–235*

## Thông tin giới thiệu và tin tức

Các bài viết, hình ảnh, quyền lợi và câu hỏi thường gặp được lấy từ nội dung công khai của công ty. Dịch vụ chọn các trường phù hợp và lọc theo trạng thái công bố tương ứng. Nếu sửa bài mà chưa thấy bên ngoài, hãy kiểm tra đúng công ty, trạng thái xuất bản và đường dẫn ảnh.

*B/models/Company.js:291 • S/companyService.js:460, 715 • S/recruitmentService.js:123–181*

> Ví dụ trình diễn • Mở một tin trong trang quản trị rồi tìm đúng tiêu đề trên /careers. Đối chiếu mã vị trí trong yêu cầu lấy chi tiết. Tin tuyển dụng và bài viết giới thiệu là hai loại bản ghi khác nhau.

07  /  Tuyển dụng

# Gemini tìm việc, máy chủ chấm CV

## 1. Gợi ý việc làm theo nhu cầu

Dịch vụ tìm việc loại một số chuỗi giống email và số điện thoại khỏi câu tìm kiếm. Gemini có thể nhận câu tìm cùng tối đa 80 vị trí, gồm tên việc, địa điểm, kỹ năng, lương và mô tả rút gọn. Máy chủ kiểm tra thứ tự kết quả, bỏ chỉ số trùng hoặc ngoài danh sách rồi trả mã việc làm. Lỗi dịch vụ có thể trả mã 503.

*S/jobSearch.js:9–39 • B/routes/recruitmentRoutes.js:66*

## 2. Thử CV và điền nhanh

Thử CV giúp đối chiếu kỹ năng với các vị trí. Điền nhanh trích chữ từ tệp để gợi ý nội dung cho biểu mẫu. Người nộp nên kiểm tra lại thông tin trước khi gửi. Một tệp PDF chỉ chứa ảnh quét có thể không cho đủ chữ để đối chiếu.

*S/careerMatch.js:26–61 • S/cvParserService.js:23 • S/recruitmentService.js:61 • F/pages/LandingPage.tsx:448*

## 3. Tính điểm sau khi nộp

Máy chủ loại kỹ năng yêu cầu bị lặp. Nội dung để so gồm tóm tắt, kinh nghiệm, kỹ năng đã nhập và tối đa 100.000 ký tự đầu trích từ CV. Điểm là số kỹ năng tìm thấy chia cho số kỹ năng yêu cầu, nhân 100 rồi làm tròn. Thiếu danh sách yêu cầu thì không có điểm. Ngưỡng mặc định là 70 khi giá trị cấu hình không phải số hữu hạn.

*F/pages/LandingPage.tsx:511 • S/recruitmentService.js:373–417, 434–494*

> Ví dụ • Khớp 3 trong 4 kỹ năng được 75 điểm. Với ngưỡng 70, hồ sơ được đề xuất để xem xét. Trường aiScore ở đây do quy tắc từ khóa tính. HR vẫn cần xác minh mức độ thành thạo và quyết định bước tiếp theo.

08  /  Tuyển dụng

# Hồ sơ, phỏng vấn và thư mời

## CV thực sự ở đâu?

Khi ứng viên nộp tệp, máy chủ ghi tệp vào uploads/cvs tính từ thư mục chạy backend. Nếu ứng viên cung cấp liên kết ngoài, hồ sơ có thể lưu địa chỉ HTTPS. Vị trí tuyển dụng chứa danh sách candidates, trong đó mỗi ứng viên có cvUrl, điểm, kỹ năng khớp, kỹ năng thiếu và lịch sử xử lý.

*B/middleware/cvUpload.js:14–18 • B/models/JobPosting.js:36–72, 107 • S/recruitmentService.js:386–417, 465–494*

## Vì sao không mở được CV bằng cách ghép URL?

Ứng dụng chặn truy cập tĩnh trực tiếp vào /uploads/cvs. Khi người có quyền yêu cầu CV, dịch vụ tìm đúng ứng viên và xử lý đường dẫn tệp hoặc liên kết ngoài. Nếu bản ghi còn mà tệp đã mất sau triển khai, cần kiểm tra ổ lưu trữ của dịch vụ.

*B/app.js:68–71 • S/recruitmentService.js:751–794*

## Từ phỏng vấn tới cổng ứng viên

Hệ thống gợi ý khung giờ, lưu thay đổi trạng thái và có nhánh gửi thư mời. Ứng viên mở cổng riêng, xác minh email rồi có thể xem hồ sơ và phản hồi lịch hẹn. Mã số của cổng có hạn 5 phút, liên kết có hạn 15 phút. Sau xác minh, mã phiên của cổng có hạn 2 giờ.

*S/interviewScheduling.js:51 • S/recruitmentService.js:533–634, 665–750, 886–965 • S/emailService.js:185, 209*

> Ba việc cần kiểm tra riêng • Lịch đã lưu, dịch vụ email đã nhận yêu cầu gửi và ứng viên đã nhận thư. Một dòng lịch hẹn trong hệ thống chỉ xác nhận việc đầu tiên.

09  /  Tài khoản

# Đăng nhập và lấy lại mật khẩu

## Đăng nhập

Trình duyệt gửi email và mật khẩu. Máy chủ tìm tài khoản, đối chiếu mật khẩu với giá trị băm bằng bcrypt và kiểm tra bước xác thực bổ sung nếu tài khoản đã bật. Khi thành công, máy chủ cấp mã truy cập và đặt mã làm mới trong cookie. Mã làm mới có thông tin phiên tương ứng trong hồ sơ người dùng.

*B/routes/authRoutes.js:21–37 • S/authService.js:48–133 • B/controllers/authController.js:43*

## Khi mã truy cập hết hạn

Giao diện có thể xin mã mới qua /api/auth/refresh và gửi lại yêu cầu đang chờ. Máy chủ kiểm tra hạn và thay mã làm mới. Đăng xuất thu hồi phiên liên quan. Mã truy cập hiện tại được quản lý trong bộ nhớ của giao diện.

*F/context/AuthContext.tsx:14, 63 • F/api/client.ts:66–102, 124–136 • S/authService.js:165–318*

## Quên mật khẩu khác với đổi mật khẩu

Quên mật khẩu dùng email. Máy chủ tạo mã sáu chữ số và liên kết, lưu giá trị băm trong User.passwordReset với hạn 15 phút. Sau khi xác minh, máy chủ lưu mật khẩu mới dưới dạng băm, xóa yêu cầu và thu hồi các mã làm mới cũ. Đổi mật khẩu khi đang đăng nhập đi qua hàm khác.

*S/authService.js:341, 397–482 • S/emailService.js:691*

> EMAIL_PROVIDER chọn dịch vụ gửi. Nếu chưa đặt, môi trường chính thức mặc định dùng Resend qua HTTPS và môi trường khác mặc định dùng SMTP. CLIENT_URL quyết định trang mở khi bấm liên kết đặt lại. Xem S/emailService.js:15–113 và S/authService.js:422.

10  /  Nhân sự

# Quyền hạn và hồ sơ nhân viên

## Vì sao có tài khoản mà vẫn bị từ chối?

Ứng dụng kiểm tra phiên đăng nhập, vai trò, quyền cụ thể và phạm vi công ty hoặc phòng ban tùy thao tác. Ví dụ, xem hồ sơ của mình và sửa lương người khác là hai quyền riêng. Ẩn nút trên giao diện chỉ giúp người dùng thấy mục phù hợp. Máy chủ vẫn phải kiểm tra từng yêu cầu.

*B/middleware/auth.js:20 • B/middleware/rbac.js:81–144, 168, 329, 387 • S/roleAssignmentService.js:31, 37, 72*

## Thao tác trên hồ sơ

Danh sách ở dòng 93, chi tiết 196, thêm 214, sửa 308 và xử lý yêu cầu xóa 837. Đổi vai trò có nhánh đề xuất, duyệt và hủy. Chuyển phòng ban, sửa thông tin tính lương, thêm hợp đồng và đổi ảnh dùng các hàm riêng. Hợp đồng được quản lý trong hồ sơ nhân viên.

*S/userService.js:93, 196, 214, 308, 403, 459, 526, 620, 672, 739, 779, 837, 899*

## Phòng ban và tài khoản thanh toán

Xem cây phòng ban giúp xác định đơn vị và người phụ trách. Thêm, sửa và xóa phòng ban đi qua dịch vụ phòng ban. Thông tin ngân hàng có hàm đọc và cập nhật riêng. Khi trình diễn, dùng dữ liệu giả và kiểm tra quyền trước khi mở các trường nhạy cảm.

*S/departmentService.js:13, 164, 200, 256 • S/bankAccountService.js:76, 101*

> Phân biệt hai loại QR • QR dùng đăng nhập thiết bị nằm ở B/routes/deviceAuth.js:110–135. QR chấm công nằm ở S/qrAttendanceService.js:66. Chức năng đăng nhập bằng khóa thiết bị ở B/routes/deviceAuth.js:53–93. Cần kiểm tra màn hình nào đang cho phép dùng các API này.

11  /  Chấm công

# Đăng ký và nhận diện khuôn mặt

## 1. Ai được đăng ký?

Mỗi mẫu là một dãy 128 số mô tả đặc điểm khuôn mặt. Dịch vụ so với mẫu đang dùng và mẫu đang chờ trong cùng công ty. Khi phát hiện trùng, hệ thống phân biệt trùng của chính nhân viên với trùng người khác. HR và CEO có nhánh lưu trực tiếp. Người tự gửi yêu cầu phải chờ duyệt.

*S/faceEnrollmentService.js:14–38, 103–167, 204–269*

## 2. Mẫu được cất ở đâu?

FaceTemplate có phần dữ liệu đã mã hóa đang dùng và phần chờ duyệt. Khi duyệt, hệ thống kiểm tra lại mẫu trùng trước khi chuyển sang bản chính. Từ chối và thu hồi đồng ý là hai thao tác khác nhau. Ảnh đại diện hồ sơ không thay thế mẫu nhận diện.

*B/models/FaceTemplate.js:132 • S/faceEnrollmentService.js:280–364, 383*

## 3. Kiosk có nhận ra người đã đăng ký không?

Trang /kiosk yêu cầu vai trò CEO hoặc HR_MANAGER. Thiết bị có bước xác thực riêng. Máy chấm công gửi mẫu đầu để tìm người phù hợp trước. Máy chủ đo độ khác nhau bằng hai phép so sánh, loại kết quả quá xa và kiểm tra khoảng cách với người đứng thứ hai để tránh nhận nhầm.

*F/App.tsx:97–100 • F/pages/KioskPage.tsx:741–780 • B/routes/kioskRoutes.js:44, 63, 81, 108 • S/faceMatchingService.js:8–13, 84–169*

> Chẩn đoán nhanh • Nếu đã gửi mẫu mà chưa nhận ra, kiểm tra đúng doanh nghiệp, trạng thái chờ duyệt, sự đồng ý và số mẫu đang hoạt động. Không tìm thấy mẫu phù hợp khác với việc nghi ngờ ảnh hoặc video.

12  /  Chấm công

# Camera xác minh và ghi giờ

## Kiểm tra người thật ở trình duyệt

Hai mô hình MiniFASNetV2 và MiniFASNetV1SE chạy trên trình duyệt qua ONNX Runtime Web. Chúng xem các vùng ảnh ở hai tỉ lệ. Khi điểm người thật trung bình đạt 0,82 và cao hơn điểm giả ít nhất 0,25, khung hình đạt. Cả hai mô hình phải cùng nghi ngờ mạnh mới xếp khung hình vào nhóm nghi giả.

*F/services/facePad.ts:1–17, 49–93, 117–133*

## Từ khung hình đến một lượt quét

Ba lần đạt liên tiếp dẫn đến yêu cầu ghi công. Ba lần nghi giả liên tiếp hoặc sáu lần chưa chắc chắn sẽ dừng lượt hiện tại. Nhánh chưa chắc có thể tự thử lại. Máy chủ kiểm tra mã dùng một lần, thiết bị, sự nhất quán của hai mẫu và danh tính. Mã dùng một lần được xử lý tự động.

*F/pages/KioskPage.tsx:816–867 • S/kioskChallengeService.js:100–125 • S/kioskAttendanceService.js:68–165*

## Khi có nhiều người hoặc quét lại

Giao diện theo dõi người được chọn rồi chờ người đó rời khung hình. Mỗi lần gửi xử lý một người. Rời hình chỉ kết thúc lượt quét. AUTO chọn vào khi ngày đó chưa có bản ghi và chọn ra khi đã có bản ghi. Ca đã đóng trả về xung đột, không ghi đè giờ ra.

*F/pages/KioskPage.tsx:430–527, 651–690 • S/kioskAttendanceService.js:173–237 • S/attendanceTransition.js:13–24*

> Ví dụ • Vào lúc 08:00, rời camera, quay lại quét thành công lúc 08:03 có thể đóng ca lúc 08:03. Chưa thấy điều kiện bắt buộc đến giờ tan ca trong nhánh AUTO. Bảng công này cũng không phải nhật ký mọi lần nhìn thấy nhân viên.

13  /  Chấm công

# GPS, mã QR và đơn điều chỉnh

## Chấm công bằng vị trí

Điện thoại gửi tọa độ và sai số. Máy chủ từ chối khi sai số từ 50 m trở lên. Tiếp theo, máy chủ tính khoảng cách tới các địa điểm của công ty, đối chiếu bán kính cho phép và trạng thái công trong ngày. Bán kính mặc định ở bước đối chiếu là 100 m nếu địa điểm chưa đặt giá trị phù hợp.

*F/api/attendance.ts:22 • S/gpsAttendanceService.js:32–121, 139–193, 233, 257*

## Vì sao ở sát văn phòng vẫn có thể bị từ chối?

Sai số của máy và khoảng cách đến văn phòng là hai đại lượng khác nhau. Ví dụ, cách văn phòng 20 m nhưng điện thoại báo sai số 60 m thì yêu cầu vẫn bị dừng. Giờ đi muộn tính theo giờ Việt Nam, so với giờ bắt đầu cộng số phút cho phép, mặc định là 15 phút.

*S/attendanceClock.js:6–27 • S/companyService.js:45, 69, 135, 183, 242*

## Chấm công bằng QR

Mã động chứa thông tin định danh, thời gian và mã chỉ dùng một lần. Dịch vụ tạo mã có thời hạn 30 giây, kiểm tra chữ ký, thời hạn và việc đã sử dụng. Nhánh quét QR thông thường và nhánh dành cho thiết bị kiosk dùng đường dẫn khác nhau.

*S/qrAttendanceService.js:44–111, 139–228 • B/routes/attendanceRoutes.js:23–29 • B/routes/kioskRoutes.js:207*

> Quên chấm công • Nhân viên gửi đơn giải trình để người có quyền xem xét. Khi đối chiếu, xem cả đơn, trạng thái phê duyệt và bản ghi công của đúng ngày. Tạo đơn thành công mới là bước tiếp nhận.

14  /  Tiền lương

# Từ đơn được duyệt tới phiếu lương

## Đơn đi qua những ai?

Nhân viên gửi yêu cầu nghỉ, làm thêm, làm tại nhà hoặc giải trình. Đơn thông thường chờ quản lý trước rồi tới nhân sự. CEO, HR_MANAGER hoặc quản lý không có cấp trên có thể bắt đầu ở trạng thái đã qua bước quản lý. Hệ thống có nhánh hủy riêng.

*S/leaveRequestService.js:55, 114–125, 234, 364, 544–559, 617, 716*

## Lập bảng lương theo kỳ

Máy chủ tổng hợp ngày công, chọn cấu hình bảo hiểm và mức lương vùng theo ngày đầu kỳ, chọn chính sách thuế theo ngày trả lương. Bộ tính cộng lương theo công và các khoản liên quan, tách phần được miễn, tính bảo hiểm người lao động và giảm trừ trước khi tính thuế.

*S/payroll/payrollAggregationService.js:13, 28, 46 • S/payroll/policyResolver.js:8–52 • S/payroll/calc.js:47–224*

## Ví dụ tính thuế từng phần

Trong hàm calculatePIT, các phần thu nhập tính thuế lần lượt chịu 5%, 10%, 20%, 30% và 35% theo các mốc cộng dồn 10, 30, 60 và 100 triệu đồng. Nếu còn 15 triệu đồng sau giảm trừ, phần đầu 10 triệu chịu 5%, phần còn lại 5 triệu chịu 10%. Tổng thuế của ví dụ là 1 triệu đồng.

*S/payroll/calc.js:16–35, 219–227*

> Thực nhận bằng tổng thu nhập trừ bảo hiểm người lao động và thuế. Bậc thuế được viết trực tiếp trong hàm. Đây là mô tả mã nguồn. Xem S/payroll/payrollService.js:32 để tính, 240 để khóa kỳ, 310 để gửi phiếu, 339 để mở khóa và 404 để xem phiếu.

15  /  Dữ liệu

# Ảnh, tin tức và bài học ở đâu?

## Ảnh nhân viên và hình trên trang tuyển dụng

Ảnh đại diện có thể tải lên Cloudinary. Đường dẫn được lưu ở User.avatarUrl. Khi thiếu cấu hình hoặc có lỗi, mã có nhánh dùng chuỗi chứa dữ liệu ảnh. Tài nguyên trang tuyển dụng có nhánh ghi vào backend/uploads/career-assets. Ảnh đóng gói theo trang cần tra từ đường dẫn /images/ trong dự án giao diện.

*S/userService.js:899–927 • B/config/cloudinary.js:13–25, 50–94, 111–146 • B/controllers/careerAssetController.js:24*

## Nội dung công ty và tiến độ cá nhân

Company.settings.careerContent chứa nội dung tuyển dụng, tin tức và tài nguyên giới thiệu. Company.settings.employeeHub chứa nội dung nội bộ, sự kiện, hướng dẫn và lộ trình học. Khi đánh dấu hoàn thành bài học, hệ thống thêm mã bài vào User.completedLearningItems. Bỏ đánh dấu thì gỡ mã đó ra.

*B/models/Company.js:291–292 • S/companyService.js:480, 510–521, 571–591, 638–654, 658, 699*

## Thông báo, nhật ký và tác vụ định kỳ

Notification lưu thông báo để người dùng đọc, đánh dấu quan trọng, hoãn hoặc xóa. AuditLog ghi lại hành động phục vụ kiểm tra. Các dịch vụ nhắc hợp đồng và xử lý vắng mặt là công việc nền. Cần kiểm tra lịch chạy thực tế khi triển khai.

*S/notificationService.js:27, 88, 142, 178, 196, 217, 250, 270 • S/contractReminderService.js:14, 152*

> Nhớ ba nơi • MongoDB giữ hồ sơ và dữ liệu nghiệp vụ. Cloudinary hoặc ổ đĩa giữ một số tệp. Trình duyệt giữ lịch sử trò chuyện. Sao lưu riêng cơ sở dữ liệu có thể chưa bao gồm toàn bộ CV và ảnh.

16  /  Kiểm thử

# Cách trình diễn trong năm phút

## Phút 1 • Mở trang tuyển dụng

Tại /careers, hỏi cách nộp hồ sơ rồi thử tìm một việc theo địa điểm. Trong F12 → Network, so sánh hai yêu cầu. Chỉ ra điểm khác giữa câu trả lời theo từ khóa và danh sách xếp hạng theo nhu cầu.

## Phút 2 • Từ ứng viên tới nhân sự

Dùng hồ sơ mẫu, nộp vào một vị trí thử. Mở /recruitment bằng tài khoản có quyền, đối chiếu từng kỹ năng khớp với điểm. Kiểm tra riêng thư mời và lịch trong cổng ứng viên.

## Phút 3 • Dữ liệu cá nhân

Đăng nhập bằng nhân viên thử. Hỏi số ngày phép còn lại, đối chiếu với hồ sơ. Hỏi về tổng hợp tuyển dụng để minh họa giới hạn quyền. Xem B/ai/chat.service.js dòng 644–660.

## Phút 4 • Bảng công

Dùng dữ liệu thử. Kiểm tra giờ vào, rời khung hình, xem bản ghi có giờ ra chưa. Khi quét lại, đối chiếu giờ ra với quy tắc AUTO ở mục 12. Thử GPS tại điểm cho phép và ngoài vùng.

## Phút 5 • Phiếu lương

Chọn một kỳ thử, so ngày công và làm thêm đã duyệt với các khoản trên phiếu. Kiểm tra sau khi khóa kỳ. Tránh gửi thư thật hoặc sửa kỳ lương đang sử dụng.

> Đã chạy 300/300 bài kiểm thử backend thành công trong 29 nhóm ở môi trường thử riêng. Kiểm tra kiểu TypeScript của frontend cũng đạt. Chưa xác nhận toàn bộ các bước trên trình duyệt, camera, GPS thật, hộp thư, dịch vụ AI hay máy chủ đang triển khai.

A  /  Tra cứu nhanh

# 11 nơi lưu dữ liệu trong MongoDB

Tên bên trái là tên tập dữ liệu mà Mongoose sử dụng. Đường dẫn bên dưới chỉ tới dòng khai báo mô hình. Danh sách xuất tập trung ở B/models/index.js, dòng 6–18.

### attendancelogs   •   Giờ vào, giờ ra và trạng thái công theo ngày

*B/models/AttendanceLog.js:64*

### auditlogs   •   Nhật ký thao tác phục vụ đối chiếu

*B/models/AuditLog.js:32*

### companies   •   Cấu hình, địa điểm, nội dung tuyển dụng và học tập

*B/models/Company.js:296*

### departments   •   Phòng ban và quan hệ quản lý

*B/models/Department.js:26*

### facetemplates   •   Mẫu đặc trưng khuôn mặt gắn với nhân viên

*B/models/FaceTemplate.js:132*

### jobpostings   •   Tin tuyển dụng và danh sách ứng viên trong tin

*B/models/JobPosting.js:113*

### leaverequests   •   Đơn từ và trạng thái xử lý

*B/models/LeaveRequest.js:74*

### notifications   •   Thông báo gửi tới người dùng

*B/models/Notification.js:36*

### payrolls   •   Phiếu lương và thông tin khóa kỳ

*B/models/Payroll.js:91*

### policychunks   •   Các đoạn nội quy phục vụ tìm kiếm

*B/models/PolicyChunk.js:22*

### users   •   Hồ sơ, thông tin xác thực và tiến độ học

*B/models/User.js:159*

B  /  Tra cứu nhanh

# Màn hình và dòng khai báo

Mở F/App.tsx tại dòng bên trái để xem đường dẫn và điều kiện hiển thị. Tên tệp bên phải nằm trong frontend/src/pages. Dấu hai chấm trong địa chỉ chỉ một giá trị thay đổi.

-  85   /careers                      LandingPage.tsx

-  86   /careers/teams/:teamId        CareerTeamPage.tsx

-  87   /careers/:slug                CareerJobDetailPage.tsx

-  90   /newsroom                     NewsroomPage.tsx

-  91   /newsroom/:slug               NewsroomPage.tsx

-  92   /candidate-portal             CandidatePortalPage.tsx

-  93   /login                        LoginPage.tsx

-  97   /kiosk                        KioskPage.tsx

- 104   /unauthorized                 UnauthorizedPage.tsx

- 107   /                             DashboardPage.tsx

- 112   /users                        UsersPage.tsx

- 121   /departments                  DepartmentsPage.tsx

- 125   /locations                    LocationsPage.tsx

- 134   /learning                     LearningPage.tsx

- 135   /attendance                   AttendancePage.tsx

- 138   /leave-requests               LeaveRequestsPage.tsx

- 142   /payrolls                     PayrollPage.tsx

- 147   /retention                    AttritionAnalyticsPage.tsx

- 158   /recruitment                  RecruitmentPage.tsx

- 166   /recruitment-cms              RecruitmentCmsPage.tsx

- 174   /employee-hub-cms             EmployeeHubCmsPage.tsx

- 185   /settings                     SettingsPage.tsx

- 193   /rag-knowledge                RagKnowledgePage.tsx

- 201   /audit-logs                   AuditLogsPage.tsx

- 209   /design-system                DesignSystemPage.tsx

> Đường dẫn / đi qua HomeOrLanding. Xem F/api/client.ts để theo dõi yêu cầu chung. Mở tệp tương ứng trong F/api, sau đó tra địa chỉ phía máy chủ trong phụ lục C.

C  /  Danh mục API     •     01

# Từ địa chỉ API đến mã máy chủ

Số đầu dòng chỉ vị trí trong tệp phía dưới. GET đọc dữ liệu, POST gửi yêu cầu, PUT và PATCH cập nhật, DELETE xóa. Quyền cụ thể còn phụ thuộc vào từng hàm xử lý.

### B/routes/aiRoutes.js

-  22   POST    /api/ai/chat

-  25   POST    /api/ai/analyze-document

### B/routes/analyticsRoutes.js

-  23   GET     /api/analytics/attrition-risk

-  26   GET     /api/analytics/attrition-risk/:targetUserId

### B/routes/attendanceRoutes.js

-  23   POST    /api/attendance/gps

-  26   GET     /api/attendance/qr-pass

-  29   POST    /api/attendance/qr-scan

-  32   GET     /api/attendance/today

-  35   GET     /api/attendance/company-today

-  38   GET     /api/attendance/my-history

### B/routes/authRoutes.js

-  21   POST    /api/auth/login

-  23   POST    /api/auth/refresh

-  26   POST    /api/auth/forgot-password

-  28   POST    /api/auth/reset-password

-  31   POST    /api/auth/logout

-  34   POST    /api/auth/change-password

-  37   GET     /api/auth/me

### B/routes/companyRoutes.js

-  42   GET     /api/companies/profile

-  44   PATCH   /api/companies/profile

-  47   GET     /api/companies/settings

-  49   PATCH   /api/companies/settings

-  52   GET     /api/companies/career-content

-  54   PUT     /api/companies/career-content

-  56   GET     /api/companies/career-content/campaign-banners

-  58   PUT     /api/companies/career-content/campaign-banners

-  60   POST    /api/companies/assets

-  62   POST    /api/companies/career-content/assets

-  64   GET     /api/companies/employee-hub

C  /  Danh mục API     •     02

# Từ địa chỉ API đến mã máy chủ

Số đầu dòng chỉ vị trí trong tệp phía dưới. GET đọc dữ liệu, POST gửi yêu cầu, PUT và PATCH cập nhật, DELETE xóa. Quyền cụ thể còn phụ thuộc vào từng hàm xử lý.

### B/routes/companyRoutes.js

-  66   PATCH   /api/companies/employee-hub/learning-progress

-  68   POST    /api/companies/employee-hub/feedback

-  70   POST    /api/companies/employee-hub/surveys/:surveyId/vote

-  72   GET     /api/companies/employee-hub/content

-  74   PUT     /api/companies/employee-hub/content

-  77   GET     /api/companies/audit-logs

-  80   GET     /api/companies/locations

-  83   POST    /api/companies/locations

-  85   PATCH   /api/companies/locations/:locationId

-  87   PATCH   /api/companies/locations/:locationId/set-active

-  89   DELETE  /api/companies/locations/:locationId

-  92   POST    /api/companies/locations/seed-defense-room

### B/routes/departmentRoutes.js

-  24   GET     /api/departments/

-  26   GET     /api/departments/list

-  28   GET     /api/departments/:id

-  31   POST    /api/departments/

-  33   PATCH   /api/departments/:id

-  36   DELETE  /api/departments/:id

### B/routes/deviceAuth.js

-  53   POST    /api/auth/device/register

-  70   POST    /api/auth/device/register/verify

-  83   POST    /api/auth/device/passkey

-  89   POST    /api/auth/device/passkey/verify

- 110   POST    /api/auth/device/qr

- 120   POST    /api/auth/device/qr/approve

- 131   POST    /api/auth/device/qr/poll

### B/routes/jobRoutes.js

- 124   POST    /api/jobs/run

- 126   GET     /api/jobs/run

- 132   POST    /api/jobs/absent-check

C  /  Danh mục API     •     03

# Từ địa chỉ API đến mã máy chủ

Số đầu dòng chỉ vị trí trong tệp phía dưới. GET đọc dữ liệu, POST gửi yêu cầu, PUT và PATCH cập nhật, DELETE xóa. Quyền cụ thể còn phụ thuộc vào từng hàm xử lý.

### B/routes/jobRoutes.js

- 155   POST    /api/jobs/contract-reminders

### B/routes/kioskRoutes.js

-  44   GET     /api/kiosk/info

-  63   GET     /api/kiosk/challenge

-  81   POST    /api/kiosk/identify

- 108   POST    /api/kiosk/check-in

- 184   POST    /api/kiosk/feedback

- 207   POST    /api/kiosk/qr-check-in

### B/routes/leaveRequestRoutes.js

-  39   POST    /api/leave-requests/upload-attachment

-  42   POST    /api/leave-requests/

-  45   GET     /api/leave-requests/

-  48   GET     /api/leave-requests/:id

-  51   POST    /api/leave-requests/:id/approve-manager

-  58   POST    /api/leave-requests/:id/approve-hr

-  65   POST    /api/leave-requests/:id/cancel

### B/routes/notificationRoutes.js

-  15   GET     /api/notifications/

-  18   GET     /api/notifications/unread-count

-  21   PATCH   /api/notifications/read-all

-  24   PATCH   /api/notifications/:id/read

-  27   PATCH   /api/notifications/:id/important

-  29   PATCH   /api/notifications/:id/snooze

-  32   DELETE  /api/notifications/:id

### B/routes/payrollRoutes.js

-  17   POST    /api/payrolls/calculate

-  24   POST    /api/payrolls/lock

-  31   POST    /api/payrolls/unlock

-  38   GET     /api/payrolls/me/:period

-  44   GET     /api/payrolls/user/:userId/:period

-  50   GET     /api/payrolls/period/:period

### B/routes/policyRoutes.js

-  28   GET     /api/policies/search

C  /  Danh mục API     •     04

# Từ địa chỉ API đến mã máy chủ

Số đầu dòng chỉ vị trí trong tệp phía dưới. GET đọc dữ liệu, POST gửi yêu cầu, PUT và PATCH cập nhật, DELETE xóa. Quyền cụ thể còn phụ thuộc vào từng hàm xử lý.

### B/routes/policyRoutes.js

-  31   POST    /api/policies/

-  33   POST    /api/policies/upload

-  35   PATCH   /api/policies/:id

-  37   DELETE  /api/policies/:id

### B/routes/recruitmentRoutes.js

-  48   GET     /api/recruitment/public/locations

-  50   GET     /api/recruitment/public/content

-  52   POST    /api/recruitment/public/career-assistant

-  59   POST    /api/recruitment/public/alerts

-  61   POST    /api/recruitment/public/alerts/manage

-  63   POST    /api/recruitment/public/career-match

-  66   POST    /api/recruitment/public/search

-  68   GET     /api/recruitment/public/jobs

-  70   GET     /api/recruitment/public/jobs/:id

-  72   POST    /api/recruitment/public/jobs/:id/smart-fill

-  74   POST    /api/recruitment/public/jobs/:id/apply

-  76   POST    /api/recruitment/public/portal/request-access

-  80   POST    /api/recruitment/public/portal/session

-  84   POST    /api/recruitment/public/portal/logout

-  86   GET     /api/recruitment/public/portal/applications

-  88   GET     /api/recruitment/public/portal/applications/:jobId/:candidateId/cv

- 103   PATCH   /api/recruitment/public/portal/applications/:jobId/:candidateId/decision

- 111   PATCH   /api/recruitment/public/portal/applications/:jobId/:candidateId/profile

- 113   PATCH   /api/recruitment/public/portal/applications/:jobId/:candidateId/interview-response

- 120   GET     /api/recruitment/presentation

- 148   GET     /api/recruitment/jobs

- 150   GET     /api/recruitment/jobs/:id/interview-suggestions

- 152   GET     /api/recruitment/jobs/:jobId/candidates/:candidateId/cv-highlights

- 154   GET     /api/recruitment/jobs/:jobId/candidates/:candidateId/cv

C  /  Danh mục API     •     05

# Từ địa chỉ API đến mã máy chủ

Số đầu dòng chỉ vị trí trong tệp phía dưới. GET đọc dữ liệu, POST gửi yêu cầu, PUT và PATCH cập nhật, DELETE xóa. Quyền cụ thể còn phụ thuộc vào từng hàm xử lý.

### B/routes/recruitmentRoutes.js

- 157   POST    /api/recruitment/jobs

- 159   PATCH   /api/recruitment/jobs/:id/work-details

- 162   POST    /api/recruitment/jobs/:id/apply

- 165   PATCH   /api/recruitment/jobs/:id/candidates/:candidateId/status

- 168   DELETE  /api/recruitment/jobs/:id/candidates/:candidateId

- 171   PATCH   /api/recruitment/jobs/:id/status

- 174   DELETE  /api/recruitment/jobs/:id

### B/routes/securityRoutes.js

-  24   GET     /api/auth/security/

-  37   DELETE  /api/auth/security/sessions/:id

-  43   POST    /api/auth/security/push/test

-  62   PUT     /api/auth/security/push

-  80   POST    /api/auth/security/factor

### B/routes/userRoutes.js

-  53   GET     /api/users/

-  55   GET     /api/users/me/workspace-preferences

-  57   PUT     /api/users/me/workspace-preferences

-  59   GET     /api/users/me/celebration-preferences

-  61   PUT     /api/users/me/celebration-preferences

-  62   GET     /api/users/:id/bank-account

-  63   PUT     /api/users/:id/bank-account

-  65   GET     /api/users/:id/role-assignments

-  66   POST    /api/users/:id/role-assignments

-  67   DELETE  /api/users/:id/role-assignments/:assignmentId

-  70   GET     /api/users/:id

-  86   POST    /api/users/

-  89   PATCH   /api/users/:id

- 104   POST    /api/users/:id/avatar

- 120   PATCH   /api/users/:id/role

- 123   POST    /api/users/:id/propose-role

C  /  Danh mục API     •     06

# Từ địa chỉ API đến mã máy chủ

Số đầu dòng chỉ vị trí trong tệp phía dưới. GET đọc dữ liệu, POST gửi yêu cầu, PUT và PATCH cập nhật, DELETE xóa. Quyền cụ thể còn phụ thuộc vào từng hàm xử lý.

### B/routes/userRoutes.js

- 126   POST    /api/users/:id/approve-role-proposal

- 129   DELETE  /api/users/:id/cancel-role-proposal

- 132   POST    /api/users/:id/propose-transfer

- 135   GET     /api/users/:id/salary

- 145   PATCH   /api/users/:id/salary

- 152   POST    /api/users/:id/contracts

- 159   DELETE  /api/users/:id

- 163   GET     /api/users/:id/face-status

- 166   POST    /api/users/:id/face-enrollment

- 172   POST    /api/users/:id/face-enrollment/review

- 175   DELETE  /api/users/:id/face-template

D  /  Kết quả kiểm tra

# 300 bài kiểm thử phía máy chủ

Các tệp kiểm thử được chạy trên bản sao mã nguồn với cơ sở dữ liệu thử riêng. Mỗi dòng ghi số bài đạt trên tổng số bài trong tệp.

- 20/20    chatbotWorkflow.test.js

-  4/ 4    documentPdf.test.js

-  2/ 2    attendanceClock.test.js

-  4/ 4    companyAttendanceSummary.test.js

-  9/ 9    gpsAttendance.test.js

-  8/ 8    qrAttendance.test.js

- 16/16    auth.test.js

- 12/12    rbac.test.js

- 13/13    careerContent.test.js

-  6/ 6    locations.test.js

-  9/ 9    absentAttendance.test.js

-  5/ 5    contractReminders.test.js

- 10/10    faceEnrollment.test.js

-  5/ 5    kioskChallenge.test.js

- 11/11    kioskCheckIn.test.js

- 15/15    leaveRequests.test.js

- 15/15    attritionPredictor.test.js

- 14/14    notifications.test.js

- 22/22    calc.test.js

- 15/15    payrollWorkflow.test.js

- 22/22    careerPassport.test.js

-  2/ 2    interviewScheduling.test.js

-  3/ 3    rateLimiter.test.js

- 15/15    securityAudit.test.js

-  7/ 7    avatar.test.js

-  4/ 4    bankAccount.test.js

-  6/ 6    roleAssignments.test.js

- 18/18    users.test.js

-  8/ 8    workspacePreferences.test.js

> Kiểm tra giao diện bằng lệnh node node_modules/typescript/bin/tsc --noEmit -p frontend/tsconfig.json. Kết quả này chỉ xác nhận bước kiểm tra kiểu dữ liệu.


# Cài đặt và chạy hệ thống

## 1. Chuẩn bị

Cài Node.js kèm npm, MongoDB trên máy hoặc dùng MongoDB Atlas. Mở Terminal tại thư mục gốc DATN. Cài thư viện bằng `npm install`. Dự án dùng npm workspaces nên lệnh này cài thư viện cho backend và frontend.

## 2. Cấu hình backend

Tạo `backend/.env` với cấu hình phù hợp. Tối thiểu cần `MONGODB_URI` trỏ tới cơ sở dữ liệu thử nghiệm riêng, cùng `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET` là các chuỗi bí mật ngẫu nhiên. Muốn bật Gemini thì thêm `GEMINI_API_KEY_PRIMARY`. Mặc định hệ thống chọn `gemini-3.5-flash`, dự phòng `gemini-3.1-flash-lite`. Có thể đổi bằng `GEMINI_MODEL` và `GEMINI_MODEL_FALLBACK`.

Email, Cloudinary, mã QR và thiết bị Kiosk cũng có thể cần biến môi trường riêng. Thiếu dịch vụ ngoài thì một số chức năng sẽ không chạy đầy đủ. Không đưa `.env` lên Git và không dùng dữ liệu thật khi thử nghiệm.

## 3. Khởi động

Tại Terminal ở thư mục gốc, chạy `npm run dev`. Tệp `scripts/dev.js` kiểm tra cổng, sau đó chạy backend qua Nodemon và frontend qua Vite. Mở giao diện tại `http://localhost:5173`. Backend chạy cổng 5000 và có địa chỉ kiểm tra `http://localhost:5000/health`. Dừng ứng dụng bằng Ctrl+C trong Terminal.

Nếu muốn chạy riêng, mở hai Terminal. Tại thư mục gốc chạy `npm run dev:backend` ở cửa sổ thứ nhất, rồi `npm run dev:frontend` ở cửa sổ thứ hai.

## 4. Luồng từ trình duyệt đến dữ liệu

Trình duyệt tải giao diện từ Vite. Khi giao diện gọi `/api`, Vite chuyển tiếp yêu cầu tới Express ở cổng 5000. Express kiểm tra yêu cầu, phiên đăng nhập và quyền, rồi route chuyển đến controller và service. Service đọc hoặc ghi MongoDB rồi trả kết quả JSON cho giao diện. Frontend không kết nối trực tiếp tới MongoDB.

Khi khởi động, backend kết nối MongoDB trước. Nếu kết nối thất bại thì máy chủ dừng. Khi đã kết nối, Express gắn các route API, Socket.io bật thông báo thời gian thực, rồi lịch tác vụ nền được khởi động.

## 5. Kiểm tra hoạt động

Mở `http://localhost:5000/health` để kiểm tra backend. Mở `http://localhost:5173` để kiểm tra giao diện. Đăng nhập tài khoản thử đã được cấp. Trong công cụ nhà phát triển của trình duyệt, mục Network hiển thị yêu cầu `/api`. Mã 200 thường là thành công, 401 thường là chưa đăng nhập hoặc phiên hết hạn, 403 là thiếu quyền. Lỗi 500 cần xem log ở Terminal backend.

Mở `/careers` để kiểm tra trang tuyển dụng công khai. Kiosk cần quyền camera và token thiết bị hợp lệ. GPS cần quyền vị trí và cấu hình địa điểm. Khi chạy trên tên miền, camera và định vị thường cần HTTPS.

## 6. Khắc phục lỗi phổ biến

Nếu cổng 5000 hoặc 5173 đang được dùng, dừng phiên chạy cũ bằng Ctrl+C rồi khởi động lại. Nếu backend báo lỗi MongoDB, kiểm tra dịch vụ, `MONGODB_URI`, quyền truy cập và kết nối mạng. Nếu giao diện mở nhưng gọi API lỗi, xem log backend và kiểm tra Vite proxy trong `frontend/vite.config.ts` đang trỏ tới cổng 5000.

Nếu Gemini không trả lời, kiểm tra khóa API, hạn mức và tên mô hình. Nếu camera không mở, kiểm tra quyền camera và thiết bị đang chọn. Nếu Kiosk báo chưa xác thực thiết bị, kiểm tra token cấu hình. Nếu GPS từ chối, kiểm tra quyền định vị, độ chính xác và bán kính địa điểm.

## 7. Kiểm thử và tạo bản triển khai

`npm run test:backend` chạy các bài kiểm thử backend. `npm run build --workspace frontend` kiểm tra kiểu TypeScript và tạo bản giao diện trong `frontend/dist`. Trên dịch vụ triển khai, tạo biến môi trường riêng, cấu hình URL, API và CORS theo tên miền. Không chép khóa bí mật vào tài liệu hoặc kho mã.

Lệnh `npm run demo:reset` có thể tạo lại hoặc làm thay đổi dữ liệu demo. Chỉ chạy trên cơ sở dữ liệu thử nghiệm, không chạy trên dữ liệu đang sử dụng.

## 8. Mã nguồn liên quan

- `package.json` dòng 1–25: workspace và lệnh chạy nhanh.
- `scripts/dev.js` dòng 1–60: kiểm tra cổng và mở hai tiến trình phát triển.
- `backend/src/config/env.js` dòng 8–34: cấu hình môi trường, MongoDB, JWT và Gemini.
- `backend/src/config/db.js` dòng 8–24: kết nối MongoDB.
- `backend/src/server.js` dòng 9–32: thứ tự khởi động máy chủ.
- `backend/src/app.js` dòng 98–123: gắn route API.
- `frontend/vite.config.ts` dòng 40–60: cổng giao diện và proxy API.
- `frontend/src/api/client.ts` dòng 20–38: cấu hình gọi API và token.
- `backend/package.json` và `frontend/package.json`: lệnh chạy, kiểm thử và build.

## 9. Trình tự demo nhanh

1. Chạy `npm run dev`, kiểm tra hai địa chỉ localhost.
2. Mở `/careers`, tìm tin tuyển dụng và gửi hồ sơ thử.
3. Đăng nhập tài khoản tuyển dụng để xem hồ sơ ứng viên.
4. Đăng nhập tài khoản nhân viên thử để xem hồ sơ và trợ lý AI.
5. Dùng dữ liệu thử để kiểm tra đơn nghỉ, bảng công và phiếu lương.
6. Thử Kiosk hoặc GPS sau khi đã cấu hình quyền camera, thiết bị và địa điểm.
