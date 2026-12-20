replace(622,'CHƯƠNG 4. XÂY DỰNG ỨNG DỤNG','Heading 1')
replace(353,'Chương này khảo sát cách các bộ phận sử dụng chung hồ sơ nhân viên. Mỗi công việc có một người khởi tạo và một kết quả cần kiểm tra. Có thao tác chỉ liên quan đến một tài khoản. Có thao tác tác động đến cả một kỳ lương. Phạm vi quyền vì thế được xem xét cùng với dữ liệu đầu vào.')
for s in """Điểm xuất phát là hồ sơ của nhân viên. Mã nhân viên giúp phân biệt những người trùng tên. Phòng ban cho biết đơn vị phụ trách. Khi nhân viên chuyển bộ phận, phạm vi mà quản lý được xem cũng cần được kiểm tra. Đây là tình huống dùng để phân biệt quyền theo vai trò và quyền theo đơn vị.
Trong một ngày làm việc, nhân viên có thể chấm công tại văn phòng. Kiosk cần một mẫu khuôn mặt đã được duyệt. Một yêu cầu đăng ký đang chờ chưa đủ điều kiện để ghi công. Việc phát hiện khuôn mặt cũng chưa xác định được danh tính. Do đó, phần đặc tả tách bước tìm mẫu khỏi bước kiểm tra dấu hiệu người thật.
Khi nhận diện thành công, trạng thái bảng công quyết định thao tác tiếp theo. Lần quét đầu tiên có thể ghi giờ vào. Một lượt quét khác có thể được hiểu là kết thúc ca. Hai lượt quét gần nhau tạo ra nguy cơ ghi giờ ra quá sớm. Trường hợp này cần được xem xét cùng quy tắc xử lý ca đã kết thúc.
Với người sử dụng điện thoại, điều kiện đầu vào thay đổi. Trình duyệt cần được phép lấy vị trí. Máy chủ cần thông tin về địa điểm chấm công. Khoảng cách tới địa điểm là một căn cứ để xét yêu cầu. Khi thiếu tọa độ, nhân viên cần biết vì sao lượt chấm công chưa được ghi nhận.
Đơn nghỉ ảnh hưởng đến cách diễn giải một ngày vắng mặt. Nhân viên khai báo khoảng thời gian nghỉ. Quản lý trực tiếp xem xét đề nghị trong phạm vi phụ trách. Bộ phận nhân sự xử lý bước phê duyệt tiếp theo. Trạng thái của đơn cho người gửi biết đề nghị đã có kết quả hay còn chờ xử lý.
Cuối kỳ, người lập bảng lương cần đối chiếu số ngày làm việc với các đơn liên quan. Một ngày không có nhật ký công chưa đủ để kết luận nhân viên nghỉ không phép. Dữ liệu thiếu cần được phân biệt với dữ liệu có giá trị bằng không. Sau khi đối chiếu, người có quyền có thể khóa kỳ. Thời điểm khóa giúp xác định trạng thái phiếu lương khi có yêu cầu kiểm tra lại.
Nhân viên có thể đặt câu hỏi về thu nhập của mình. Nội dung câu hỏi giúp xác định yêu cầu tra cứu. Danh tính người hỏi được xác định từ phiên đăng nhập. Một tên riêng xuất hiện trong câu hỏi không tự cấp quyền xem dữ liệu của người đó. Phần đặc tả trợ lý phân tích ranh giới này.
Người phụ trách nhân sự còn cần theo dõi biến động lao động. Điểm dự báo được tính từ các đặc trưng công việc. Dữ liệu đầu vào có thể thiếu thông tin về quá trình làm việc trước đây. Giá trị mặc định có thể ảnh hưởng tới kết quả. Vì vậy, việc diễn giải điểm cần đi kèm giới hạn của dữ liệu.
Tuyển dụng bắt đầu ở một trang công khai. Ứng viên lựa chọn vị trí trước khi nộp hồ sơ. Mỗi vị trí có một danh sách kỹ năng riêng. Người phụ trách xem kết quả đối chiếu rồi quyết định có mời phỏng vấn hay không. Các mục tiếp theo trình bày yêu cầu, tác nhân, trình tự trao đổi và tình huống ngoại lệ của từng nghiệp vụ.""".splitlines():pre(354,s)
lines("""251 Hình 1.1. Các nhóm chức năng trong quản lý nhân sự
255 Hình 1.2. Luồng dữ liệu khi các bộ phận quản lý hồ sơ riêng
265 Hình 1.3. Rủi ro sử dụng ảnh thay cho người thật tại máy chấm công
278 Nhận diện khuôn mặt hỗ trợ đối chiếu người có mặt tại điểm chấm công với mẫu đã được phê duyệt. Kiểm tra dấu hiệu người thật là một bước riêng trước khi ghi nhận công.
279 Trợ lý nhân sự hỗ trợ tìm nội quy và tra cứu thông tin cá nhân. Với câu hỏi về lương, quyền đọc dữ liệu phải được kiểm tra ở máy chủ.
280 Dự báo thôi việc giúp bộ phận nhân sự lựa chọn trường hợp cần tìm hiểu thêm. Chất lượng dự báo phụ thuộc vào mức độ phù hợp giữa dữ liệu đánh giá và dữ liệu doanh nghiệp.
306 Hình 1.8. Các bước xử lý yêu cầu nội bộ bằng Express
313 Hình 1.9. Ví dụ về dữ liệu lồng nhau trong MongoDB [12]
322 Có hai câu hỏi cần tách biệt khi đánh giá một khung hình. Khuôn mặt có khớp với mẫu đã đăng ký hay không và hình ảnh có đến từ người đang đứng trước thiết bị hay không. Điểm tương đồng cao chưa đủ để trả lời câu hỏi thứ hai.
323 Các phương pháp chủ động có thể yêu cầu người dùng thực hiện một động tác. Trong luồng kiosk của đồ án, thiết bị sử dụng mô hình kiểm tra thụ động để nhân viên không phải làm theo thử thách.
327 Việc đánh giá cần tính cả trường hợp chấp nhận nhầm ảnh phát lại và trường hợp từ chối nhầm người thật. Hai loại sai sót này ảnh hưởng khác nhau tới độ tin cậy và khả năng sử dụng của thiết bị.
335 Trợ lý sử dụng bộ công cụ @google/genai để giao tiếp với Gemini [9]. Đối với truy vấn nghiệp vụ, mô hình có thể đề xuất chức năng và tham số. Máy chủ kiểm tra tham số và phạm vi truy cập trước khi thực hiện.
344 Các đặc trưng gồm tình trạng làm thêm, thời gian làm việc tại công ty, tổng số năm đi làm, thu nhập tháng, số công ty từng làm việc và khoảng cách tới nơi làm việc. Khi áp dụng cho hồ sơ thiếu dữ liệu, một số giá trị được suy ra hoặc lấy theo mặc định.
345 Đề tài so sánh kết quả phân loại bằng đường cong ROC và ma trận nhầm lẫn. Máy chủ sử dụng các hệ số đã lưu để tính điểm cho hồ sơ nhân sự.
348 Trong 294 hồ sơ đánh giá, mô hình hồi quy logistic có diện tích dưới đường cong ROC bằng 0,716. Mô hình phát hiện 20 trong 47 trường hợp nghỉ việc và bỏ sót 27 trường hợp. Độ nhạy tương ứng là 42,55%. Kết quả cho thấy cần xem xét thêm thông tin thực tế trước khi đưa ra nhận định về một nhân viên.
504 Chương này trình bày kiến trúc ứng dụng, bố cục giao diện, các lớp dữ liệu và quan hệ giữa những tài liệu lưu trong MongoDB.
505 Đồ án sử dụng kiến trúc máy khách và máy chủ để nhiều nhóm người dùng có thể truy cập bằng trình duyệt. React và TypeScript đảm nhiệm phần giao diện. Node.js và Express xử lý yêu cầu nghiệp vụ. Các màn hình sử dụng HTTP để trao đổi dữ liệu và Socket.IO để nhận sự kiện theo thời gian thực.
587 3.3.2 Sơ đồ lớp
659 4.3.2 Đánh giá bổ sung và giới hạn kiểm thử""")
erase(324,326)
for i in [320,328]:
 for size in P[i]._p.xpath('.//wp:extent|.//a:xfrm/a:ext'):
  if int(size.get('cy'))>Cm(9):
   size.set('cx',str(round(int(size.get('cx'))*Cm(9)/int(size.get('cy')))));size.set('cy',str(Cm(9)))
for i in [702,703,704,705]:P[i].style='List Paragraph'
for i in range(686,706):
 if i==701:continue
 P[i].paragraph_format.keep_together=True
 P[i].paragraph_format.space_before=Pt(3);P[i].paragraph_format.space_after=Pt(3)
for i in (581,584,578):P[i].paragraph_format.keep_with_next=False
for i in [190,241,352,503,622,664,677,684]:P[i].paragraph_format.keep_with_next=True

