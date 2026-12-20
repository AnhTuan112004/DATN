from pathlib import Path
from docx import Document
from docx.oxml.ns import qn
import re,io
files=[next(Path('C:/Users/nguye/Downloads').glob('PL05* (1).docx')),next(Path().glob('231*PL05.docx'))]
m,d=map(Document,files)
from docx.shared import Pt,Cm,RGBColor
from docx.oxml import OxmlElement as E
from docx.text.paragraph import Paragraph
from copy import deepcopy
from PIL import Image
P=d.paragraphs;T=d.tables
def drop(x):
 el=x._element
 if el.getparent() is not None:el.getparent().remove(el)
def replace(i,txt,style=None):
 p=P[i];p.text=txt
 if style:p.style=style
 return p
def pre(i,txt,style='Normal'):
 p=P[i].insert_paragraph_before(txt,style)
 return p
def erase(a,b):
 for i in range(a,b+1):drop(P[i])
def lines(s):
 for l in s.strip().splitlines():
  i,v=l.split(' ',1);replace(int(i),v)
lines("""190 MỞ ĐẦU
194 Thứ hai là việc tổng hợp tiền lương. Khi một nhân viên nghỉ nửa ngày hoặc bổ sung giờ làm sau khi bảng công đã được lập, người phụ trách phải xác định khoản nào cần tính lại. Nếu các phòng ban lưu những phiên bản khác nhau, nhân viên khó kiểm tra vì sao thu nhập thực nhận thay đổi.
195 Thứ ba là phạm vi tiếp cận thông tin. Nhân viên có nhu cầu xem phiếu lương của mình, trong khi người quản lý cần số liệu của bộ phận. Việc chia sẻ cùng một bảng tính cho cả hai nhóm có thể làm lộ thông tin của những người ngoài phạm vi quản lý.
199 Mục tiêu của đề tài là xây dựng ứng dụng quản lý nhân sự trên nền web, trong đó hồ sơ nhân viên liên kết với bảng công, đơn nghỉ và phiếu lương. Người sử dụng được tra cứu thông tin theo vai trò và phạm vi công việc.
201 Về chấm công, hệ thống cần ghi nhận thời điểm vào và ra, phân biệt trường hợp chưa đăng ký khuôn mặt với trường hợp chưa xác minh được người thật. Khi sử dụng định vị, nhân viên cần biết yêu cầu có được chấp nhận tại vị trí hiện tại hay không.
204 Về tiền lương, người phụ trách cần tổng hợp ngày công theo kỳ, kiểm tra các khoản cộng và khấu trừ, đối chiếu số tiền thực nhận với bảng tham chiếu rồi khóa kỳ đã duyệt.
208 Về tra cứu, nhân viên có thể hỏi về nội quy và dữ liệu cá nhân. Hệ thống phải giới hạn kết quả theo quyền của tài khoản đang đăng nhập, kể cả khi câu hỏi đề cập tới người khác.
211 Về tuyển dụng, ứng viên có thể tìm việc, nộp hồ sơ và theo dõi lịch phỏng vấn. Bộ phận nhân sự có thể kiểm tra kỹ năng khớp với yêu cầu của vị trí và xem xét từng hồ sơ trước khi đưa ra quyết định.
213 Về phân tích nhân sự, đề tài đánh giá khả năng sử dụng dữ liệu công việc để ước lượng nguy cơ thôi việc. Kết quả dự báo được xem xét cùng số trường hợp bị bỏ sót và số trường hợp cảnh báo nhầm.
218 Phạm vi nghiệp vụ gồm quản lý hồ sơ và phòng ban, chấm công, xử lý đơn, tính lương, tuyển dụng, công bố thông tin và hỗ trợ tra cứu. Đề tài xem xét cả người dùng nội bộ và ứng viên bên ngoài doanh nghiệp.
219 Phần tính lương dừng ở việc lập, đối chiếu và khóa bảng lương theo cấu hình thử nghiệm. Đề tài không thực hiện chuyển khoản ngân hàng hay nộp hồ sơ quyết toán thuế.
221 Kiosk sử dụng camera thông thường trên trình duyệt. Phạm vi đánh giá chưa bao gồm camera hồng ngoại hoặc cảm biến chiều sâu.
222 Đồ án sử dụng dữ liệu thử nghiệm để đối chiếu nghiệp vụ và một tập dữ liệu riêng để đánh giá dự báo thôi việc. Dữ liệu mô phỏng không phản ánh tỷ lệ sai sót khi triển khai tại doanh nghiệp.
223 Đối với dữ liệu khuôn mặt, đề tài xem xét việc lấy mẫu có sự đồng ý, phê duyệt và sử dụng mẫu để đối chiếu. Khả năng phát hiện ảnh in và video phát lại cần được đo trên từng nhóm thiết bị.
234 5. Bố cục của đề tài
242 1.1 Tổng quan về đề tài
266 3. Sai lệch khi thay đổi chính sách tính lương
267 Chính sách áp dụng có thể khác nhau giữa các kỳ. Nếu kế toán dùng tham số hiện tại để tính lại một tháng trước đó, cùng một dữ liệu công có thể dẫn đến hai kết quả khác nhau.
268 Ví dụ, khi điều chỉnh một ngày nghỉ không lương, người phụ trách cần kiểm tra đồng thời số ngày công, thu nhập tính theo thời gian và các khoản khấu trừ liên quan. Việc đối chiếu chỉ dựa trên tổng số tiền cuối kỳ khó chỉ ra bước phát sinh sai lệch.
274 4. Phạm vi sử dụng dữ liệu cá nhân
275 Hồ sơ nhân viên chứa nhiều nhóm dữ liệu có mục đích sử dụng khác nhau. Người duyệt nghỉ cần biết thời gian vắng mặt nhưng không cần đọc mẫu sinh trắc học. Việc xác định người được truy cập và mục đích xử lý là cơ sở để phân tích yêu cầu bảo vệ dữ liệu [4].
281 1.2 Nền tảng công nghệ
288 TypeScript bổ sung kiểu dữ liệu cho JavaScript. Trong giao diện quản lý nhân sự, khai báo kiểu giúp phát hiện trường bị thiếu hoặc tên thuộc tính bị viết sai khi biên dịch. Dữ liệu do máy khách gửi lên vẫn cần được kiểm tra ở máy chủ.
297 Express tiếp nhận yêu cầu HTTP và chuyển yêu cầu tới hàm xử lý tương ứng. Với các tuyến nội bộ, máy chủ kiểm tra phiên đăng nhập và quyền truy cập trước khi thực hiện nghiệp vụ.
310 b. Ánh xạ dữ liệu bằng Mongoose
311 Mỗi mô hình Mongoose quy định các trường, kiểu dữ liệu và điều kiện kiểm tra của tài liệu. Bảng 1.1 liệt kê tên các tập hợp dữ liệu mà Mongoose ánh xạ từ 11 mô hình của ứng dụng.
314 Bảng 1.1. Các tập hợp dữ liệu trong MongoDB
334 b. Xử lý câu hỏi bằng Gemini
336 Khi người dùng hỏi về phiếu lương, máy chủ xác định tài khoản từ phiên đăng nhập và kiểm tra quyền trước khi tra cứu. Với chức năng này, máy chủ đưa số liệu vào mẫu trả lời. Khi người dùng yêu cầu phân tích tài liệu, nội dung trích xuất có thể được gửi tới Gemini. Hai trường hợp khác nhau về dữ liệu mà dịch vụ bên ngoài tiếp nhận.
338 Hình 1.13. Trình tự xử lý câu hỏi tra cứu dữ liệu cá nhân
349 Tổng kết chương 1
357 Các chức năng được nhóm theo công việc của người dùng. Bảng 2.1 nêu kết quả mà mỗi chức năng cần cung cấp. Điều kiện thực hiện, các bước xử lý và tình huống ngoại lệ được phân tích tại mục 2.2.
371 1. Chấm công bằng khuôn mặt
372 Nhân viên đứng trước thiết bị đã được cấu hình tại điểm chấm công. Người phụ trách nhân sự hoặc giám đốc quản lý thiết bị và lựa chọn chế độ.
373 Mục đích của quy trình là ghi nhận đúng người và thời điểm, đồng thời hạn chế việc ghi công từ ảnh hoặc đoạn phim phát lại.
374 Kiosk đối chiếu khuôn mặt với mẫu đã duyệt. Nếu tìm được mẫu phù hợp, thiết bị tiếp tục kiểm tra dấu hiệu người thật. Máy chủ kiểm tra yêu cầu trước khi ghi công. Việc rời khung hình chỉ kết thúc lượt quét.
445 2.3 Biểu đồ tuần tự
447 2.3.1 Chấm công tại kiosk
449 Hình 2.8. Trình tự gửi và xử lý yêu cầu chấm công
457 2.3.2 Tính lương và khóa kỳ lương
459 Hình 2.9. Trình tự tính lương và khóa kỳ
466 2.3.3 Tra cứu thông tin qua trợ lý nhân sự
468 Hình 2.10. Trình tự tra cứu thông tin theo quyền của người hỏi
476 2.4 Biểu đồ hoạt động
478 2.4.1 Phê duyệt đơn nghỉ phép
480 Hình 2.11. Các bước phê duyệt đơn nghỉ phép
485 2.4.2 Dự báo nguy cơ thôi việc
487 Hình 2.12. Xử lý dữ liệu và phân nhóm nguy cơ thôi việc
493 2.4.3 Tiếp nhận hồ sơ và mời phỏng vấn
495 Hình 2.13. Quy trình tiếp nhận hồ sơ và mời phỏng vấn
501 Tổng kết chương 2
508 Hình 3.1 phân nhóm các thành phần theo trách nhiệm. Giao diện trình bày dữ liệu và tiếp nhận thao tác. Máy chủ kiểm tra quyền và áp dụng quy tắc nghiệp vụ. Các mô hình Mongoose mô tả cách truy cập dữ liệu trong MongoDB.
509 Ví dụ, khi người dùng gửi đơn nghỉ, trình duyệt chuyển thông tin tới máy chủ. Máy chủ lấy danh tính từ phiên đăng nhập, kiểm tra nội dung đơn và ghi trạng thái ban đầu. Giao diện nhận kết quả để hiển thị cho người gửi.
510 Các chức năng công khai như xem tin tuyển dụng có phạm vi truy cập riêng. Màn hình quản trị yêu cầu quyền phù hợp trước khi người dùng có thể thay đổi trạng thái hồ sơ.
513 Hình 3.1. Các thành phần trong kiến trúc ứng dụng
514 Giao diện nội bộ và cổng tuyển dụng dùng chung một ứng dụng React. Tại cổng công khai, ứng viên xem vị trí đang tuyển và gửi hồ sơ. Tại khu vực nội bộ, người phụ trách có thể tra cứu ứng viên theo vị trí và lên lịch phỏng vấn.
517 Kiosk sử dụng camera để phát hiện khuôn mặt. Thiết bị gửi vectơ đặc trưng tới máy chủ để tìm mẫu phù hợp. Các thao tác ghi nhận công được kiểm tra riêng ở phía máy chủ.
520 Các tuyến API xác định địa chỉ và phương thức HTTP. Một số tuyến chuyển yêu cầu qua bộ điều khiển, một số gọi trực tiếp dịch vụ xử lý. Vì vậy, cần xem từng tuyến khi xác định nơi đặt quy tắc nghiệp vụ.
524 Dịch vụ tính lương đọc dữ liệu công theo kỳ. Dịch vụ nghỉ phép xử lý các bước duyệt. Dịch vụ tuyển dụng tiếp nhận hồ sơ và đối chiếu kỹ năng. Mỗi dịch vụ sử dụng các mô hình dữ liệu cần thiết cho công việc của mình.
530 MongoDB lưu hồ sơ, bảng công và kết quả tính lương. Dịch vụ gửi thư chuyển thông báo ra bên ngoài. Khi kiểm tra chức năng gửi thư, cần phân biệt việc lưu thông tin nghiệp vụ với việc nhà cung cấp đã chuyển thư đến người nhận.
533 Hình 3.2 minh họa cách tổ chức mã nguồn ở hai phía. Tên thư mục cho biết vị trí tìm mã xử lý khi đối chiếu một thao tác trên giao diện với yêu cầu gửi tới máy chủ.
535 Hình 3.2. Tổ chức mã nguồn giao diện và máy chủ
543 Các tệp trong routes khai báo các tuyến API và điều kiện truy cập. Chẳng hạn, kioskRoutes.js tiếp nhận yêu cầu đối chiếu và ghi công của thiết bị.
544 Thư mục controllers chứa các hàm nhận tham số và trả kết quả HTTP. Phần xử lý được dùng lại nằm trong các dịch vụ.
545 Thư mục services chứa các nghiệp vụ như xác thực, nghỉ phép và chấm công. Nhóm services/payroll tách bước tổng hợp dữ liệu khỏi bước tính tiền lương.
553 Quy ước trình bày giao diện
565 Bố cục các màn hình chính
566 Bản phác thảo tập trung vào vị trí các vùng chức năng. Trên máy tính, người dùng cần quan sát đồng thời thanh điều hướng và vùng dữ liệu. Trên màn hình hẹp, thao tác chính được ưu tiên theo chiều dọc.
568 Hình 3.3. Bố cục dự kiến của bảng điều khiển
571 Hình 3.4. Bố cục dự kiến trên điện thoại và kiosk
574 3.3.1 Các lớp dữ liệu và phương thức xử lý
575 Bốn bảng dưới đây đặt thuộc tính của mô hình bên cạnh các hàm dịch vụ sử dụng mô hình đó. Trong mã JavaScript, các hàm được xuất từ mô đun dịch vụ. Khi tra cứu mã nguồn, cần tìm chúng trong dịch vụ tương ứng.
578 Khi người dùng quên mật khẩu, dịch vụ xác thực tiếp nhận địa chỉ email và xử lý yêu cầu cấp mã. Khi đặt lại mật khẩu, máy chủ kiểm tra mã và thời hạn trước khi thay đổi thông tin đăng nhập.
581 Khi lập bảng lương, dịch vụ tổng hợp công theo nhân viên và kỳ. Việc tính lại một kỳ đang mở và việc khóa kỳ là hai thao tác riêng, như mô tả tại mục 2.3.2.
584 Đơn nghỉ có thông tin riêng cho từng cấp phê duyệt. Máy chủ kiểm tra người duyệt và trạng thái hiện tại trước khi chuyển bước. Việc từ chối ở cấp đầu kết thúc luồng phê duyệt của đơn.
588 Dữ liệu nhân viên là điểm liên kết giữa hồ sơ, đơn nghỉ và bảng lương. Một nhân viên có thể lập nhiều đơn và có nhiều phiếu lương theo kỳ. Mẫu khuôn mặt có thể chưa tồn tại hoặc đang chờ duyệt. Chỉ mẫu được kích hoạt mới được dùng khi đối chiếu.
590 Hình 3.5. Các mô hình dữ liệu và dịch vụ xử lý liên quan
592 Ứng dụng khai báo 11 mô hình Mongoose. Một số thông tin được lưu trong tài liệu của đối tượng quản lý chúng. Chẳng hạn, danh sách ứng viên nằm trong trường candidates của tin tuyển dụng, còn từng lượt chấm công được lưu ở tập hợp riêng.
593 3.4.1 Danh sách bảng dữ liệu
594 Các bảng sau trình bày một số trường chính của từng tập hợp. Tên tập hợp được lấy từ thuộc tính collection.name của mô hình. Trường có kiểu ObjectId lưu mã tham chiếu đến tài liệu liên quan.
617 3.4.2 Biểu đồ thực thể liên kết
618 Mã doanh nghiệp xác định phạm vi dữ liệu. Trường userId liên kết bảng công, đơn nghỉ và phiếu lương với nhân viên. Trường departmentId xác định phòng ban của hồ sơ nhân viên và vị trí tuyển dụng.
620 Hình 3.6. Quan hệ giữa các nhóm dữ liệu của PeopleInsight AI
621 Khi tra cứu bảng công của một nhân viên, máy chủ cần giới hạn theo doanh nghiệp, nhân viên và ngày. Với tuyển dụng, trước tiên máy chủ xác định tin tuyển dụng rồi tìm hồ sơ trong danh sách ứng viên của tin đó. Hai cách truy cập phản ánh sự khác nhau giữa tham chiếu và lưu dữ liệu lồng nhau.""")
lines("""623 4.1 Các công cụ, ngôn ngữ nền tảng
624 Bảng 4.1 ghi nhận phiên bản của các thư viện đã cài trong môi trường kiểm thử. Các phiên bản này giúp xác định môi trường khi cần chạy lại ứng dụng.
625 4.2 Kết quả đạt được
626 Các hình trong mục này được lấy từ ứng dụng chạy với dữ liệu thử nghiệm. Hình 4.1 cho thấy bảng điều khiển của tài khoản giám đốc. Số liệu trên từng màn hình phụ thuộc vào tài khoản và dữ liệu tại thời điểm chụp.
627 4.2.1 Tổng hợp công và tính lương
628 Người phụ trách chọn kỳ cần tính, kiểm tra dữ liệu công và đối chiếu các khoản thu nhập, bảo hiểm, thuế và tiền thực nhận. Khi khóa kỳ, hệ thống lưu thời điểm và người thực hiện. Thao tác này áp dụng cho phiếu lương. Nếu phát sinh điều chỉnh công, người phụ trách cần kiểm tra riêng ảnh hưởng của thay đổi tới kỳ đã chốt.
630 Hình 4.1. Bảng điều khiển của giám đốc
632 Hình 4.2. Tra cứu bảng lương và chi tiết thu nhập
633 4.2.2 Chấm công tại kiosk và chấm công bằng GPS
634 Kiosk tìm mẫu đã đăng ký trước khi kiểm tra dấu hiệu người thật. Khi chế độ tự động được bật, máy chủ có thể ghi giờ ra ở lần xác minh tiếp theo nếu đã có giờ vào. Việc rời khung hình không tự kết thúc ca. Đối với chấm công bằng GPS, nhân viên sử dụng trang chấm công cá nhân ở Hình 4.3. Trình duyệt cần được cấp quyền truy cập vị trí để gửi tọa độ cho máy chủ kiểm tra.
636 Hình 4.3. Màn hình chấm công cá nhân bằng GPS
637 4.2.3 Trợ lý nhân sự và dự báo nguy cơ thôi việc
638 Trợ lý hỗ trợ tra cứu dữ liệu cá nhân và giải đáp câu hỏi về nội quy. Với truy vấn phiếu lương, máy chủ kiểm tra quyền rồi đưa dữ liệu vào mẫu trả lời. Chức năng dự báo thôi việc sử dụng mô hình hồi quy logistic riêng. Hình 4.4 trình bày phân bố điểm dự báo của bốn hồ sơ thử nghiệm. Những điểm này giúp người phụ trách chọn hồ sơ cần xem xét thêm.
640 Hình 4.4. Phân bố nguy cơ thôi việc trên dữ liệu thử nghiệm
641 4.2.4 Quản lý tuyển dụng và cổng ứng viên
642 Người phụ trách tạo tin, khai báo yêu cầu và mở đợt tuyển. Hình 4.5 thể hiện màn hình quản trị khi chưa có tin. Khi có vị trí đang mở, ứng viên có thể tìm kiếm trên trang công khai ở Hình 4.6 và xem mô tả trước khi ứng tuyển.
643 Máy chủ đối chiếu các cụm từ kỹ năng trong hồ sơ với yêu cầu của vị trí. Ví dụ, nếu tìm thấy ba trong bốn kỹ năng thì điểm đối chiếu là 75%. Ngưỡng mặc định là 70% khi vị trí chưa có ngưỡng riêng hợp lệ. Nếu không có tiêu chí kỹ năng, hệ thống không thể tính tỷ lệ này.
644 Điểm lưu trong trường aiScore của hồ sơ ứng viên thể hiện mức độ khớp từ khóa. Điểm này không xác nhận số năm kinh nghiệm. Người phụ trách cần đọc hồ sơ và kiểm tra năng lực qua phỏng vấn.
645 Từ cổng ứng viên, người dùng đăng nhập để theo dõi hồ sơ gắn với email đã sử dụng khi ứng tuyển. Hình 4.7 minh họa bước đăng nhập. Sau khi tiếp nhận nhân viên, người quản lý sử dụng danh sách hồ sơ nội bộ ở Hình 4.8 để tra cứu thông tin theo phạm vi được cấp.
648 Hình 4.5. Quản lý tuyển dụng khi chưa có vị trí được tạo
650 Hình 4.6. Trang tìm việc công khai của PeopleInsight AI
652 Hình 4.7. Đăng nhập cổng ứng viên
654 Hình 4.8. Danh sách nhân viên trong môi trường thử nghiệm
655 4.3 Kiểm thử ứng dụng
656 Các trường hợp dưới đây áp dụng phân lớp tương đương cho thông tin đăng nhập, kiểm tra điều kiện biên khi lấy mẫu khuôn mặt và kiểm tra quy tắc lựa chọn thời điểm phỏng vấn. Cột cuối ghi kết quả chạy kiểm thử tự động ở máy chủ.
657 4.3.1 Kiểm thử chức năng
658 Bộ kiểm thử Jest gồm 300 trường hợp thuộc 29 bộ. Trong lần chạy đối chiếu, cả 300 trường hợp đều đạt. Bảng 4.2 đến Bảng 4.4 trình bày các trường hợp tiêu biểu trong tổng số này. Kiểm thử dữ liệu đầu vào của dịch vụ đăng ký khuôn mặt chưa đánh giá khả năng phân biệt người thật với video phát lại trên camera thực tế.
659 4.3.2 Đánh giá bổ sung và giới hạn kiểm thử
666 Đồ án đã xây dựng ứng dụng PeopleInsight AI để liên kết hồ sơ nhân viên, chấm công, nghỉ phép và tính lương. Cổng tuyển dụng cung cấp thông tin vị trí và tiếp nhận hồ sơ. Trang nội bộ giúp người phụ trách xem hồ sơ, đối chiếu yêu cầu và tổ chức phỏng vấn.
667 Việc dùng chung mã nhân viên giúp đối chiếu bảng công với phiếu lương. Khi có sai lệch, người phụ trách có thể kiểm tra kỳ lương, ngày công và chính sách được áp dụng. Kết quả của 22 tình huống đối chiếu chỉ phản ánh bộ dữ liệu thử nghiệm.
668 Đối với chấm công bằng khuôn mặt, kết quả mô phỏng chưa cho biết tỷ lệ nhận nhầm trên các camera thực tế. Một hạn chế khác là lần xác minh lặp lại trong chế độ tự động có thể kết thúc ca sớm.
669 Trong tập đánh giá, mô hình dự báo nhận ra 20 trong 47 trường hợp thôi việc và bỏ sót 27 trường hợp. Vì vậy, người sử dụng cần xem xét thông tin bổ sung trước khi đề xuất biện pháp hỗ trợ nhân viên.
670 Trợ lý tra cứu dữ liệu theo quyền người dùng. Việc phân tích tài liệu qua dịch vụ bên ngoài cần được xem xét riêng về phạm vi nội dung có thể gửi đi.
673 Cần bổ sung điều kiện thời gian khi tự động ghi giờ ra, kiểm tra trường hợp quét lặp và đo tỷ lệ từ chối nhầm trên nhiều loại camera. Mỗi đợt đánh giá cần tách riêng người thật, ảnh in và video phát lại.
674 Đối với tính lương, cần kiểm tra trường hợp không có nhật ký công trước khi chấp nhận số ngày làm việc mặc định. Việc thử nghiệm nên bao gồm các kỳ có điều chỉnh công sau khi đã khóa bảng lương.
675 Với tuyển dụng và dự báo thôi việc, hướng phát triển là đánh giá kết quả trên dữ liệu đã được phép sử dụng, ghi nhận trường hợp dự báo sai và cho phép người phụ trách phản hồi về từng kết quả.
678 Phụ lục A. Tiến độ thực hiện đồ án
679 Phụ lục B. Thông tin triển khai và kiểm thử
681 Kho mã nguồn của đề tài được lưu tại https://github.com/AnhTuan112004/DATN
682 Địa chỉ truy cập ứng dụng là https://peopleinsight.io.vn
683 Thư mục docs/report lưu các tài liệu đánh giá. Các trường hợp kiểm thử tại mục 4.3 được trích từ auth.test.js, faceEnrollment.test.js và interviewScheduling.test.js trong thư mục backend/tests.""")
for a,b in [(202,203),(205,207),(209,210),(212,212),(214,215),(239,240),(269,273),(351,351),(515,516),(518,519),(521,523),(525,529),(531,531),(646,646),(663,663),(671,671),(676,676)]:erase(a,b)
for i in (198,200,217,220):P[i].style='Heading 3'
for i in (533,566,588,618):P[i].style='Normal'
P[622].style='Heading 1'
for i in (241,352,503,622,664,677,684):P[i].paragraph_format.page_break_before=True
for i,(h,v) in enumerate([
('Tổng quan đề tài và nền tảng công nghệ','Chương này phân tích những khó khăn khi quản lý hồ sơ, ngày công và tiền lương bằng các công cụ rời rạc. Từ các tình huống đó, chương giới thiệu nền tảng web, cách lưu dữ liệu và các phương pháp nhận diện khuôn mặt, xử lý câu hỏi và dự báo thôi việc.'),
('Khảo sát và phân tích hệ thống','Chương này xác định nhiệm vụ của nhân viên, quản lý, bộ phận nhân sự, giám đốc và ứng viên. Các đặc tả mô tả điều kiện thực hiện, kết quả và cách xử lý ngoại lệ trong sáu quy trình nghiệp vụ.'),
('Thiết kế hệ thống và cơ sở dữ liệu','Chương này trình bày cách phân chia nhiệm vụ giữa trình duyệt và máy chủ, bố cục giao diện và các mô hình dữ liệu. Ví dụ về đơn nghỉ và phiếu lương làm rõ cách liên kết dữ liệu với hồ sơ nhân viên.'),
('Xây dựng ứng dụng','Chương này giới thiệu môi trường phát triển và kết quả triển khai các màn hình chính. Phần kiểm thử đối chiếu dữ liệu đầu vào với kết quả mong đợi, sau đó phân tích giới hạn của các phép đo.')]):
 p=pre(235+i,f'Chương {i+1}. '+h);p.runs[0].bold=True;p.paragraph_format.keep_with_next=True;p.paragraph_format.line_spacing=1.5
 replace(235+i,v).paragraph_format.line_spacing=1.5
pre(622,'Chương 3 đã trình bày cách tổ chức mã nguồn, bố cục giao diện và các liên kết dữ liệu. Chương tiếp theo đối chiếu thiết kế với màn hình ứng dụng và kết quả kiểm thử.')
pre(664,'Kết quả kiểm thử cho thấy các trường hợp đã xây dựng đáp ứng kết quả mong đợi trong môi trường thử nghiệm. Các phép đo với camera thực và quá trình gửi thư qua nhà cung cấp vẫn cần được đánh giá riêng.')
for j,name in enumerate(['Chấm công bằng khuôn mặt','Nộp và phê duyệt đơn nghỉ phép','Tính lương và khóa kỳ','Tra cứu dữ liệu qua trợ lý nhân sự','Dự báo nguy cơ thôi việc','Tiếp nhận hồ sơ và mời phỏng vấn']):
 i=415+j*5
 replace(i,f'2.2.{j+1} Đặc tả use case UC_0{j+1} – '+name)
 replace(i+2,f'Hình 2.{j+2}. '+name)
 replace(i+3,f'Bảng 2.{j+4}. Đặc tả UC_0{j+1} – '+name)
 T[6+j].cell(1,1).text=name
for i,name in {629:'home',631:'payrolls',635:'attendance',639:'retention',647:'recruitment',649:'careers',651:'candidate-portal',653:'users'}.items():
 P[i].clear().add_run().add_picture('tmp/report-'+name+'.png',width=Cm(15.35))
# Bố cục dựng bằng bảng Word, không dùng ảnh chụp sản phẩm trong phần thiết kế.
def grid(i,rows,widths):
 t=d.add_table(rows=len(rows),cols=len(widths));t.style='Table Grid';t.autofit=False;t.alignment=1
 for c,w in zip(t.columns,widths):c.width=Cm(w)
 for k,row in enumerate(rows):
  for c,v,w in zip(t.rows[k].cells,row,widths):
   c.width=Cm(w);c.text=v;c.vertical_alignment=1
   if not k or len(widths)==1:
    sh=E('w:shd');sh.set(qn('w:fill'),'E9EDF1');c._tc.get_or_add_tcPr().append(sh)
 P[i]._p.addprevious(t._tbl)
 return t
wire=[]
for i,labels,w in [(567,['Thanh điều hướng     |     Tìm kiếm     |     Thông báo     |     Tài khoản','Hồ sơ            |        Tổng số nhân viên      •      Số người có mặt','Chấm công    |        Biểu đồ biến động nhân sự theo tháng','Đơn từ           |        Danh sách công việc cần xử lý'],14),(570,['Điện thoại     •     Chấm công','Ngày làm việc và trạng thái ca','Vị trí hiện tại và khoảng cách','Nút ghi nhận công','Kiosk     •     Camera và khung nhận diện','Kết quả xác minh và thời điểm ghi công'],10)]:
 t=grid(i,[[l] for l in labels],[w]);wire.append(t);drop(P[i])
replace(569,'Trên màn hình rộng, thanh điều hướng nằm bên trái. Vùng nội dung ưu tiên số liệu tổng hợp trước khi hiển thị biểu đồ và danh sách cần xử lý.')
replace(572,'Trên điện thoại, thông tin vị trí cần nằm gần nút ghi công. Trên kiosk, vùng camera chiếm phần lớn màn hình và kết quả xác minh nằm dưới khuôn mặt để tránh che hình ảnh.')
def fill(t,rows):
 while len(t.rows)>len(rows):drop(t.rows[-1])
 while len(t.rows)<len(rows):t.add_row()
 for row,vs in zip(t.rows,rows):
  for c,v in zip(row.cells,vs):c.text=v
def rows(s):return [l.split('|') for l in s.strip().splitlines()]
fill(T[3],rows("""Yêu cầu chức năng|Mô tả
Đăng nhập|Xác thực tài khoản và cấp phiên làm việc.
Quản lý mật khẩu|Cho phép đổi mật khẩu hoặc đặt lại bằng mã xác thực gửi qua email.
Phân quyền|Giới hạn thao tác theo vai trò, quyền bổ sung và phạm vi quản lý.
Phòng ban|Quản lý đơn vị, cấp trực thuộc và người phụ trách.
Hồ sơ nhân viên|Cập nhật thông tin cá nhân, hợp đồng và tình trạng làm việc.
Kiosk|Đối chiếu mẫu đã duyệt, kiểm tra dấu hiệu người thật và ghi giờ vào hoặc ra.
Chấm công GPS|Kiểm tra vị trí của nhân viên tại thời điểm gửi yêu cầu.
Đơn từ|Tiếp nhận, xét duyệt và thông báo kết quả cho người gửi.
Tiền lương|Tổng hợp công, tính thu nhập, lập phiếu lương và khóa kỳ.
Trợ lý nhân sự|Giải đáp nội quy và hỗ trợ tra cứu thông tin theo quyền.
Dự báo thôi việc|Ước lượng nguy cơ để người phụ trách xem xét.
Tuyển dụng|Đăng tin, nhận hồ sơ, đối chiếu kỹ năng và sắp xếp phỏng vấn.
Nội dung|Quản lý tin công khai và cung cấp bài học cho nhân viên."""))
fill(T[4],rows("""Yêu cầu|Mô tả
Hiệu năng|Đo thời gian phản hồi theo từng nhóm yêu cầu và tải thử nghiệm.
Bảo mật|Kiểm tra quyền trên máy chủ và giới hạn dữ liệu theo doanh nghiệp.
Tương thích|Kiểm tra camera và định vị trên trình duyệt có quyền truy cập thiết bị.
Khả năng sử dụng|Phân biệt lỗi thiếu dữ liệu, lỗi xác minh và lỗi kết nối.
Tính nhất quán|Ngăn tạo trùng bảng công theo ngày và phiếu lương theo kỳ cho cùng nhân viên."""))
for j,(name,fn,attr) in enumerate([
('User','login()\nchangePassword()\nforgotPassword()\nresetPassword()','employeeCode – String\nfullName – String\nemail – String\nrole – String'),
('Payroll','runCompanyPayroll()\nlockCompanyPayroll()\ngetPayslip()','period – String\ngrossIncome – Number\nnetSalary – Number'),
('LeaveRequest','createLeaveRequest()\napproveStage1()\napproveStage2()\ncancelLeaveRequest()','type – String\nstatus – String\ndurationDays – Number\nuserId – ObjectId'),
('FaceTemplate','matchFace1ToN()\ncalculateEuclideanDistance()','userId – ObjectId\nsampleCount – Number\nencryptedPayload – String')]):
 fill(T[12+j],[['Phương thức','Thuộc tính'],[fn,attr]])
 replace(576+3*j,f'Bảng 3.{1+j}. Mô hình {name} và các hàm dịch vụ liên quan')
data=rows("""companies|Doanh nghiệp|code|String|Mã doanh nghiệp|settings|Object|Cấu hình ca làm, địa điểm và lương
users|Nhân viên|employeeCode|String|Mã nhân viên|departmentId|ObjectId|Phòng ban trực thuộc
facetemplates|Mẫu khuôn mặt|encryptedPayload|String|Dữ liệu mẫu đã mã hóa|pendingEncryptedPayload|String|Mẫu mã hóa chờ duyệt
departments|Phòng ban|parentDepartmentId|ObjectId|Đơn vị cấp trên|managerId|ObjectId|Người quản lý
attendancelogs|Chấm công|date|String|Ngày ghi công|checkInTime, checkOutTime|Date|Thời điểm vào và ra
leaverequests|Đơn từ|durationDays|Number|Số ngày nghỉ|status|String|Trạng thái xử lý đơn
payrolls|Phiếu lương|period|String|Kỳ tính lương|netSalary|Number|Số tiền thực nhận
notifications|Thông báo|userId|ObjectId|Người nhận|isRead|Boolean|Trạng thái đã đọc
auditlogs|Nhật ký kiểm toán|action|String|Thao tác được ghi lại|timestamp|Date|Thời điểm thực hiện
policychunks|Nội quy|content|String|Nội dung phân đoạn|category|String|Nhóm nội quy
jobpostings|Tin tuyển dụng|title|String|Tên vị trí|candidates|Array|Danh sách hồ sơ ứng tuyển""")
for j,(n,v,a,b,c,x,y,z) in enumerate(data):
 replace(595+j*2,f'Bảng 3.{5+j}. {v} ({n})')
 fill(T[16+j],[['Trường','Kiểu dữ liệu','Mô tả'],[a,b,c],[x,y,z]])
fill(T[2],[['STT','Tên tập hợp','Dữ liệu lưu trữ']]+[[str(j+1),n,v+'. '+c+' và '+z[0].lower()+z[1:]+'.']for j,(n,v,a,b,c,x,y,z) in enumerate(data)])
bs=P[595].style
cap=Paragraph(E('w:p'),d);T[27]._tbl.addprevious(cap._p);cap.style=bs;cap.text='Bảng 4.1. Công cụ và thư viện trong môi trường kiểm thử'
fill(T[27],rows("""Nhóm|Công cụ và phiên bản|Chức năng
Giao diện|React 19.3.1, TypeScript 5.9.3|Xây dựng màn hình và kiểm tra kiểu dữ liệu.
Đóng gói|Vite 6.4.4, Tailwind CSS 3.4.19|Biên dịch giao diện và tạo kiểu hiển thị.
Máy chủ|Express 5.3.0|Tiếp nhận và xử lý yêu cầu HTTP.
Dữ liệu|Mongoose 8.24.5|Ánh xạ mô hình sang MongoDB.
Khuôn mặt|@vladmandic/face-api 1.7.15, onnxruntime-web 1.31.1|Trích xuất đặc trưng và chạy mô hình kiểm tra dấu hiệu người thật.
Kiểm thử|Jest 29.7.0, Supertest 7.3.1, Playwright 1.65.0|Chạy kiểm thử máy chủ, gửi yêu cầu HTTP và kiểm tra giao diện."""))
drop(T[28])
for j,(title,cases) in enumerate([
('đăng nhập','01|Đúng thông tin|Tài khoản hợp lệ|Cấp phiên làm việc|Đạt\n02|Sai mật khẩu|Email đúng, mật khẩu sai|Trả mã 401|Đạt\n03|Sai cấu trúc|Thêm trường ngoài lược đồ|Trả mã 400|Đạt'),
('đăng ký khuôn mặt','04|Thiếu đồng ý|hasConsent bằng false|Từ chối yêu cầu|Đạt\n05|Thiếu mẫu|Dưới ba mẫu|Từ chối yêu cầu|Đạt\n06|Duyệt mẫu|HR duyệt yêu cầu hợp lệ|Kích hoạt mẫu và ghi nhật ký|Đạt'),
('lập lịch phỏng vấn','07|Đọc giờ|Giờ theo định dạng 12 và 24 giờ|Đọc đúng thời điểm|Đạt\n08|Giờ sai|Chuỗi giờ sai định dạng|Từ chối giá trị|Đạt\n09|Chọn lịch|Cuối tuần hoặc lịch trùng|Bỏ qua khung giờ không phù hợp|Đạt')]):
 pre(659,f'Bảng 4.{j+2}. Kiểm thử chức năng '+title,bs)
 grid(659,rows('ID|Mô tả|Dữ liệu đầu vào|Kết quả mong đợi|Status\n'+cases),[1.1,3.1,4.3,4.8,2.1])
for i in (240,351,663,676,701):
 if not P[i].text:drop(P[i])
def font(r,sz,b=None,it=None):
 r.font.name='Times New Roman';r.font.size=Pt(sz);r.font.color.rgb=RGBColor(0,0,0)
 if b!=None:r.bold=b
 if it!=None:r.italic=it
 pr=r._r.get_or_add_rPr()
 for tag in ['szCs','lang']:
  for el in pr.findall(qn('w:'+tag)):pr.remove(el)
 el=E('w:lang');el.set(qn('w:val'),'vi-VN');pr.append(el)
def clean(s):
 for a,b in [('Phương án A','cơ chế tra cứu theo quyền'),('phương án A','cơ chế tra cứu theo quyền'),('1 chạm','tự động'),('1 Chạm','tự động'),('ATS-lite','bộ lọc kỹ năng'),(' & ',' và '),('attendanceLogs','attendancelogs'),('jobPostings','jobpostings'),('faceTemplates','facetemplates'),('leaveRequests','leaverequests'),('policyChunks','policychunks'),('auditLogs','auditlogs'),('tuyệt đối an toàn','an toàn'),('trên production','trong môi trường triển khai'),('peopleinsight.vercel.app','peopleinsight.io.vn'),('động cơ tính lương','bộ tính lương'),('Động cơ tính lương','Bộ tính lương')]:s=s.replace(a,b)
 return s
for t in d.tables[1:]:
 old=next((j for j,k in enumerate(T) if k._tbl is t._tbl),-1)
 w=([5.1,3.3,7.0] if 16<=old<=26 else [4.1,11.3] if old in (3,4) else [2,4.4,9] if old in (2,5) else [3.2,5.8,6.4] if old==27 else [7.7,7.7] if 12<=old<=15 else [1.9,3.2,7.9,2.4] if old==29 else None)
 if not w:w=[15.4*c.width/sum(x.width for x in t.columns) for c in t.columns]
 t.alignment=1;t.autofit=False
 for c,z in zip(t.columns,w):c.width=Cm(z)
 for el in t._tbl.xpath('./w:tblPr/w:tblW'):
  el.set(qn('w:type'),'dxa');el.set(qn('w:w'),str(Cm(15.4).twips))
 for k,row in enumerate(t.rows):
  tr=row._tr.get_or_add_trPr()
  for el in tr.xpath('./w:trHeight'):tr.remove(el)
  tr.append(E('w:cantSplit'))
  if k==0 and not tr.xpath('./w:tblHeader'):tr.append(E('w:tblHeader'))
  col=0
  for tc in row._tr.tc_lst:
   tc.width=Cm(sum(w[col:col+tc.grid_span]));col+=tc.grid_span
   for el in tc.xpath('./w:tcPr/w:shd'):
    if len(w)>1:el.getparent().remove(el)
   for p in tc.p_lst:
    pp=Paragraph(p,t);pp.style='Normal';pf=pp.paragraph_format
    pf.left_indent=pf.right_indent=pf.first_line_indent=Pt(0);pf.space_before=pf.space_after=Pt(2 if len(w)>1 else 8);pf.line_spacing=1.0;pf.keep_with_next=(k==0 or len(w)==1)
    pp.alignment=1 if not k or len(w)==1 or tc.grid_span>1 else 0
    for r in pp.runs:
     if clean(r.text)!=r.text:r.text=clean(r.text)
     font(r,14 if old in (3,4) and k==0 else 13,k==0 or tc.grid_span>1 or 6<=old<=11 and k in (8,15),False)
for p in d.paragraphs:
 if p._p is P[22]._p:break
for p in d.paragraphs[d.paragraphs.index(P[22]) if False else 22:]:
 st=p.style.style_id;pf=p.paragraph_format
 if st.startswith('TOC') or p._p.xpath('./w:pPr/w:sectPr'):continue
 if p._p.xpath('.//w:drawing'):
  pf.first_line_indent=pf.left_indent=pf.right_indent=Pt(0);pf.line_spacing=1.0;p.alignment=1;pf.keep_with_next=True
  for el in p._p.xpath('.//wp:extent'):
   if int(el.get('cx'))>Cm(15.35):
    for size in p._p.xpath('.//wp:extent|.//a:xfrm/a:ext'):
     if int(size.get('cx')):size.set('cy',str(round(int(size.get('cy'))*Cm(15.35)/int(size.get('cx')))));size.set('cx',str(Cm(15.35)))
  continue
 if not p.text:continue
 h=st in ('Heading1','Heading2','Heading3');caption=st in ('Caption','Bng')
 if h or caption:
  pf.left_indent=pf.first_line_indent=pf.right_indent=Pt(0);pf.keep_with_next=st!='Caption';p.alignment=1 if caption or st=='Heading1' else 0
  if caption:pf.line_spacing=1.0;pf.space_before=Pt(0 if st=='Caption' else 6);pf.space_after=Pt(6);pf.keep_together=True
  if st=='Heading1':pf.space_after=Pt(24)
 else:
  if st=='Normal' and p.alignment not in (1,2):
   pf.left_indent=pf.right_indent=Pt(0);pf.first_line_indent=Cm(1);p.alignment=3
   if pf.line_spacing!=1.5:pf.line_spacing=1.2
   pf.space_before=pf.space_after=Pt(6)
 for r in p.runs:
  if clean(r.text)!=r.text and not r._r.xpath('.//w:fldChar|.//w:instrText'):r.text=clean(r.text)
  font(r,14 if st in ('Heading1','Heading2') else 13,True if h else False if caption else None,caption if h or caption else None)
for rel in d.part.rels.values():
 if rel.is_external and 'peopleinsight.vercel.app' in rel.target_ref:rel._target=rel.target_ref.replace('peopleinsight.vercel.app','peopleinsight.io.vn')
d.save('2310900113_NguyenAnhTuan_DATN_RaSoat.docx')

