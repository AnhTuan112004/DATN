from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

path = "2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx"
doc = Document(path)

rewrites = {
    "Đồ án xây dựng hệ thống quản lý nhân sự PeopleInsight AI nhằm giải quyết đồng bộ các bài toán thực tế này.": "Đồ án xây dựng hệ thống quản lý nhân sự PeopleInsight AI, gồm các phân hệ chấm công khuôn mặt Kiosk, tính lương theo chính sách được cấu hình, trợ lý HR AI, dự báo nguy cơ nghỉ việc và tuyển dụng. Các kết quả cần được hiểu trong phạm vi mã nguồn, cấu hình và dữ liệu thử nghiệm được mô tả trong báo cáo.",
    "Kết quả thử nghiệm cho thấy hệ thống vận hành ổn định trên cơ sở dữ liệu MongoDB gồm 11 bảng tài liệu, nhận diện khuôn mặt và chặn giả mạo 2D với thời gian xử lý dưới 45 mili-giây mỗi khung hình, tính lương đúng trên toàn bộ 22 trường hợp kiểm thử đối chiếu bảng tính Excel, đồng thời tách biệt dữ liệu an toàn giữa các công ty khác nhau.": "Mã nguồn hiện có 11 Mongoose models/collections. Bộ kiểm thử hiện ghi nhận 27/27 suite và 273/273 test đạt trong lần chạy được lưu tại phụ lục. Các phép đo FaceID và tính lương trong báo cáo là kết quả thử nghiệm riêng, không chứng minh khả năng chống giả mạo của luồng Kiosk đang chạy hoặc xác nhận tuân thủ pháp luật. Schema FaceTemplate còn lưu trường descriptors bên cạnh encryptedPayload; đây là hạn chế bảo mật cần xử lý.",
    "Từ các nhu cầu thực tế trên, đề tài \"Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI\" được thực hiện để xây dựng một phần mềm gọn nhẹ, dễ sử dụng, tính lương đúng luật 2026 và dùng AI an toàn.": "Từ các nhu cầu thực tế trên, đề tài \"Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI\" được thực hiện nhằm xây dựng phần mềm quản lý nhân sự có các chức năng tính lương theo tham số được cấu hình và hỗ trợ tra cứu bằng AI. Kết quả tính toán và xử lý AI cần được con người kiểm tra; báo cáo không xem đây là chứng nhận tuân thủ pháp luật hay bảo đảm an toàn tuyệt đối.",
    "Thiết kế và lập trình hoàn chỉnh hệ thống quản trị nhân sự PeopleInsight AI hoạt động trên trình duyệt web, tích hợp chấm công khuôn mặt chống giả mạo, tính lương tự động chuẩn năm 2026, trợ lý ảo tra cứu bảo mật thông tin và dự báo nguy cơ nghỉ việc.": "Thiết kế và xây dựng hệ thống quản trị nhân sự PeopleInsight AI hoạt động trên trình duyệt web, tích hợp chấm công khuôn mặt, tính lương theo chính sách được cấu hình, trợ lý ảo tra cứu theo quyền và chức năng tham khảo nguy cơ nghỉ việc.",
    "• Bước 1 (Tại trình duyệt Kiosk): Dùng thư viện MediaPipe theo dõi 468 điểm trên khuôn mặt theo thời gian thực, bảo đảm chỉ có một người đứng trước camera và phát hiện chuyển động tự nhiên của người thật, loại bỏ ảnh in hoặc video phát lại.": "• Bước 1 (Tại trình duyệt Kiosk): Giao diện hiện dùng face-api.js để phát hiện khuôn mặt, lấy 68 điểm mốc và vector 128 chiều; chỉ xử lý khi có một khuôn mặt trong khung hình. Luồng Kiosk hiện gửi vector trực tiếp, chưa gọi thử thách chớp mắt/quay đầu và chưa xác minh người thật, nên không thể khẳng định loại bỏ ảnh in hoặc video phát lại.",
    "• Bước 2 (Tại máy chủ): Rút trích dãy số đặc trưng khuôn mặt 128 chiều, so sánh với dữ liệu đã mã hóa với tốc độ dưới 50 mili-giây mỗi khung hình, tự động ghi giờ vào hoặc tan ca và hiện bảng thông báo kết quả ngay trên màn hình.": "• Bước 2 (Tại máy chủ): Nhận vector 128 chiều từ trình duyệt, giải mã mẫu để đối chiếu 1:N theo các ngưỡng Euclid/Cosine và biên phân tách; máy chủ ghi nhận lượt vào/ra nếu xác định được nhân viên. Không có căn cứ trong luồng ứng dụng để khẳng định thời gian xử lý dưới 50 mili-giây cho mọi thiết bị.",
    "• Tự động chọn đúng mức trần bảo hiểm và ăn ca theo từng giai đoạn trước và sau ngày 01/07/2026, miễn thuế cho tiền làm thêm giờ (OT) hợp lệ, khớp 100% với bộ 22 tình huống kiểm thử đối chiếu Excel.": "• Chọn tham số chính sách theo ngày hiệu lực đã cấu hình, tính các khoản thu nhập, miễn/khấu trừ và thuế theo công thức hiện có. Bộ 22 ca kiểm thử đơn vị của phép tính đạt theo kết quả lưu trong kho mã; kết quả kiểm thử không tự xác nhận công thức tuân thủ pháp luật hoặc đúng với mọi hồ sơ thực tế.",
    "• Khi câu hỏi liên quan đến dữ liệu cá nhân như phiếu lương hay ngày phép, mô hình AI chỉ xác định tên chức năng cần tra cứu rồi dừng lại. Máy chủ nội bộ tự kiểm tra quyền của người hỏi, lấy số liệu từ cơ sở dữ liệu và điền vào mẫu văn bản có sẵn, không gửi số liệu lương ra bên ngoài.": "• Với các truy vấn nghiệp vụ qua tool như lương, phép hoặc công, Gemini phân tích yêu cầu/chọn công cụ; máy chủ kiểm tra quyền, truy vấn MongoDB và kết xuất câu trả lời từ mẫu. Kết quả truy vấn không được gửi trở lại Gemini. Riêng chức năng phân tích tệp có thể gửi phần văn bản trích xuất tới Gemini nếu dịch vụ được cấu hình; tệp có thể chứa dữ liệu cá nhân hoặc lương.",
    "• Huấn luyện mô hình trên tập dữ liệu chuẩn IBM HR Attrition chỉ với 6 chỉ số đo lường công việc khách quan (như giờ làm thêm, thu nhập, thâm niên, khoảng cách đi làm). Loại bỏ hoàn toàn giới tính, tuổi tác và tình trạng hôn nhân để tránh phân biệt đối xử theo Bộ luật Lao động 2019.": "• Tích hợp mô hình hồi quy logistic với sáu đầu vào được chọn từ thí nghiệm IBM HR Attrition. Khi dữ liệu hồ sơ thiếu, mã hiện có thể dùng giá trị mặc định hoặc suy ra một số trường từ mã nhân viên; mô hình chưa được hiệu chuẩn trên dữ liệu doanh nghiệp thực tế. Việc không đưa một số biến nhân khẩu học vào mô hình không chứng minh đã loại bỏ mọi thiên lệch hay bảo đảm tuân thủ pháp luật.",
    "• Cô lập dữ liệu từng doanh nghiệp bằng mã công ty (companyId), phân quyền rõ 4 cấp và ghi lại nhật ký các thao tác nhạy cảm (Audit Logs).": "• Dữ liệu được gắn companyId; plugin tenant áp dụng bộ lọc cho các truy vấn/hook đã đăng ký. Các thao tác khác, đặc biệt thao tác bulk hoặc đường truy cập ngoại lệ, vẫn cần được rà soát riêng. Hệ thống có kiểm soát vai trò và nhật ký cho một số thao tác nhạy cảm.",
    "• Chức năng hỗ trợ: Quản lý phòng ban 2 cấp; quản lý hồ sơ và hợp đồng nhân viên; chấm công qua Kiosk khuôn mặt, định vị GPS và mã QR; duyệt đơn nghỉ phép/OT/WFH qua 2 cấp; tính và chốt bảng lương; trợ lý ảo HR AI; dự báo nghỉ việc; đăng tin tuyển dụng và sàng lọc CV.": "• Chức năng hỗ trợ: Quản lý phòng ban, hồ sơ và hợp đồng; chấm công Kiosk khuôn mặt và GPS trên giao diện hiện tại. Máy chủ có API QR chấm công riêng nhưng không phải lựa chọn trên màn hình đăng nhập; luồng chấm công di động hiện dùng GPS. Hệ thống còn có đơn từ, tính/chốt lương, HR AI, dự báo tham khảo, tin tuyển dụng và đối chiếu từ khóa CV.",
    "• Thiết bị Kiosk: Chạy trực tiếp trên trình duyệt web kết nối webcam HD 720p thông thường, không cần mua thiết bị cảm biến chiều sâu chuyên dụng.": "• Thiết bị Kiosk: Chạy trên trình duyệt và dùng webcam được cấp quyền. Độ phân giải mặc định là 640×480; người vận hành có thể chọn 1280×720 hoặc 1920×1080 nếu camera hỗ trợ. Hệ thống không yêu cầu cảm biến chiều sâu.",
    "• Bảo mật sinh trắc học: Không lưu ảnh mặt nhân viên; chỉ lưu chuỗi số đặc trưng đã mã hóa và xóa bỏ ngay khi nhân viên rút lại đồng thuận hoặc nghỉ việc.": "• Sinh trắc học: Schema không lưu ảnh mặt nhưng có trường descriptors dạng số và encryptedPayload. Hook pre-save tạo encryptedPayload nhưng không xóa descriptors, vì vậy vector có thể còn ở dạng bản rõ trong MongoDB. Có thao tác xóa mẫu khi thu hồi đồng ý/vô hiệu hóa nhân sự; cần xử lý rủi ro lưu bản rõ trước khi dùng dữ liệu thật.",
    "• Máy chủ xử lý (Backend): Node.js và Express 5, tổ chức rõ ràng theo các lớp tiếp nhận yêu cầu, kiểm tra quyền và xử lý nghiệp vụ, kèm cơ chế tự động lọc dữ liệu theo từng công ty bằng AsyncLocalStorage.": "• Máy chủ xử lý (Backend): Node.js và Express 5; AsyncLocalStorage truyền ngữ cảnh tenant. Plugin chỉ bảo vệ các thao tác Mongoose được đăng ký, nên không mô tả là mọi truy vấn đều tự động được lọc.",
    "• Cơ sở dữ liệu: MongoDB và Mongoose với 11 collections, hỗ trợ cập nhật dữ liệu an toàn theo giao dịch (lỗi là hoàn tác toàn bộ để không lệch số liệu).": "• Cơ sở dữ liệu: MongoDB và Mongoose với 11 models/collections cốt lõi. Một số luồng dùng cập nhật nguyên tử hoặc transaction; không phải mọi thao tác trong hệ thống đều được bao trong một transaction.",
    "+ Google MediaPipe Face Landmarker nhận diện 468 điểm mốc khuôn mặt để kiểm tra người thật.": "+ Giao diện Kiosk hiện dùng face-api.js để phát hiện mặt, lấy điểm mốc và vector; MediaPipe trong phần tài liệu là công nghệ tham khảo, không phải bước xác minh người thật đang chạy trong Kiosk.",
    "+ Mạng MobileNet Backbone tạo dãy vector 128 số để so khớp danh tính nhân viên.": "+ face-api.js tạo vector mô tả khuôn mặt 128 chiều để máy chủ so khớp danh tính nhân viên.",
    "Cách làm này giúp bảng chấm công hàng trăm dòng hay khung hình camera Kiosk giữ được độ mượt 60 khung hình/giây.": "React chỉ cập nhật các phần giao diện thay đổi theo cơ chế của thư viện; tốc độ hiển thị thực tế phụ thuộc thiết bị, dữ liệu và cách triển khai, không được mặc định là 60 khung hình/giây.",
    "Hệ thống dùng Mongoose làm lớp cầu nối giúp kiểm soát đúng kiểu dữ liệu, bắt buộc điền trường quan trọng và hỗ trợ cập nhật nguyên tử (cập nhật trọn vẹn một lượt, lỗi thì hủy toàn bộ để không lệch số liệu). Cơ sở dữ liệu được quy hoạch gọn trong đúng 11 bảng tài liệu (Collections) như Bảng 1.1:": "Hệ thống dùng Mongoose để khai báo schema, kiểu dữ liệu và chỉ mục cho 11 collections cốt lõi (Bảng 1.1). Một số nghiệp vụ dùng cập nhật nguyên tử hoặc transaction; không nên hiểu mọi thao tác đều có cơ chế hoàn tác toàn bộ.",
    "• Kiểm tra người thật bằng Google MediaPipe Face Landmarker: Mô hình này bám vết 468 điểm mốc 3D trên khuôn mặt và đo 52 biểu cảm cơ mặt ngay trên trình duyệt với tốc độ hơn 50 khung hình/giây [8].": "• Tham khảo công nghệ Google MediaPipe Face Landmarker: tài liệu này mô tả khả năng nhận diện điểm mốc khuôn mặt [8]. Đây không phải thư viện đang thực hiện xác minh người thật trong giao diện Kiosk hiện tại; Kiosk dùng face-api.js.",
    "Dựa vào vị trí các điểm mốc, hệ thống tính ba thông số sinh học:": "Các chỉ số EAR, MAR và góc quay đầu dưới đây là kiến thức tham khảo về thị giác máy tính; luồng Kiosk hiện tại không dùng chúng để thực hiện thử thách liveness.",
    "+ Góc quay đầu (Yaw, Pitch, Roll): Đọc từ ma trận xoay không gian 4×4 để xác định người dùng có thực sự quay đầu sang trái hoặc phải ít nhất 25° khi thực hiện thử thách ngẫu nhiên hay không, từ đó loại bỏ ảnh in và video giả mạo [8].": "+ Góc quay đầu (Yaw, Pitch, Roll) có thể được ước lượng từ điểm mốc trong các hệ thống liveness. Tuy nhiên, luồng Kiosk hiện tại không yêu cầu người dùng quay đầu và không dùng phép đo này để kết luận người thật.",
    "• Nhận diện danh tính bằng vector 128 chiều: Khi người thật vượt qua bước kiểm tra, mạng nơ-ron MobileNet rút trích khuôn mặt thành một dãy gồm 128 con số (Float32Array). Máy chủ so sánh dãy số này với dữ liệu mẫu của công ty bằng khoảng cách Euclid (dE <= 0.60) và Cosine (d_C <= 0.35) trong chưa tới 45 mili-giây.": "• Nhận diện danh tính bằng vector 128 chiều: trình duyệt dùng face-api.js để lấy vector khuôn mặt. Máy chủ so sánh vector với mẫu theo Euclid (≤ 0,60), Cosine (≤ 0,35) và biên phân tách 1:N (≥ 0,15). Thời gian nhận diện thay đổi theo số mẫu và thiết bị; chưa có cơ sở để khẳng định luôn dưới 45 mili-giây.",
    "Thử nghiệm thực tế với 40 lượt đo trên 10 người cho thấy: khoảng cách giữa ảnh cùng một người nằm trong đoạn 0.290 – 0.535 (trung bình 0.404), còn giữa hai người khác nhau là 0.760 – 1.084 (trung bình 0.885). Khoảng cách an toàn tách biệt hai nhóm đạt Δ = 0.225, cho thấy ngưỡng 0.60 phân biệt rõ người thật và người lạ. Tốc độ trung bình đạt 54.5 FPS với độ trễ 42.8 ms.": "Thử nghiệm spike với 40 lượt đo trên 10 người ghi nhận khoảng cách vector cùng người và khác người như số liệu trong biểu đồ. Đây là mẫu thử giới hạn để chọn ngưỡng, không phải đánh giá độc lập trên triển khai thực tế và không chứng minh liveness hay khả năng chặn giả mạo của Kiosk hiện tại. Kết quả FPS/độ trễ chỉ áp dụng cho thiết bị và điều kiện của lần đo.",
    "Ngay lập tức, máy chủ ngắt kết nối với Gemini, tự kiểm tra quyền của người hỏi, tự đọc số liệu từ MongoDB rồi điền vào mẫu văn bản Markdown trả về cho người dùng. Dữ liệu lương và bảo hiểm hoàn toàn không rời khỏi máy chủ [4].": "Máy chủ dùng kết quả chọn công cụ để kiểm tra quyền, truy vấn MongoDB và dựng câu trả lời từ mẫu. Dữ liệu của truy vấn này không được gửi trở lại Gemini. Chức năng phân tích tài liệu là luồng riêng và có thể gửi văn bản trích xuất tới Gemini nếu API được cấu hình.",
    "Để dự báo nhân viên có nguy cơ nghỉ việc, hệ thống huấn luyện mô hình trên tập dữ liệu 1.470 nhân viên của IBM HR Attrition [11] với hai nguyên tắc:": "Mô hình hồi quy logistic được huấn luyện/đánh giá ngoại tuyến trên bộ dữ liệu IBM HR Attrition [11]. Dịch vụ hiện chạy hệ số đã lưu trong mã nguồn trên hồ sơ nhân viên; với trường thiếu, một số giá trị được gán mặc định hoặc suy ra, nên đầu ra chưa được hiệu chuẩn theo dữ liệu doanh nghiệp thực tế:",
    "• Chỉ dùng 6 chỉ số công việc khách quan: Số giờ làm thêm trong tháng (OverTime), số năm làm tại công ty (YearsAtCompany), tổng số năm kinh nghiệm (TotalWorkingYears), thu nhập hàng tháng (MonthlyIncome), số công ty từng làm (NumCompaniesWorked) và khoảng cách từ nhà đến công ty (DistanceFromHome) [11]. Các yếu tố nhạy cảm như giới tính, tuổi hay tình trạng hôn nhân bị loại bỏ hoàn toàn [3, 10].": "• Sáu đầu vào của mô hình là làm thêm giờ, năm làm tại công ty, tổng kinh nghiệm, thu nhập, số công ty từng làm và khoảng cách đi làm. Một số giá trị trong dịch vụ hiện được suy ra/gán mặc định khi hồ sơ thiếu. Việc không dùng giới tính, tuổi hoặc tình trạng hôn nhân không tự chứng minh mô hình không thiên lệch hoặc tuân thủ toàn bộ quy định [3, 10].",
    "Kết quả kiểm thử cho thấy Hồi quy Logistic đạt chỉ số phân loại tổng thể AUC-ROC cao nhất (71.60%), nhỉnh hơn Rừng ngẫu nhiên (71.01%) và quy tắc tĩnh (68.43%). Đáng chú ý, tỷ lệ bắt đúng người sắp nghỉ việc (Recall) đạt 42.55% (gần gấp đôi Rừng ngẫu nhiên ở mức 23.40%). Nhờ bản chất mô hình tuyến tính dễ giải thích, hệ thống có thể chỉ rõ luôn Top 3 nguyên nhân khiến một nhân viên có điểm rủi ro cao (như OT nhiều hoặc đi làm quá xa) với thời gian tính dưới 0.005 ms mỗi người.": "Trong thí nghiệm ngoại tuyến trên tập IBM HR Attrition, Logistic Regression đạt AUC 0,7160; các chỉ số precision, recall và F1 được trình bày riêng trong bảng kết quả. Đây là kết quả trên tập dữ liệu thí nghiệm, không phải độ chính xác đã xác nhận cho nhân viên doanh nghiệp. Dashboard hiển thị các yếu tố có đóng góp theo công thức mô hình; chúng không chứng minh nguyên nhân nghỉ việc. Thời gian suy luận chưa được đo độc lập tại giao diện trên nhiều môi trường.",
    "+ Nhánh 2 (Đọc tài liệu đính kèm): Người dùng tải tệp Word (.docx) hoặc Excel (.xlsx) qua nút kẹp ghim (📎) → Hệ thống trích xuất nội dung chữ/bảng để AI tóm tắt điều khoản, kiểm tra theo Bộ luật Lao động 2019 và trả lời câu hỏi.": "+ Nhánh 2 (Đọc tài liệu đính kèm): Người dùng tải tệp được hỗ trợ; hệ thống trích xuất nội dung và có thể gửi văn bản này tới Gemini để tóm tắt/nhận xét. Tệp có thể chứa dữ liệu cá nhân hoặc lương. Phản hồi là gợi ý, không phải thẩm định pháp lý hay xác nhận số liệu; người dùng cần kiểm tra lại.",
    "• Mục đích: Tiếp nhận CV từ trang tuyển dụng công khai, dùng AI chấm điểm độ phù hợp sơ bộ và gửi email mời phỏng vấn tự động.": "• Mục đích: Tiếp nhận CV từ trang tuyển dụng công khai, đối chiếu từ khóa kỹ năng để HR tham khảo và gửi email mời phỏng vấn khi nhà tuyển dụng thao tác.",
    "bộ lọc ATS-lite minh bạch chấm điểm đối khớp từ khóa (0–100%, không tự khuyến nghị tuyển/loại)": "bộ ATS-lite đối chiếu từ khóa kỹ năng trong hồ sơ với yêu cầu vị trí (nếu tin có cấu hình kỹ năng); điểm phần trăm không phải đánh giá năng lực và không tự quyết định tuyển/loại",
    "kèm điểm số đánh giá của AI": "kèm điểm so khớp từ khóa kỹ năng nếu tin tuyển dụng có cấu hình; điểm không đánh giá năng lực tổng thể",
    "AI chấm điểm": "đối chiếu từ khóa kỹ năng",
    "hồ sơ AI ATS chấm điểm": "hồ sơ có điểm đối chiếu từ khóa kỹ năng ATS-lite",
    "mô hình AI chấm điểm": "bộ đối chiếu từ khóa ATS-lite",
    "Mã OTP 6 số (có hạn trong 10 phút) gửi qua Gmail SMTP": "Mã OTP 6 số có hạn 15 phút, gửi qua SMTP theo cấu hình (mặc định Gmail)",
    "otpHash (SHA-256)": "otpHash (bcrypt)",
    "dữ liệu tài chính hoàn toàn không rời khỏi máy chủ": "kết quả truy vấn nghiệp vụ không được gửi lại cho Gemini; nội dung tệp tải lên có thể được gửi tới Gemini để phân tích",
    "mã phiên đăng nhập tự xoay vòng an toàn": "refresh token được xoay vòng và lưu trạng thái trong hồ sơ người dùng",
    "máy chủ xử lý không lưu trạng thái phiên trên bộ nhớ cục bộ nên dễ nâng cấp mở rộng quy mô người dùng": "xác thực dùng JWT kết hợp refresh token lưu trong cơ sở dữ liệu; một số trạng thái tạm và lịch nền vẫn phụ thuộc cấu hình từng tiến trình",
    "đảm bảo an toàn tuyệt đối": "hỗ trợ kiểm soát truy cập theo phạm vi đã triển khai",
    "tách biệt dữ liệu an toàn giữa các công ty khác nhau": "lọc dữ liệu theo tenant trên các thao tác đã được tenant plugin bảo vệ; các đường truy vấn/bulk khác cần rà soát riêng",
    "không gửi dữ liệu lương lên LLM": "không gửi kết quả của các truy vấn lương nghiệp vụ trở lại LLM; văn bản tệp đính kèm có thể được gửi tới Gemini",
    "đăng nhập bằng mật khẩu hoặc Passkey/WebAuthn": "đăng nhập nội bộ bằng email và mật khẩu; giao diện hiện tại không hiển thị lựa chọn Passkey hoặc QR",
    "chấm công Kiosk/GPS/QR": "chấm công Kiosk/GPS; API QR riêng chưa được hiển thị như lựa chọn trong luồng chấm công di động hiện tại",
    "kiểm tra người thật": "phát hiện khuôn mặt; luồng Kiosk hiện chưa xác minh người thật",
    "khung radar": "khung hướng dẫn",
    "Radar": "khung hướng dẫn",
    "0,5–1,2 m": "vị trí giúp camera thu được khuôn mặt rõ (ứng dụng không đo khoảng cách)",
    "0,5 – 1,2 m": "vị trí giúp camera thu được khuôn mặt rõ (ứng dụng không đo khoảng cách)",
    "0.5 – 1.2m": "vị trí giúp camera thu được khuôn mặt rõ (ứng dụng không đo khoảng cách)",
}

def replace_para(p):
    old = p.text
    new = old
    for src, dst in rewrites.items():
        new = new.replace(src, dst)
    if new != old:
        if p.runs:
            p.runs[0].text = new
            for r in p.runs[1:]:
                r.text = ""
        else:
            p.add_run(new)

for p in doc.paragraphs:
    replace_para(p)
for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for p in cell.paragraphs:
                replace_para(p)

def rewrite_start(start, text):
    for p in doc.paragraphs:
        if p.text.startswith(start):
            if p.runs:
                p.runs[0].text = text
                for r in p.runs[1:]: r.text = ""
            else: p.add_run(text)
            return True
    return False

# Replace paragraphs whose original wording contained several contradictory claims.
rewrite_start("Đồ án xây dựng hệ thống quản lý nhân sự PeopleInsight AI,", "Đồ án xây dựng hệ thống quản lý nhân sự PeopleInsight AI với các phân hệ chấm công Kiosk bằng nhận diện khuôn mặt, tính lương theo chính sách được cấu hình, trợ lý HR AI, dự báo nguy cơ nghỉ việc và tuyển dụng. Luồng Kiosk hiện dùng face-api.js để phát hiện một khuôn mặt và đối chiếu vector 128 chiều; chưa thực hiện thử thách liveness nên không thể khẳng định chặn ảnh hoặc video giả. Các kết quả cần được hiểu trong phạm vi mã nguồn, cấu hình và dữ liệu thử nghiệm được trình bày trong báo cáo.")
rewrite_start("Mã nguồn hiện có 11 Mongoose models/collections.", "Mã nguồn hiện có 11 Mongoose models/collections. Bộ kiểm thử Jest gần nhất trong hồ sơ dự án ghi nhận 27/27 suite và 273/273 test đạt. Các phép đo FaceID, chatbot, ML và tính lương là các thử nghiệm riêng; chúng không chứng minh khả năng chống giả mạo của luồng Kiosk, không xác nhận tuân thủ pháp luật và không bảo đảm hiệu năng trên mọi môi trường. Schema FaceTemplate còn lưu trường descriptors bên cạnh encryptedPayload; đây là hạn chế cần khắc phục trước khi dùng dữ liệu sinh trắc học thật.")
rewrite_start("Thứ hai là bài toán tính lương trước thay đổi pháp luật năm 2026.", "Thứ hai là bài toán cập nhật chính sách lương, thuế và bảo hiểm theo thời điểm áp dụng. Mã nguồn có cấu hình các mức trần, giảm trừ và biểu thuế cho các kỳ được thiết lập. Các giá trị này cần được kiểm tra với văn bản có hiệu lực và chính sách doanh nghiệp; phần mềm không tự chứng nhận rằng phép tính đúng luật.")
rewrite_start("Từ các nhu cầu thực tế trên, đề tài", "Từ các nhu cầu thực tế trên, đề tài \"Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI\" được thực hiện nhằm xây dựng phần mềm quản lý nhân sự có các chức năng tính lương theo tham số cấu hình và hỗ trợ tra cứu bằng AI. Kết quả cần được con người kiểm tra; báo cáo không xem đây là chứng nhận tuân thủ pháp luật hay bảo đảm an toàn tuyệt đối.")
rewrite_start("• Mục đích: Chấm công nhanh dưới 0,5 giây", "• Mục đích: Ghi nhận chấm công bằng nhận diện khuôn mặt và cảnh báo khi có nhiều khuôn mặt trong khung hình. Thời gian xử lý phụ thuộc thiết bị và điều kiện camera; luồng hiện tại chưa xác minh người thật nên không khẳng định chống chấm công hộ.")
rewrite_start("• Các bước thực hiện: Nhân viên đứng cách camera", "• Các bước thực hiện: Nhân viên đứng ở vị trí giúp camera thu được khuôn mặt rõ → Kiosk phát hiện một khuôn mặt ổn định khoảng 6 khung hình (~0,25 giây), lấy vector 128 chiều và gửi máy chủ → máy chủ đối chiếu mẫu, xác định lượt vào/ra và ghi kết quả. Giao diện Kiosk hiện chưa gọi thử thách chớp mắt/quay đầu; ứng dụng không đo khoảng cách đứng.")
rewrite_start("Phần này khái quát các công nghệ được lựa chọn", "Phần này khái quát các công nghệ được lựa chọn và phân biệt công nghệ tham khảo với công nghệ đang được gọi trong mã nguồn. Giao diện Kiosk hiện sử dụng face-api.js; MediaPipe được trình bày như tài liệu nền tảng, không phải bước liveness đang hoạt động.")
rewrite_start("Chương 1 đã nêu rõ", "Chương 1 đã nêu các vấn đề trong quản lý nhân sự và giới thiệu công nghệ. Phân hệ hiện tại dùng React/TypeScript, Node.js/Express, MongoDB/Mongoose, face-api.js cho phát hiện/đối chiếu khuôn mặt, Gemini cho một số chức năng AI và mô hình hồi quy logistic đã lưu hệ số cho chỉ báo nghỉ việc. MediaPipe là nội dung tham khảo, không phải luồng liveness của Kiosk.")
rewrite_start("• frontend.kiosk_biometric:", "• frontend.kiosk_biometric:")
rewrite_start("• Nhân viên (EMPLOYEE): Đăng nhập bằng mật khẩu hoặc Passkey/WebAuthn", "• Nhân viên (EMPLOYEE): Đăng nhập nội bộ bằng email và mật khẩu (giao diện hiện tại không hiển thị lựa chọn Passkey hoặc QR), chấm công Kiosk/GPS; API QR riêng chưa được hiển thị trong luồng chấm công di động hiện tại")
rewrite_start("• Hệ thống chủ đề, Đăng nhập, PWA và Visual Lab", "• Hệ thống chủ đề, Đăng nhập, PWA và Visual Lab")
rewrite_start("Ở màn hình điện thoại (390 × 844 px", "Các hình ở phần này là wireframe/đề xuất bố cục, không phải toàn bộ tính năng đã triển khai. Giao diện chấm công di động hiện dùng GPS; Kiosk hiện phát hiện khuôn mặt bằng face-api.js và gửi vector trực tiếp để máy chủ đối chiếu, chưa có hộp thử thách liveness.")
rewrite_start("Luồng trao đổi thông điệp — Quên mật khẩu", "Luồng trao đổi thông điệp — Quên mật khẩu & Đặt lại mật khẩu bằng OTP: AuthController kiểm tra dữ liệu đầu vào rồi gọi AuthService.forgotPassword(). Hệ thống tạo OTP 6 số, băm OTP bằng bcrypt và lưu cùng thời hạn 15 phút; email gửi qua SMTP có thể cấu hình (mặc định Gmail). Khi xác thực OTP, máy chủ đặt lại mật khẩu, xóa các refresh token cũ và ghi nhật ký thao tác.")
rewrite_start("Hệ thống được kiểm chứng toàn diện qua năm lớp kiểm thử", "Báo cáo ghi lại một số nhóm kiểm thử gồm Jest/Supertest, thử nghiệm riêng cho payroll, FaceID, chatbot và ML, k6, kiểm tra bảo mật và UAT/SUS. Phạm vi và kết quả từng nhóm chỉ áp dụng cho cấu hình, mẫu dữ liệu và thời điểm ghi nhận; chúng không thay thế kiểm thử vận hành trên môi trường triển khai.")
rewrite_start("Tại thời điểm đóng băng kỹ thuật ngày 15/12/2026", "Tại thời điểm lập báo cáo ngày 15/12/2026, hồ sơ kiểm thử lưu lại kết quả tự động và ảnh kiểm tra giao diện trên môi trường đã dùng trong lần chạy. Các đường dẫn triển khai cần được xác minh lại khi nộp báo cáo vì trạng thái dịch vụ có thể thay đổi.")
rewrite_start("Dưới kịch bản tải bậc thang 70 giây", "Trong kịch bản k6 bậc thang 70 giây được ghi trong hồ sơ thử nghiệm, 100 người dùng ảo gửi yêu cầu tới sáu endpoint được chọn. Các số liệu 20.904 requests, 296,70 req/s, P95 380,38 ms và 0% lỗi chỉ mô tả lần chạy đó; không đại diện cho SLA hoặc công suất của môi trường production.")
rewrite_start("Về an toàn thông tin, bộ kiểm thử chuyên sâu", "Báo cáo kiểm thử ghi nhận 14 tình huống bảo mật mô phỏng và kết quả theo bộ ca đã chọn. Kết quả này không chứng minh đã loại bỏ mọi lỗ hổng; riêng FaceTemplate còn trường descriptors có thể lưu dạng bản rõ và cần được khắc phục.")
rewrite_start("Khảo sát chấp nhận người dùng (UAT) trên 12 người dùng thực tế", "Theo bảng ghi kết quả UAT/SUS đính kèm, mẫu khảo sát gồm 12 người và ghi nhận các con số sau: thời gian thao tác trung bình 13,04 giây/tác vụ, tỷ lệ hoàn thành lần đầu 98,34% và SUS 82,50/100. Đây là kết quả của mẫu và tác vụ được mô tả, không phải đánh giá đại diện cho mọi người dùng.")
rewrite_start("Đề tài \"Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI\" đã hoàn thành toàn diện", "Đề tài \"Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI\" đã xây dựng các phân hệ trong phạm vi báo cáo. Một số nội dung là kết quả thí nghiệm hoặc wireframe; các hạn chế về liveness Kiosk, dữ liệu dự báo và lưu trữ FaceTemplate được nêu rõ bên dưới.")
rewrite_start("• Về kiến trúc và an toàn dữ liệu:", "• Về kiến trúc và an toàn dữ liệu: Mã nguồn khai báo 11 collections cốt lõi và các kiểm soát tenant/RBAC cho những đường xử lý đã triển khai. Lần chạy kiểm thử gần nhất ghi nhận 27/27 suite, 273/273 test đạt; đây không bảo đảm không còn lỗi và không khẳng định mọi truy vấn đều được tenant plugin bảo vệ.")
rewrite_start("• Về chấm công sinh trắc học:", "• Về chấm công sinh trắc học: Kiosk hiện dùng face-api.js phát hiện một khuôn mặt ổn định, lấy vector 128 chiều và gửi máy chủ đối chiếu. Thử nghiệm spike ghi nhận khoảng cách vector trên mẫu giới hạn; giao diện hiện chưa chạy thử thách liveness, vì vậy không kết luận chặn giả mạo 2D. Schema còn lưu descriptors bên cạnh encryptedPayload.")
rewrite_start("• Về động cơ tính lương 2026:", "• Về động cơ tính lương: Dịch vụ tính toán dùng các công thức trong mã và chính sách được cấu hình theo kỳ. 22 ca kiểm thử đơn vị ghi nhận kết quả như bảng kiểm thử; con số này không thay thế rà soát chuyên môn hoặc xác nhận tính đúng pháp luật cho mọi hồ sơ.")
rewrite_start("• Về trí tuệ nhân tạo và học máy có trách nhiệm:", "• Về trí tuệ nhân tạo và học máy: Chatbot dùng Gemini cho phân tích ý định/công cụ; các truy vấn nghiệp vụ dựng câu trả lời tại máy chủ, còn phân tích tệp có thể gửi văn bản trích xuất tới Gemini. ATS-lite đối chiếu từ khóa kỹ năng, không đánh giá năng lực tổng thể. Mô hình nghỉ việc dùng hệ số từ thí nghiệm IBM, có giá trị mặc định/suy ra khi thiếu dữ liệu và chưa hiệu chuẩn theo dữ liệu doanh nghiệp.")
rewrite_start("• Mở rộng kho tri thức ngữ nghĩa (RAG):", "• Hướng phát triển: đánh giá việc mở rộng truy xuất tri thức nội bộ, chất lượng mô hình, độ an toàn dữ liệu và khả năng hiệu chuẩn dự báo bằng dữ liệu được phép sử dụng.")
rewrite_start("• Đối tượng tính lương:", "• Phạm vi mô hình lương trong đồ án: tính các khoản cho hồ sơ có tham số lương và thuế được cấu hình. Hệ thống chưa có bước phân loại/kiểm tra đầy đủ tình trạng cư trú, loại hợp đồng và mọi trường hợp khấu trừ thuế; không xem các công thức hiện tại là tư vấn hoặc chứng nhận thuế.")
rewrite_start("• Thiết kế cơ sở dữ liệu MongoDB gồm đúng 11 bảng dữ liệu", "• Mã nguồn khai báo 11 Mongoose models/collections cốt lõi. Số lượng collection không tự quyết định hiệu năng truy vấn; hiệu năng còn phụ thuộc chỉ mục, dữ liệu và cách truy vấn.")
rewrite_start("• Mục đích: Tổng hợp ngày công và tính lương chính xác theo Luật Thuế TNCN 2026", "• Mục đích: Tổng hợp ngày công và tính lương theo chính sách/công thức đã cấu hình cho kỳ, cho phép người có quyền rà soát và khóa kỳ.")
rewrite_start("• Mục đích: Hỗ trợ nhân viên hỏi đáp nội quy, đọc phân tích file hợp đồng/bảng lương", "• Mục đích: Hỗ trợ hỏi đáp nội quy, phân tích tệp theo phạm vi định dạng được hỗ trợ và tra cứu một số số liệu cá nhân theo quyền. Nội dung tài liệu tải lên có thể được gửi tới Gemini khi phân tích; câu trả lời AI cần được kiểm tra.")
rewrite_start("+ Nhánh 3 (Tra cứu số liệu cá nhân theo Phương án A):", "+ Nhánh 3 (Tra cứu số liệu cá nhân): Gemini chọn công cụ và tham số; máy chủ kiểm tra quyền, truy vấn dữ liệu trong MongoDB rồi kết xuất bằng mẫu tĩnh. Kết quả truy vấn không gửi lại Gemini trong luồng này.")
rewrite_start("• Các bước thực hiện: Hệ thống gom 6 chỉ số công việc khách quan", "• Các bước thực hiện: Hệ thống lấy sáu đầu vào cho mô hình; một số trường được suy ra/gán mặc định khi hồ sơ thiếu → mô hình logistic tính điểm và chia ba mức theo ngưỡng cấu hình → dashboard hiển thị điểm cùng các yếu tố đóng góp. Đây là chỉ báo tham khảo, không phải xác suất đã hiệu chuẩn hoặc nguyên nhân nhân quả.")
rewrite_start("• Nhân viên (EMPLOYEE): Đăng nhập nội bộ bằng email", "• Nhân viên (EMPLOYEE): Đăng nhập nội bộ bằng email/mật khẩu và yếu tố xác thực bổ sung nếu đã bật; giao diện đăng nhập hiện không hiển thị Passkey hoặc QR. Nhân viên chấm công Kiosk/GPS, gửi đơn, xem phiếu lương và số dư phép, dùng HR AI, cập nhật hồ sơ và quản lý đồng ý mẫu khuôn mặt.")
rewrite_start("1. Nhân viên bước vào vùng quét trước camera Kiosk", "1. Nhân viên đứng trước camera ở vị trí giúp hình ảnh khuôn mặt rõ; ứng dụng không đo khoảng cách thực tế.")
rewrite_start("3. Khi thấy đúng 1 khuôn mặt giữ yên trong 6 khung hình", "3. Khi thấy một khuôn mặt ổn định khoảng 6 khung hình (~0,25 giây), Kiosk lấy vector 128 chiều và gửi tới POST /api/kiosk/check-in kèm x-kiosk-token. Giao diện gửi nonce dạng direct_ và hai vector giống nhau, nên bỏ qua challenge nonce/liveness trong luồng này.")
rewrite_start("• Về trải nghiệm người dùng: Hoàn thiện trọn bộ giao diện", "• Về trải nghiệm người dùng: Báo cáo ghi nhận 22 route và kết quả SUS 82,50/100 trên mẫu khảo sát được mô tả. Đây là kết quả theo lần kiểm tra đó, không bảo đảm mọi trang/thiết bị hiện tại đều ổn định; nội dung sản phẩm gồm Careers, Newsroom, Candidate Portal, Góc học tập và PWA.")
rewrite_start("Toàn bộ bốn trụ cột nghiệp vụ cốt lõi cùng hệ sinh thái trải nghiệm người dùng", "Báo cáo mô tả các phân hệ nghiệp vụ đã xây dựng và môi trường thử nghiệm tại thời điểm lập báo cáo. Một số số liệu là benchmark hoặc UAT theo mẫu; không diễn giải thành xác nhận vận hành ổn định trên production.")
rewrite_start("Động cơ tính lương được cài đặt dưới dạng hàm thuần", "Động cơ có hàm tính toán thuần và bộ phân giải một số chính sách theo ngày hiệu lực. Các khoản giảm trừ, mức trần và phụ cấp được lấy từ cấu hình theo kỳ; hàm PIT hiện dùng biểu thuế năm bậc khai báo trong mã nguồn. Các test đơn vị không tự xác nhận tuân thủ mọi văn bản thuế/bảo hiểm hoặc mọi tình huống thực tế. Mốc khóa được lưu trên phiếu lương; không khẳng định mọi dữ liệu nguồn của kỳ đều bất biến.")
rewrite_start("Phân hệ chấm công hỗ trợ hai phương thức trực tiếp:", "Phân hệ có luồng Kiosk và chấm công GPS. Kiosk dùng face-api.js phát hiện một khuôn mặt, chờ ổn định khoảng sáu khung hình, rồi gửi cùng một vector ở hai trường vStart/vEnd và nonce dạng direct_. Backend bỏ qua challenge với nonce direct_ và chỉ kiểm tra continuity khi hai vector khác nhau; giao diện hiện chưa xác minh người thật. FaceTemplate có encryptedPayload nhưng schema cũng lưu descriptors chưa mã hóa, nên không thể khẳng định toàn bộ vector đã được mã hóa khi lưu.")
rewrite_start("Chatbot nội bộ tích hợp SDK @google/genai", "Chatbot dùng SDK @google/genai cho hội thoại/tool theo cấu hình API. Trong luồng tra cứu lương/phép/công, máy chủ kiểm tra quyền, truy vấn MongoDB và kết xuất bằng mẫu tĩnh mà không gửi kết quả truy vấn lại Gemini. Luồng phân tích tệp riêng có thể gửi văn bản trích xuất tới Gemini. Mô hình dự báo dùng hệ số logistic đã lưu; trường thiếu có thể được mặc định hoặc suy ra, nên kết quả chưa hiệu chuẩn với dữ liệu doanh nghiệp.")
rewrite_start("Giai đoạn hoàn thiện tháng 12/2026 đã nâng cấp đồng bộ toàn bộ 24 trang giao diện", "Giai đoạn hoàn thiện tháng 12/2026 cập nhật các trang Careers, Newsroom, Candidate Portal, Employee Hub và CMS trong phạm vi đã triển khai. Bộ kiểm tra giao diện ghi lại 22 route ở lần chạy cụ thể; không khẳng định toàn bộ 24 trang hoặc mọi tiêu chí WCAG đã được kiểm định đầy đủ.")
rewrite_start("• Cổng tuyển dụng, Careers CMS và Newsroom:", "• Cổng tuyển dụng, Careers CMS và Newsroom: Có trang việc làm công khai, trang chi tiết vị trí, nội dung doanh nghiệp và FAQ/CMS. ATS-lite đối chiếu từ khóa kỹ năng trong hồ sơ với tin tuyển dụng nếu có cấu hình kỹ năng; điểm không xác nhận năng lực. Các bản nháp hồ sơ được lưu qua API theo hồ sơ ứng viên; khả năng xem lại phụ thuộc xác thực và kết nối dịch vụ.")
rewrite_start("• Candidate Portal và Trợ lý nghề nghiệp công khai", "• Candidate Portal và PeopleAI Career: Cổng cho phép ứng viên xác thực qua email để xem hồ sơ/lịch phỏng vấn và phản hồi lịch theo các lựa chọn được hỗ trợ. Trợ lý công khai chỉ cung cấp thông tin nghề nghiệp/careers đã công bố; cần cấu hình nội dung và dịch vụ tương ứng.")

# Remove duplicate citation strings introduced while consolidating paragraphs.
for p in doc.paragraphs:
    if "[14][14]" in p.text:
        p.runs[0].text = p.text.replace("[14][14]", "[14]")
        for r in p.runs[1:]: r.text = ""

def rewrite_cell(table_index, row_index, col_index, text):
    try:
        p = doc.tables[table_index].rows[row_index].cells[col_index].paragraphs[0]
    except Exception:
        return
    if p.runs:
        p.runs[0].text = text
        for r in p.runs[1:]: r.text = ""
    else: p.add_run(text)

# Use-case and schema tables are part of the supplied report and need the same
# factual corrections as the narrative sections.
rewrite_cell(8, 2, 1, "Cho phép nhân viên ghi nhận lượt vào/ra bằng phát hiện một khuôn mặt tại Kiosk, trích xuất vector 128 chiều và đối chiếu với mẫu có đồng ý. Luồng giao diện hiện gửi vector trực tiếp, chưa thực hiện thử thách chớp mắt/quay đầu để xác minh người thật.")
for row_index in range(len(doc.tables[8].rows)):
    for col_index in range(len(doc.tables[8].rows[row_index].cells)):
        try: old = doc.tables[8].rows[row_index].cells[col_index].text
        except Exception: continue
        if "cử động tự nhiên" in old or "chớp mắt" in old or "quay đầu" in old:
            rewrite_cell(8, row_index, col_index, "Kiosk phát hiện một khuôn mặt, đợi ổn định khoảng 6 khung hình, lấy vector 128 chiều và gửi máy chủ đối chiếu; giao diện hiện chưa gọi challenge liveness.")

rewrite_cell(13, 2, 1, "Ứng viên nộp CV trực tuyến; ATS-lite đối chiếu từ khóa kỹ năng trong hồ sơ với yêu cầu vị trí nếu tin tuyển dụng có cấu hình. Điểm so khớp không xác nhận năng lực và không thay thế đánh giá của nhà tuyển dụng.")
for row_index in range(len(doc.tables[13].rows)):
    for col_index in range(len(doc.tables[13].rows[row_index].cells)):
        try: old = doc.tables[13].rows[row_index].cells[col_index].text
        except Exception: continue
        if "Bộ chấm CV AI" in old or "điểm AI chấm" in old or "AI tự động chấm điểm" in old:
            rewrite_cell(13, row_index, col_index, "Hệ thống đối chiếu các cụm từ kỹ năng trong CV/hồ sơ với danh sách kỹ năng yêu cầu, ghi điểm so khớp và kỹ năng tìm thấy/còn thiếu để HR tham khảo; không kết luận năng lực hoặc tự quyết định tuyển/loại.")

for row_index in range(len(doc.tables[20].rows)):
    for col_index in range(len(doc.tables[20].rows[row_index].cells)):
        try: old = doc.tables[20].rows[row_index].cells[col_index].text
        except Exception: continue
        if "descriptors" in old:
            rewrite_cell(20, row_index, col_index, "descriptors: các vector 128 chiều. Schema lưu trường này cùng encryptedPayload; hook pre-save tạo encryptedPayload nhưng không xóa descriptors, nên dữ liệu có thể còn bản rõ trong MongoDB.")
        elif "encryptedPayload" in old:
            rewrite_cell(20, row_index, col_index, "encryptedPayload: chuỗi AES-256-GCM được tạo trước khi lưu; không thay thế việc loại bỏ trường descriptors bản rõ.")

# Keep the FaceTemplate schema's actual field names while explaining their risk.
rewrite_cell(20, 3, 0, "descriptors")
rewrite_cell(20, 3, 2, "Các vector 128 chiều nằm trong trường descriptors. Schema còn có encryptedPayload; hook pre-save tạo payload mã hóa nhưng không xóa descriptors, nên vector có thể còn bản rõ trong MongoDB.")
rewrite_cell(20, 4, 0, "encryptedPayload")
rewrite_cell(20, 4, 2, "Chuỗi AES-256-GCM được tạo trước khi lưu; không thay thế việc loại bỏ trường descriptors bản rõ.")

rewrite_cell(28, 6, 2, "Danh sách hồ sơ ứng viên gồm thông tin liên hệ, CV, kỹ năng, kinh nghiệm/dự án, trạng thái, lịch phỏng vấn và các trường aiScore/aiSummary/aiScreening. Điểm hiện được tính bằng đối chiếu từ khóa kỹ năng theo yêu cầu tuyển dụng; tên trường AI không có nghĩa là mô hình ngôn ngữ đánh giá năng lực.")
rewrite_cell(29, 4, 1, "face-api.js (đang dùng); MediaPipe chỉ là tài liệu tham khảo")
rewrite_cell(29, 4, 2, "Kiosk phát hiện khuôn mặt và lấy vector 128 chiều; luồng hiện tại chưa chạy challenge liveness. Mẫu lưu có encryptedPayload nhưng schema cũng còn descriptors bản rõ.")
rewrite_cell(29, 5, 1, "@google/genai, Gemini, hồi quy logistic")
rewrite_cell(29, 5, 2, "Gemini hỗ trợ chat/tool và xếp hạng tìm kiếm nghề nghiệp khi bật; ATS hồ sơ ứng viên dùng đối chiếu từ khóa. Mô hình nghỉ việc dùng hệ số logistic đã lưu, có giá trị suy ra/mặc định khi thiếu dữ liệu.")
rewrite_cell(29, 6, 2, "Jest, Supertest, Playwright và Grafana k6; số lượng và kết quả test phải gắn với lần chạy cụ thể, không suy ra chất lượng production.")

# Refresh test-result table against the latest test artifact and distinguish
# offline experiments from behavior in the running product.
rewrite_cell(30, 1, 1, "27 test suites theo kết quả chạy được lưu trong hồ sơ dự án")
rewrite_cell(30, 1, 2, "27/27 suites, 273/273 tests đạt trong lần chạy ghi nhận; không chứng minh không còn lỗi.")
rewrite_cell(30, 1, 3, "Đạt trong phạm vi test đã chạy")
rewrite_cell(30, 2, 1, "22 ca kiểm thử phép tính và dữ liệu seed mô phỏng")
rewrite_cell(30, 2, 2, "Các ca kiểm thử phép tính đạt theo kết quả kiểm thử; dữ liệu 50 hồ sơ là dữ liệu seed/mô phỏng. Không xem đối chiếu này là xác nhận pháp lý hoặc đo năng suất thực tế.")
rewrite_cell(30, 2, 3, "Đạt trong phạm vi bộ ca")
rewrite_cell(30, 3, 1, "Thử nghiệm spike vector trên mẫu giới hạn; luồng Kiosk hiện tại")
rewrite_cell(30, 3, 2, "Thử nghiệm vector chỉ phản ánh mẫu và thiết bị đã đo; không có thử nghiệm liveness đang chạy trong UI, nên không kết luận chặn giả mạo 2D.")
rewrite_cell(30, 3, 3, "Chỉ tham khảo; cần kiểm thử lại")
rewrite_cell(30, 4, 2, "Kết quả benchmark 130 prompt được ghi trong tài liệu thử nghiệm; P95 21,30 ms chỉ áp dụng tập câu hỏi/môi trường đó. Truy vấn nghiệp vụ không gửi kết quả lại Gemini; phân tích tệp có thể gửi văn bản trích xuất tới Gemini.")
rewrite_cell(30, 5, 2, "AUC 0,7160 và các chỉ số khác là kết quả trên tập IBM thử nghiệm; không đại diện cho dự báo đã hiệu chuẩn trên dữ liệu công ty. Thời gian dưới 0,005 ms chưa được xác nhận trên toàn luồng giao diện.")
rewrite_cell(31, 3, 2, "Kiosk dùng face-api.js để phát hiện khuôn mặt và đối chiếu vector; chưa tích hợp thử thách liveness trong giao diện.")
rewrite_cell(5, 6, 1, "Kiosk dùng face-api.js phát hiện một khuôn mặt, chờ ổn định khoảng sáu khung hình (~0,25 giây), lấy vector 128 chiều và gửi máy chủ đối chiếu. Giao diện hiện chưa xác minh người thật; thời gian xử lý tùy thiết bị. Có chế độ tự động/vào ca/tan ca và thẻ kết quả.")
rewrite_cell(5, 7, 1, "Giao diện di động hiện dùng GPS để chấm công theo vị trí được cấu hình. Máy chủ có API QR riêng, nhưng luồng này chưa được nối thành lựa chọn trên giao diện di động.")
rewrite_cell(5, 9, 1, "Tính tổng thu nhập, các khoản chịu/miễn thuế, bảo hiểm và thực nhận theo công thức cùng cấu hình chính sách của kỳ. Hỗ trợ khóa kỳ. Kết quả test đơn vị không tự xác nhận tuân thủ luật; cần rà soát cấu hình và công thức trước khi áp dụng.")
rewrite_cell(5, 10, 1, "Hỗ trợ hỏi đáp, một số truy vấn nghiệp vụ và phân tích tệp. Với truy vấn lương/phép/công, máy chủ kiểm tra quyền, lấy dữ liệu và dựng câu trả lời từ mẫu; kết quả không gửi lại Gemini. Nội dung tệp phân tích có thể được gửi tới Gemini và cần người dùng kiểm tra.")
rewrite_cell(5, 12, 1, "Đăng tin tuyển dụng, tiếp nhận CV và tính điểm đối chiếu từ khóa kỹ năng khi yêu cầu kỹ năng được cấu hình. Điểm không đánh giá năng lực tổng thể; nhà tuyển dụng xem hồ sơ, quyết định trạng thái và gửi thư mời qua SMTP cấu hình được.")
rewrite_cell(7, 2, 2, "- Quản lý hồ sơ nhân viên, hợp đồng và đăng ký mẫu khuôn mặt có đồng ý. - Duyệt bước 2 các loại đơn theo quy tắc hệ thống. - Tính/chốt kỳ lương và xem báo cáo dự báo tham khảo. - Quản lý tin tuyển dụng, rà soát đối chiếu từ khóa ATS-lite, đặt lịch phỏng vấn và gửi email qua SMTP cấu hình được. - Đổi/khôi phục mật khẩu qua email OTP.")
rewrite_cell(7, 4, 2, "- Chấm công tại Kiosk hoặc qua GPS trên giao diện di động; API QR riêng chưa được nối vào luồng này. - Xem/cập nhật hồ sơ, hợp đồng và số dư phép; gửi đơn và xem phiếu lương của mình. - Hỏi HR AI và tải tệp được hỗ trợ để nhận tóm tắt/nhận xét; nội dung tệp có thể được gửi tới Gemini và cần kiểm tra. - Đổi/khôi phục mật khẩu qua email OTP.")
rewrite_cell(13, 4, 1, "Ban Giám đốc (CEO), ATS-lite đối chiếu từ khóa kỹ năng, dịch vụ Email SMTP")
rewrite_cell(13, 6, 1, "Hồ sơ ứng viên được lưu kèm điểm so khớp từ khóa nếu có cấu hình kỹ năng; khi nhà tuyển dụng mời phỏng vấn, hệ thống lưu lịch và gửi email theo cấu hình SMTP.")
rewrite_cell(13, 12, 1, "Hệ thống đối chiếu từ khóa kỹ năng trong hồ sơ/CV với yêu cầu của tin nếu có cấu hình; ghi điểm, kỹ năng tìm thấy/còn thiếu để HR tham khảo. Điểm không xác nhận năng lực.")
rewrite_cell(13, 13, 1, "Hiển thị danh sách hồ sơ theo vị trí cùng trạng thái và điểm so khớp từ khóa (nếu có), không phải đánh giá năng lực do mô hình AI tạo.")
rewrite_cell(13, 14, 1, "Cập nhật trạng thái và lịch phỏng vấn, gửi email qua SMTP cấu hình được (mặc định Gmail).")
rewrite_cell(29, 3, 2, "Giao diện theo thiết kế responsive; số route, chủ đề, tài nguyên và mức tương thích phải gắn với lần kiểm thử cụ thể. Không khẳng định PWA hoạt động offline hoặc đạt toàn bộ WCAG khi chưa có kết quả kiểm tra tương ứng.")
rewrite_cell(30, 3, 0, "Thử nghiệm vector FaceID (không phải liveness UI)")
rewrite_cell(17, 1, 0, "+ verifyLivenessContinuity(vStart, vEnd): ContinuityResult (hàm/backend có tồn tại; giao diện Kiosk hiện chưa gọi challenge này)")

# Fix all remaining summary-table statements that still describe the former design.
for ti, table in enumerate(doc.tables):
    for ri, row in enumerate(table.rows):
        for ci, cell in enumerate(row.cells):
            value = cell.text
            if "otpHash (SHA-256)" in value:
                rewrite_cell(ti, ri, ci, value.replace("otpHash (SHA-256)", "otpHash (bcrypt)").replace("hạn 10 phút", "hạn 15 phút"))
            elif "có hạn trong 10 phút" in value:
                rewrite_cell(ti, ri, ci, value.replace("có hạn trong 10 phút", "có hạn trong 15 phút").replace("qua Gmail SMTP", "qua SMTP cấu hình được (mặc định Gmail)"))
            elif "đã qua AI chấm điểm" in value:
                rewrite_cell(ti, ri, ci, value.replace("đã qua AI chấm điểm", "đã được ATS-lite đối chiếu từ khóa kỹ năng"))
            elif "AI tự động chấm điểm độ phù hợp" in value:
                rewrite_cell(ti, ri, ci, value.replace("AI tự động chấm điểm độ phù hợp", "ATS-lite đối chiếu từ khóa kỹ năng để HR tham khảo"))
            elif "Bộ chấm CV AI đọc nội dung hồ sơ" in value:
                rewrite_cell(ti, ri, ci, "ATS-lite đối chiếu cụm từ kỹ năng trong hồ sơ/CV với danh sách kỹ năng của vị trí; điểm so khớp không xác nhận năng lực hoặc tự quyết định tuyển dụng.")
            elif "điểm AI chấm" in value:
                rewrite_cell(ti, ri, ci, value.replace("điểm AI chấm", "điểm đối chiếu từ khóa kỹ năng ATS-lite"))
            elif "GPS/mã QR trên điện thoại" in value:
                rewrite_cell(ti, ri, ci, value.replace("GPS/mã QR trên điện thoại", "GPS trên giao diện di động; API QR riêng chưa được nối vào luồng hiện tại"))

# Correct remaining narrative descriptions and avoid stale AI/security promises.
for p in doc.paragraphs:
    if p.text.startswith("• frontend.kiosk_biometric:"):
        replace_para(p)
        p.runs[0].text = "• frontend.kiosk_biometric: Giao diện dùng face-api.js phát hiện khuôn mặt và gửi vector 128 chiều; luồng hiện tại chưa xác minh người thật qua challenge liveness."
    elif p.text.startswith("• Hệ thống chủ đề, Đăng nhập, PWA và Visual Lab"):
        p.clear()
        p.add_run("• Hệ thống chủ đề, Đăng nhập, PWA và Visual Lab (/design-system): Hệ thống có các chủ đề giao diện và khu vực PWA. Đăng nhập nội bộ dùng email/mật khẩu, có OTP khôi phục mật khẩu; màn hình hiện tại không hiển thị lựa chọn Passkey hoặc QR. Các con số về số chủ đề/tài nguyên cần đối chiếu với danh mục hiện hành.")
    elif p.text.startswith("Luồng trao đổi thông điệp — Quên mật khẩu"):
        replace_para(p)

# Explicit corrections to process/use-case descriptions that are too detailed to
# safely fix with phrase-level replacement alone.
for p in doc.paragraphs:
    if p.text.startswith("• Các bước thực hiện: Nhân viên đứng cách camera"):
        p.runs[0].text = "• Các bước thực hiện: Nhân viên đứng ở vị trí giúp camera thu được khuôn mặt rõ → Kiosk phát hiện một khuôn mặt ổn định khoảng 6 khung hình (~0,25 giây), lấy vector 128 chiều và gửi máy chủ → máy chủ đối chiếu mẫu, xác định lượt vào/ra và ghi nhận kết quả. Luồng giao diện hiện chưa gọi challenge chớp mắt/quay đầu; khoảng cách đứng không được đo tự động."
        for r in p.runs[1:]: r.text = ""
    elif p.text.startswith("2. Trình duyệt Kiosk đọc khung hình liên tục"):
        p.runs[0].text = "2. Trình duyệt Kiosk đọc khung hình, phát hiện mặt bằng face-api.js, vẽ điểm mốc và khung hướng dẫn."
        for r in p.runs[1:]: r.text = ""
    elif p.text.startswith("5. [Dừng gọi AI] Máy chủ ngắt luồng kết nối Gemini"):
        p.runs[0].text = "5. Máy chủ dùng thông tin người dùng đã xác thực để kiểm tra quyền, truy vấn phiếu lương của chính người đó và kết xuất mẫu tĩnh; kết quả truy vấn không gửi lại Gemini. Luồng phân tích tệp là ngoại lệ riêng có thể gửi văn bản trích xuất tới Gemini."
        for r in p.runs[1:]: r.text = ""

def clean_paragraph(index, text):
    p = doc.paragraphs[index]
    p.clear()
    p.add_run(text)

clean_paragraph(130, "ReactJS là thư viện JavaScript dùng để xây dựng giao diện web [14]. React tổ chức màn hình thành các component; cơ chế cập nhật giao diện không bảo đảm tốc độ cố định như 60 khung hình/giây, vì hiệu năng còn phụ thuộc thiết bị, dữ liệu và cách triển khai.")
clean_paragraph(162, "1.2.4. Công nghệ và thư viện AI (face-api.js, Google Gemini, Scikit-learn)")
clean_paragraph(163, "a. Phát hiện và đối chiếu khuôn mặt bằng face-api.js")
clean_paragraph(165, "Giao diện Kiosk hiện dùng face-api.js để phát hiện khuôn mặt, lấy 68 điểm mốc và vector mô tả 128 chiều. MediaPipe Face Landmarker được nêu như công nghệ tham khảo, không phải thư viện đang chạy trong luồng Kiosk.")
clean_paragraph(169, "EAR (Eye Aspect Ratio), MAR (Mouth Aspect Ratio) và góc quay đầu là các chỉ số có thể dùng trong một hệ thống liveness. Kiosk hiện tại không tính các chỉ số này để xác minh người thật.")
clean_paragraph(173, "+ Góc quay đầu (Yaw, Pitch, Roll) là kỹ thuật tham khảo để ước lượng tư thế đầu; Kiosk hiện tại không yêu cầu người dùng quay đầu và không dùng phép đo này để kết luận người thật [8].")
clean_paragraph(182, "Khi nhân viên hỏi về phiếu lương, Gemini chọn công cụ và tham số. Máy chủ kiểm tra quyền, truy vấn dữ liệu rồi dựng phản hồi từ mẫu tĩnh; kết quả truy vấn không được gửi lại Gemini. Chức năng phân tích tệp là luồng riêng và có thể gửi văn bản trích xuất tới Gemini nếu API được cấu hình [4].")
clean_paragraph(189, "Mô hình hồi quy logistic được huấn luyện/đánh giá ngoại tuyến trên IBM HR Attrition [11]. Dịch vụ hiện chạy hệ số đã lưu trong mã nguồn; khi hồ sơ thiếu trường, một số giá trị được mặc định hoặc suy ra, nên kết quả chưa được hiệu chuẩn bằng dữ liệu doanh nghiệp thực tế.")
clean_paragraph(190, "Sáu đầu vào gồm làm thêm giờ, năm làm tại công ty, tổng kinh nghiệm, thu nhập, số công ty từng làm và khoảng cách đi làm. Việc không dùng giới tính, tuổi hoặc tình trạng hôn nhân không tự chứng minh mô hình không thiên lệch hoặc tuân thủ đầy đủ quy định [3, 10].")
clean_paragraph(196, "Chương 1 giới thiệu các vấn đề quản lý nhân sự và công nghệ liên quan. Mã nguồn hiện dùng React/TypeScript, Node.js/Express, MongoDB/Mongoose, face-api.js cho nhận diện khuôn mặt, Gemini cho một số chức năng AI và mô hình logistic với hệ số đã lưu cho chỉ báo nghỉ việc. MediaPipe chỉ là công nghệ tham khảo, không phải luồng liveness của Kiosk [14][13][12][8][9].")
clean_paragraph(227, "• Mục đích: Tổng hợp ngày công và tính lương theo chính sách/công thức đã cấu hình cho kỳ, cho phép người có quyền rà soát và khóa kỳ.")
clean_paragraph(231, "• Mục đích: Hỗ trợ hỏi đáp nội quy, phân tích tệp theo định dạng được hỗ trợ và tra cứu một số số liệu cá nhân theo quyền. Nội dung tài liệu tải lên có thể được gửi tới Gemini khi phân tích; câu trả lời AI cần được kiểm tra.")
clean_paragraph(235, "+ Nhánh 3 (Tra cứu số liệu cá nhân): Gemini chọn công cụ và tham số; máy chủ kiểm tra quyền, truy vấn dữ liệu trong MongoDB rồi kết xuất bằng mẫu tĩnh. Kết quả truy vấn không gửi lại Gemini trong luồng này.")
clean_paragraph(239, "• Các bước thực hiện: Hệ thống lấy sáu đầu vào cho mô hình; một số trường được suy ra/gán mặc định khi hồ sơ thiếu → mô hình logistic tính điểm và chia ba mức theo ngưỡng cấu hình → dashboard hiển thị điểm cùng các yếu tố đóng góp. Đây là chỉ báo tham khảo, không phải xác suất đã hiệu chuẩn hoặc nguyên nhân nhân quả.")
clean_paragraph(243, "• Các bước thực hiện: Ứng viên nộp CV trên cổng công khai → ATS-lite đối chiếu từ khóa kỹ năng trong hồ sơ với yêu cầu vị trí nếu có cấu hình kỹ năng → nhà tuyển dụng xem hồ sơ và tự quyết định bước tiếp theo, đặt lịch phỏng vấn và gửi thư qua SMTP theo cấu hình (mặc định Gmail). Điểm so khớp không xác nhận năng lực.")
clean_paragraph(256, "• Nhân viên (EMPLOYEE): Đăng nhập bằng email/mật khẩu, có thể nhập yếu tố xác thực bổ sung nếu được bật; giao diện đăng nhập hiện không hiển thị Passkey hoặc QR. Chấm công Kiosk/GPS, gửi đơn, xem phiếu lương và số dư phép, dùng HR AI, cập nhật hồ sơ và quản lý đồng ý mẫu khuôn mặt.")
clean_paragraph(302, "1. Nhân viên đứng trước camera ở vị trí giúp hình ảnh khuôn mặt rõ; ứng dụng không đo khoảng cách thực tế.")
clean_paragraph(303, "2. Trình duyệt Kiosk đọc khung hình, phát hiện mặt bằng face-api.js, vẽ điểm mốc và khung hướng dẫn.")
clean_paragraph(304, "3. Khi thấy một khuôn mặt ổn định khoảng 6 khung hình (~0,25 giây), Kiosk gửi vector 128 chiều tới POST /api/kiosk/check-in kèm x-kiosk-token. Giao diện gửi nonce dạng direct_ và hai vector giống nhau, nên bỏ qua challenge nonce/liveness trong luồng này.")
clean_paragraph(424, "Các hình ở phần này là wireframe/đề xuất bố cục, không phải toàn bộ tính năng đã triển khai. Giao diện chấm công di động hiện dùng GPS; Kiosk dùng face-api.js phát hiện khuôn mặt và gửi vector trực tiếp để máy chủ đối chiếu, chưa có thử thách liveness.")
clean_paragraph(480, "Báo cáo mô tả các phân hệ nghiệp vụ đã xây dựng và môi trường thử nghiệm tại thời điểm lập báo cáo. Một số số liệu là benchmark hoặc UAT theo mẫu, không xác nhận hệ thống vận hành ổn định trên production.")
clean_paragraph(482, "Động cơ có hàm tính toán thuần và bộ phân giải một số chính sách theo ngày hiệu lực. Các khoản giảm trừ, mức trần và phụ cấp được lấy từ cấu hình theo kỳ; hàm PIT hiện dùng biểu thuế năm bậc khai báo trong mã nguồn. Test đơn vị không tự xác nhận tuân thủ mọi văn bản thuế/bảo hiểm hoặc mọi tình huống thực tế. Mốc khóa được lưu trên phiếu lương; không khẳng định mọi dữ liệu nguồn của kỳ đều bất biến.")
clean_paragraph(487, "4.2.2. Kiosk nhận diện khuôn mặt và chấm công GPS")
clean_paragraph(488, "Phân hệ có luồng Kiosk và chấm công GPS. Kiosk dùng face-api.js phát hiện một khuôn mặt, chờ ổn định khoảng sáu khung hình, rồi gửi cùng một vector ở vStart/vEnd và nonce dạng direct_. Backend bỏ qua challenge với nonce direct_ và chỉ kiểm tra continuity khi hai vector khác nhau; giao diện hiện chưa xác minh người thật. FaceTemplate có encryptedPayload nhưng schema cũng lưu descriptors chưa mã hóa.")
clean_paragraph(492, "Chatbot dùng SDK @google/genai cho hội thoại/tool theo cấu hình API. Trong luồng tra cứu lương/phép/công, máy chủ kiểm tra quyền, truy vấn MongoDB và kết xuất bằng mẫu tĩnh mà không gửi kết quả truy vấn lại Gemini. Luồng phân tích tệp riêng có thể gửi văn bản trích xuất tới Gemini. Mô hình nghỉ việc dùng hệ số logistic đã lưu; trường thiếu có thể được mặc định hoặc suy ra, nên kết quả chưa được hiệu chuẩn với dữ liệu doanh nghiệp.")
clean_paragraph(496, "Giai đoạn hoàn thiện tháng 12/2026 cập nhật các trang Careers, Newsroom, Candidate Portal, Employee Hub và CMS trong phạm vi đã triển khai. Bộ kiểm tra giao diện ghi nhận 22 route ở lần chạy cụ thể; không khẳng định toàn bộ 24 trang hoặc mọi tiêu chí WCAG đã được kiểm định đầy đủ.")
clean_paragraph(497, "• Hệ thống chủ đề, Đăng nhập, PWA và Visual Lab (/design-system): Các chủ đề giao diện và khu vực PWA được cung cấp trong ứng dụng. Đăng nhập nội bộ dùng email/mật khẩu, có OTP khôi phục mật khẩu; màn hình hiện tại không hiển thị lựa chọn Passkey hoặc QR. Số chủ đề/tài nguyên cần đối chiếu với danh mục hiện hành.")
clean_paragraph(498, "• Cổng tuyển dụng, Careers CMS và Newsroom: Có trang việc làm công khai, trang chi tiết vị trí, nội dung doanh nghiệp và FAQ/CMS. ATS-lite đối chiếu từ khóa kỹ năng trong hồ sơ với tin tuyển dụng nếu có cấu hình; điểm không xác nhận năng lực. Hồ sơ và bản nháp được lưu qua API theo ứng viên; khả năng xem lại phụ thuộc xác thực và kết nối dịch vụ.")
clean_paragraph(499, "• Candidate Portal và PeopleAI Career: Cổng cho phép ứng viên xác thực qua email để xem hồ sơ/lịch phỏng vấn và phản hồi lịch theo các lựa chọn được hỗ trợ. Trợ lý công khai chỉ cung cấp thông tin careers đã công bố.")

# Enable updating Word fields on open; Word automation is unavailable in this session.
settings = doc.settings.element
update = settings.find(qn("w:updateFields"))
if update is None:
    update = OxmlElement("w:updateFields")
    settings.append(update)
update.set(qn("w:val"), "true")

doc.save(path)
print("Updated attached report copy; paragraphs=%d tables=%d" % (len(doc.paragraphs), len(doc.tables)))
