from pathlib import Path
from docx import Document
from docx.oxml import OxmlElement as E
from docx.oxml.ns import qn
from docx.shared import Pt,Cm,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH as A
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.section import WD_SECTION
from docx.text.paragraph import Paragraph
from PIL import Image
import io,re,os
src=next(Path('C:/Users/nguye/Downloads').glob('2310900113*o cáoĐATN.K23.docx'))
d=Document(src);p=d.paragraphs;tabs=d.tables
r=Document(next(Path('docs/report').glob('2310900113*.docx')))
body=d._element.body
def elem(name,**attrs):
 e=E('w:'+name)
 for k,v in attrs.items():e.set(qn('w:'+k),str(v))
 return e
def rm(e):
 if e.getparent() is not None:e.getparent().remove(e)
def delete(i):rm(p[i]._p)
def txt(i,s):p[i].text=s
def font(run,size=13,b=False,it=False):
 run.font.name='Times New Roman';run.font.size=Pt(size);run.bold=b;run.italic=it
def fmt(x,sz=13,align=A.JUSTIFY,ls=1.2,sp=6,ind=.9,b=False,it=False):
 f=x.paragraph_format
 x.alignment=align;f.space_before=Pt(sp);f.space_after=Pt(sp);f.line_spacing=ls;f.first_line_indent=Cm(ind);f.left_indent=Cm(0);f.right_indent=Cm(0)
 for run in x.runs:font(run,sz,b,it)
 return x
def para(s):return fmt(d.add_paragraph(s))
def numoff(x):
 pr=x._p.get_or_add_pPr()
 for n in pr.xpath('./w:numPr'):rm(n)
 n=elem('numPr');n.append(elem('numId',val=0));pr.append(n)
def title(x,level=1):
 x.style='Heading '+str(level);numoff(x)
 fmt(x,14 if level==1 else 13,A.CENTER if level==1 else A.LEFT,1.2,8,0,True)
 x.paragraph_format.keep_with_next=True
 x.paragraph_format.page_break_before=level==1
def h(t,l=2):
 x=d.add_paragraph(t);title(x,l);return x
def field(x,code):
 x.clear()
 a=x.add_run();a._r.append(elem('fldChar',fldCharType='begin'))
 e=elem('instrText');e.set(qn('xml:space'),'preserve');e.text=' '+code+' ';a._r.append(e)
 a._r.append(elem('fldChar',fldCharType='separate'));a._r.append(elem('fldChar',fldCharType='end'))
for name in ['PICaption','PITable','PIFront']:
 st=d.styles.add_style(name,WD_STYLE_TYPE.PARAGRAPH);st.base_style=d.styles['Normal']
 st.font.name='Times New Roman';st.font.size=Pt(13)
def caption(x,s,isfig):
 x.style='PICaption' if isfig else 'PITable';x.text=s;numoff(x)
 fmt(x,13,A.CENTER if isfig else A.LEFT,1.1,5,0,not isfig,isfig)
 x.paragraph_format.keep_with_next=not isfig
def tablefmt(t,widths=None,size=11.5):
 t.autofit=False
 if widths:
  for col,w in zip(t.columns,widths):col.width=Cm(w)
 pr=t._tbl.tblPr
 for n in pr.xpath('./w:tblBorders'):rm(n)
 ed=elem('tblBorders')
 for side in ['top','bottom','left','right','insideH','insideV']:ed.append(elem(side,val='single',sz=5,color='60768B'))
 pr.append(ed)
 for j,row in enumerate(t.rows):
  rp=row._tr.get_or_add_trPr()
  if j==0:rp.append(elem('tblHeader'))
  rp.append(elem('cantSplit'))
  for k,c in enumerate(row.cells):
   if widths:c.width=Cm(widths[k])
   cp=c._tc.get_or_add_tcPr()
   if j==0:
    for e in cp.xpath('./w:shd'):rm(e)
    cp.append(elem('shd',fill='DBE8F2'))
   for x in c.paragraphs:
    fmt(x,size,A.LEFT,1.04,3,0,j==0)
    x.paragraph_format.keep_with_next=j==0
    x.paragraph_format.keep_together=False
def table(cap,rows,widths,size=11.5):
 if cap:caption(d.add_paragraph(),cap,False)
 t=d.add_table(rows=len(rows),cols=len(widths))
 for row,vals in zip(t.rows,rows):
  for cell,v in zip(row.cells,vals):cell.text=v
 tablefmt(t,widths,size)
def fig(source,cap,maxh=15):
 if isinstance(source,int):
  x=r.paragraphs[source];b=x._p.xpath('.//a:blip')[0]
  data=io.BytesIO(x.part.related_parts[b.get(qn('r:embed'))].blob)
 else:data='tmp/report-'+source+'.png'
 im=Image.open(data);w=min(15.8,maxh*im.width/im.height)
 x=d.add_paragraph();x.alignment=A.CENTER;x.paragraph_format.first_line_indent=Cm(0);x.paragraph_format.keep_with_next=True;x.paragraph_format.line_spacing=1.0
 x.add_run().add_picture(data,width=Cm(w))
 caption(d.add_paragraph(),cap,True)
for e in list(body)[list(body).index(p[422]._p)+1:]:
 if e.tag!=qn('w:sectPr'):rm(e)
for e in list(body):
 if e.tag==qn('w:sdt'):rm(e)
for i in [*range(31,37),41,42,*range(45,52),54,55,*range(58,83),*range(85,101),157,287,370,391,258,259,260,261,262,263,264,265,284,285]:delete(i)
for i in [21,37,43,52,56,83,102]:
 x=p[i];x.style='PIFront';numoff(x);fmt(x,15,A.CENTER,1.2,9,0,True);x.paragraph_format.page_break_before=i not in (21,102);x.paragraph_format.keep_with_next=True
for i,code in [(44,r'TOC \o "1-3" \h \z \t "PIFront,1"'),(57,r'TOC \h \z \t "PITable,1"'),(84,r'TOC \h \z \t "PICaption,1"')]:
 p[i].style='Normal';field(p[i],code)
for i in [103,109,128,137,147]:
 p[i].style='Normal';numoff(p[i]);fmt(p[i],13,A.LEFT,1.2,6,0,True);p[i].paragraph_format.keep_with_next=True
for j,i in enumerate([103,109,128,137,147],1):p[i].runs[0].text=str(j)+'. '+p[i].runs[0].text
for i in (10,11,12):tabs[1].rows[i].cells[0].text=['OTP','RAG','PWA'][i-10];tabs[1].rows[i].cells[1].text=['One-Time Password','Retrieval-Augmented Generation','Progressive Web App'][i-10];tabs[1].rows[i].cells[2].text=['Mã dùng một lần','Sinh câu trả lời có truy xuất tài liệu','Ứng dụng web có khả năng cài đặt'][i-10]
tablefmt(tabs[1],[2.7,6.3,7])
changes={
38:'Trong quy trình trả lương, một ngày nghỉ đã được duyệt nhưng chưa chuyển sang bảng công có thể làm sai số tiền thực nhận. Khi thông tin nằm ở nhiều tệp riêng, người phụ trách khó xác định sai lệch bắt đầu từ bước nào. Đồ án nghiên cứu cách liên kết hồ sơ, chấm công, đơn từ và tiền lương trên cùng một hệ thống quản lý nhân sự.',
39:'Em xây dựng PeopleInsight AI với giao diện React và TypeScript, máy chủ Node.js và cơ sở dữ liệu MongoDB. Hệ thống phân quyền cho nhân viên, quản lý, nhân sự và ban giám đốc. Ứng viên có không gian riêng để theo dõi hồ sơ. Trợ lý PeopleAI hỗ trợ tra cứu, trong khi các dịch vụ nghiệp vụ kiểm tra quyền và tính toán số liệu. Mô hình hồi quy logistic cung cấp chỉ báo tham khảo về nguy cơ nghỉ việc.',
40:'Trên cơ sở dữ liệu thử nghiệm tách biệt, 273 ca kiểm thử tự động thuộc 27 bộ đều đạt. Các ca kiểm thử bao gồm tình huống từ chối tự duyệt đơn, chặn tính lại kỳ đã khóa và giới hạn quyền truy cập hồ sơ. Kết quả phản ánh hành vi phần mềm trong các tình huống đã kiểm tra. Độ chính xác sinh trắc học và khả năng dự báo trên dữ liệu doanh nghiệp thực tế cần được đánh giá riêng.',
106:'Thứ hai là việc thay đổi tham số tính lương giữa các kỳ. Nếu ghi đè mức trần bảo hiểm trong bảng tính dùng chung, cùng một hồ sơ có thể cho kết quả khác khi mở lại tháng cũ. Vì vậy, phần mềm cần gắn tham số với kỳ áp dụng và lưu căn cứ tính trên từng phiếu.',
113:'Xây dựng phân hệ chấm công tại Kiosk với hai bước xử lý.',
114:'Tại trình duyệt, phát hiện khuôn mặt, kiểm tra số người trong khung hình và trích xuất vector đặc trưng từ ảnh camera.',
115:'Tại máy chủ, kiểm tra thiết bị, đối chiếu vector với tập mẫu trong doanh nghiệp và quyết định ghi nhận công theo trạng thái ca.',
116:'Xây dựng dịch vụ tính lương theo kỳ và cấu hình doanh nghiệp.',
117:'Tổng hợp thu nhập từ ngày công và các khoản bổ sung, xác định khoản khấu trừ, sau đó tính số tiền thực nhận.',
118:'Chọn tham số theo kỳ lương và kiểm tra các mốc chuyển tiếp bằng bộ dữ liệu tháng 5 và tháng 7 năm 2026.',
119:'Lưu các tham số đã sử dụng và từ chối yêu cầu tính lại khi kỳ lương đang khóa.',
122:'Kiểm tra quyền đối với từng yêu cầu tra cứu. Dữ liệu về phép, công và lương phải lấy từ dịch vụ nghiệp vụ của tài khoản đang đăng nhập.',
135:'Dữ liệu thực nghiệm gồm các bộ dữ liệu tạo riêng cho kiểm thử, các tài khoản minh họa theo vai trò và tập IBM HR Analytics dùng cho thí nghiệm học máy. Mỗi nhóm dữ liệu phục vụ một mục tiêu đánh giá khác nhau.',
143:'Trình duyệt sử dụng thư viện @vladmandic/face-api với các mô hình phát hiện khuôn mặt, định vị điểm mốc và trích xuất đặc trưng.',
144:'Máy chủ so sánh vector 128 chiều theo khoảng cách Euclid và cosin, đồng thời xét chênh lệch giữa hai kết quả gần nhất khi có nhiều mẫu ứng viên.',
155:'Chương 4. Xây dựng ứng dụng',
156:'Trình bày môi trường triển khai, các màn hình nghiệp vụ, cách thiết kế ca kiểm thử và giới hạn của kết quả đo.',
184:'Nguy cơ sai lệch khi thay đổi tham số tính lương',
185:'Thu nhập thực nhận phụ thuộc vào kỳ làm việc, mức lương trong hồ sơ và cấu hình có hiệu lực. Đồ án xem các tham số này là dữ liệu đầu vào có thể thay đổi. Các văn bản [2], [4], [5] là tài liệu tham khảo nghiệp vụ.',
186:'Khi kiểm thử biểu thuế theo bậc, cần chọn các giá trị ngay dưới, đúng tại và ngay trên ngưỡng chuyển bậc. Số tiền tăng thêm thuộc bậc tiếp theo phải được tách khỏi phần thu nhập đã tính ở các bậc trước.',
187:'Bộ kiểm thử tích hợp dùng hai kỳ có cấu hình khác nhau để phát hiện lỗi chọn tham số. Ví dụ dưới đây mô tả dữ liệu của bài thử trong mã nguồn [14].',
188:'Kỳ tháng 5/2026 dùng mức trần bảo hiểm xã hội 46,8 triệu đồng và mức ăn ca 730.000 đồng trong kịch bản thử.',
189:'Kỳ tháng 7/2026 dùng mức trần 50,6 triệu đồng và mức ăn ca 1,2 triệu đồng. Khi mở lại tháng 5, thông tin kỳ cũ phải giữ nguyên.',
190:'Kết quả của hai kịch bản chỉ xác nhận cách chương trình chọn tham số. Trước khi dùng để trả lương, đơn vị vận hành cần đối chiếu cấu hình với chính sách và văn bản đang áp dụng.',
192:'Yêu cầu bảo vệ thông tin cá nhân',
193:'Hồ sơ nhân sự bao gồm thông tin liên hệ, khoản thu nhập và dữ liệu chấm công. Việc thu thập và sử dụng từng nhóm dữ liệu cần có mục đích rõ ràng, xác định người được phép tiếp cận và thời hạn lưu trữ [3].',
194:'Đối với nhận diện khuôn mặt, hệ thống lưu mẫu đặc trưng riêng và kiểm tra sự đồng ý khi đăng ký. Việc mã hóa mẫu chỉ là một biện pháp kỹ thuật. Doanh nghiệp vẫn cần quy trình tiếp nhận yêu cầu, thu hồi và xử lý sự cố.',
197:'Chấm công tại thiết bị đầu cuối',
198:'Trình duyệt có thể xử lý khung hình ngay tại máy chấm công. Cách làm này giảm nhu cầu truyền liên tục hình ảnh từ camera đến máy chủ. Tốc độ còn phụ thuộc cấu hình thiết bị, ánh sáng và số người trong vùng quan sát.',
199:'Một số hướng nghiên cứu sử dụng chuyển động khuôn mặt để phát hiện giả mạo. Việc phát hiện khuôn mặt trong ảnh đơn lẻ chưa đủ chứng minh người đang đứng trước máy là người thật. Cần kiểm thử riêng từng tình huống trước khi đưa ra kết luận về khả năng chống giả mạo.',
204:'Khi nhân viên có kinh nghiệm nghỉ việc, đơn vị phải tuyển người thay thế, tổ chức bàn giao và phân bổ lại công việc. Việc theo dõi biến động theo phòng ban giúp người phụ trách chọn nơi cần tìm hiểu trước.',

252:'Phát hiện và đối chiếu khuôn mặt',
253:'Trong PeopleInsight AI, đăng ký mẫu và ghi nhận ngày công là hai thao tác khác nhau. Khi đăng ký, hồ sơ nhân viên xác định chủ thể của mẫu. Khi chấm công, thiết bị gửi đặc trưng cần so sánh và máy chủ tìm mẫu phù hợp trong phạm vi công ty.',
254:'Đoạn chương trình tại KioskPage.tsx nạp ba mô hình của face-api. SSD MobileNet V1 tìm vùng khuôn mặt, mạng định vị 68 điểm mốc hỗ trợ căn chỉnh, còn mạng nhận diện tạo vector đặc trưng. Hình sau minh họa riêng bài toán xác định điểm mốc.',
256:'Hình 1.10. Minh họa vị trí các điểm mốc trên khuôn mặt',
257:'Một điểm mốc biểu diễn vị trí hình học, còn một thành phần của vector đặc trưng biểu diễn kết quả học của mạng nhận diện. Do đó, số điểm mốc và số chiều vector có thể khác nhau. MediaPipe [7] là hướng tiếp cận tham khảo trong giai đoạn khảo sát.',
266:'Với hai vector x và y, khoảng cách Euclid là căn bậc hai của tổng các bình phương chênh lệch từng thành phần. Khoảng cách cosin bằng một trừ đi tích vô hướng đã chuẩn hóa. Máy chủ dùng cả hai đại lượng để loại kết quả có độ tương đồng thấp.',
268:'Hình 1.11. Phân bố khoảng cách và thời gian xử lý trong khảo sát ban đầu',
269:'Dịch vụ faceMatchingService.js quy định khoảng cách Euclid tối đa 0,60 và khoảng cách cosin tối đa 0,35. Khi có hai ứng viên, chương trình còn xét chênh lệch tối thiểu 0,15 giữa hai khoảng cách Euclid. Các ngưỡng này là tham số của phiên bản thử nghiệm. Muốn ước lượng tỷ lệ nhận nhầm và từ chối nhầm cần tập kiểm định độc lập với nhiều thiết bị.',
272:'Khi nhận câu hỏi, ứng dụng cung cấp danh sách công cụ phù hợp với vai trò. Chẳng hạn, câu hỏi về số ngày phép còn lại được ánh xạ sang thao tác tra cứu phép. Việc xác định công cụ và việc lấy số liệu là hai bước khác nhau.',
273:'Máy chủ kiểm tra ngữ cảnh phiên trước khi truy vấn. Trường hợp thiếu quyền phải được xử lý tại API, kể cả khi giao diện đã ẩn nút tương ứng. Đối với tài liệu nội bộ, hệ thống tìm các đoạn chính sách liên quan để hỗ trợ câu trả lời.',
275:'Hình 1.12. Luồng gọi công cụ của trợ lý nhân sự',
279:'Hình 1.13. Ví dụ ranh giới quyết định của các mô hình phân loại',
280:'Đồ án tham khảo tập IBM HR Analytics gồm 1.470 bản ghi [10] để nghiên cứu bài toán phân loại nghỉ việc. Thí nghiệm lựa chọn sáu đặc trưng có thể liên hệ với dữ liệu nhân sự. Phiên bản tích hợp tính điểm trực tiếp trên máy chủ Node.js.',
281:'Tiền xử lý. Với mỗi biến định lượng, dịch vụ dự báo đưa giá trị về thang đo dùng khi xây dựng mô hình. Việc thay đổi đơn vị của thu nhập hoặc khoảng cách di chuyển sẽ làm sai ý nghĩa của đầu vào.',
282:'Sáu biến gồm làm thêm giờ, thâm niên tại công ty, tổng số năm làm việc, thu nhập tháng, số công ty từng làm và khoảng cách từ nhà đến nơi làm việc. Việc loại bỏ thuộc tính nhân khẩu học chưa đủ để chứng minh mô hình công bằng.',
283:'Điểm dự báo được tính theo hàm p = 1/(1 + exp(−z)), trong đó z là tổng trọng số của các biến sau chuẩn hóa cộng hệ số chặn. Dịch vụ chia ba mức bằng hai ngưỡng 0,30 và 0,50. Nhân sự cần xem xét bối cảnh của từng trường hợp trước khi trao đổi.',
286:'Báo cáo thực nghiệm [15] ghi nhận AUC của hồi quy logistic là 0,716 và của rừng ngẫu nhiên là 0,7101. Chênh lệch nhỏ này chưa chứng minh mô hình thứ nhất luôn tốt hơn. Với F1 bằng 36,70%, mô hình đang dùng còn bỏ sót trường hợp nghỉ việc và đưa ra cảnh báo nhầm. Chương 4 phân tích hệ quả khi sử dụng kết quả này.',
301:'Thiết bị Kiosk nhận hình ảnh từ camera, trích xuất đặc trưng và gửi yêu cầu kèm thông tin xác thực thiết bị để ghi nhận công.',
303:'Từ góc nhìn của sáu tác nhân, em lựa chọn sáu quy trình để đặc tả. Mỗi quy trình có điều kiện bắt đầu, quyền thao tác và kết quả lưu trữ riêng.',
306:'Mục đích thực hiện. Chấm công cho một người tại một thời điểm, tránh tạo bản ghi nhầm khi nhiều người cùng xuất hiện.',
307:'Hoạt động nghiệp vụ. Kiosk kiểm tra kết nối thiết bị và camera. Khi tìm thấy một khuôn mặt ổn định, trình duyệt trích xuất vector. Máy chủ đối chiếu với mẫu của công ty, kiểm tra ca và trả về kết quả vào ca, tan ca hoặc lý do từ chối.',
314:'Mục đích thực hiện. Tổng hợp dữ liệu công đã xác nhận, đối chiếu khoản khấu trừ và bảo vệ kỳ lương sau khi khóa.',
318:'Mục đích thực hiện. Cho phép người dùng tìm quy định nội bộ và tra cứu các số liệu mà tài khoản được phép xem.',
325:'Mục đích thực hiện. Cung cấp cho nhân sự một dấu hiệu để ưu tiên tìm hiểu nguyên nhân biến động theo nhóm.',
326:'Hoạt động nghiệp vụ. Máy chủ tổng hợp sáu biến, tính điểm theo mô hình hồi quy logistic và phân nhóm rủi ro. Người quản lý có thẩm quyền xem các chỉ báo, đối chiếu với hoàn cảnh làm việc và lựa chọn cách hỗ trợ phù hợp.',
329:'Mục đích thực hiện. Tập trung tin tuyển dụng, hồ sơ và phản hồi lịch phỏng vấn, giúp cán bộ tuyển dụng kiểm tra thông tin trước khi chuyển vòng.',
330:'Hoạt động nghiệp vụ. Ứng viên chọn tin đang mở, nhập thông tin và nộp hồ sơ. Nhân sự xem kết quả đối chiếu, kiểm tra CV và xếp lịch. Ứng viên xác thực email để theo dõi tiến độ, nhận lịch hoặc đề nghị đổi lịch. Sau khi lịch thay đổi, phản hồi gắn với lịch cũ phải bị từ chối.',
342:'Tác nhân thiết bị Kiosk. Xác thực thiết bị, ghi nhận khuôn mặt trong vùng quét và hiển thị kết quả máy chủ trả về.',
371:'Biểu đồ tuần tự',
381:'Biểu đồ hoạt động',
388:'Quy trình tuyển dụng, sàng lọc hồ sơ và mời phỏng vấn',
399:'Quan hệ phụ thuộc. Các dịch vụ dùng chung như gửi thư và thông báo được tách khỏi phần hiển thị để có thể thay bằng bộ mô phỏng khi kiểm thử.',
400:'Kiểm soát truy cập. Luồng xử lý thông thường đi từ giao diện qua tuyến API, bộ kiểm tra quyền và dịch vụ nghiệp vụ đến tầng lưu trữ. Tuyến công khai chỉ trả các trường được phép công bố.',
404:'Kiosk tại văn phòng sử dụng camera, mô hình nhận diện tải theo nhu cầu và mã thiết bị. Giới hạn của cơ chế nhận diện được trình bày tại Chương 1.',
415:'Tầng dữ liệu khai báo 11 mô hình Mongoose. Dữ liệu phỏng vấn, hồ sơ và bản nháp của ứng viên nằm trong tin tuyển dụng tương ứng.',
419:'Thiết kế chi tiết các gói',
}
for i,s in changes.items():txt(i,s)
for i in (38,39,40):fmt(p[i])
for j,s in enumerate(['Mã nhân viên và mật khẩu được quản lý theo tài khoản nội bộ. Nhân viên đăng nhập bằng email và mật khẩu, sau đó nhập yếu tố xác thực bổ sung nếu đã bật. Ứng viên dùng mã OTP hoặc liên kết gửi tới email ứng tuyển.','','','','','Kiosk kiểm tra kết nối thiết bị, nhận diện một khuôn mặt và gửi đặc trưng đến máy chủ. Máy chủ xác định người phù hợp, kiểm tra ca và trả kết quả.','Nhân viên cấp quyền vị trí để chấm công theo phạm vi văn phòng. Máy chủ có API QR chấm công riêng. QR không phải lựa chọn đăng nhập trên giao diện hiện tại.','','Tổng hợp thu nhập, bảo hiểm, thuế và khoản khấu trừ theo kỳ. Kiểm tra quyền trước khi tính, khóa, mở khóa hoặc đọc phiếu.','Tra cứu chính sách và số liệu cá nhân thông qua các công cụ giới hạn theo quyền.','Phân nhóm nguy cơ theo sáu đặc trưng. Điểm số chỉ hỗ trợ việc xem xét của nhân sự.','Công bố vị trí, nhận CV, quản lý trạng thái, mời phỏng vấn và tiếp nhận phản hồi từ cổng ứng viên.'],1):
 if s:tabs[2].cell(j,1).text=s
tabs[2].cell(1,0).text='Xác thực người dùng'
tabs[3].cell(0,0).text='Tiêu chí'
for j,s in enumerate(['Tải các mô hình nhận diện khi mở chức năng cần camera. Ghi nhận thời gian phản hồi theo thiết bị thay vì mặc định một tốc độ cho mọi máy.','Băm mật khẩu, kiểm tra phiên và phạm vi công ty, ghi nhật ký thao tác nhạy cảm.','Các trang chính phải đọc được trên máy tính và điện thoại. Camera và vị trí cần sự cho phép của người dùng.','Hiển thị trạng thái đang tải, dữ liệu trống và lỗi riêng biệt. Thao tác xóa cần xác nhận.','Phân tách dịch vụ với tầng dữ liệu. Khi triển khai nhiều máy chủ, cần xem xét trạng thái lưu trong bộ nhớ và lịch chạy nền.'],1):tabs[3].cell(j,1).text=s
tabs[5].rows[10].cells[-1].text='4. Thiết bị xác nhận chỉ có một khuôn mặt, trích xuất vector 128 chiều và gửi yêu cầu đối chiếu.'
tabs[7].rows[11].cells[-1].text='4. Dịch vụ tính thu nhập, bảo hiểm, thuế và lương thực nhận theo bộ tham số của kỳ được chọn.'
tabs[8].rows[6].cells[-1].text='Phản hồi chứa thông tin được phép tra cứu hoặc lý do yêu cầu không thể thực hiện.'
tabs[10].rows[12].cells[-1].text='7. Hệ thống hỗ trợ đối chiếu yêu cầu vị trí với dữ liệu hồ sơ để nhân sự xem xét.'
for j in range(2,11):
 tablefmt(tabs[j],([5,11] if j<4 else [1.4,4.1,10.5] if j==4 else None),11.5)
for i in range(102,423):
 x=p[i]
 if x._p.getparent() is None:continue
 if x._p.xpath('.//w:drawing'):
  x.paragraph_format.keep_with_next=True;x.paragraph_format.line_spacing=1.0;x.alignment=A.CENTER;x.paragraph_format.first_line_indent=Cm(0)
  for sh in x._p.xpath('.//wp:inline'):
   ext=sh.xpath('./wp:extent')[0];cx=int(ext.get('cx'));cy=int(ext.get('cy'));scale=min(1,Cm(15.9)/cx,Cm(19)/cy)
   for wh in [ext]+sh.xpath('.//a:xfrm/a:ext'):
    wh.set('cx',str(round(cx*scale)));wh.set('cy',str(round(cy*scale)))
 elif i in [158,288,392]:
  chapter=[158,288,392].index(i)+1;sub=0;subsub=0;txt(i,f'CHƯƠNG {chapter}. '+x.text.strip());title(x)
 elif i>158 and x.style.name=='Heading 2':
  sub+=1;subsub=0;txt(i,f'{chapter}.{sub}. '+x.text.strip());title(x,2)
 elif i>158 and x.style.name=='Heading 3':
  subsub+=1;txt(i,f'{chapter}.{sub}.{subsub}. '+x.text.strip());title(x,3)
 elif i in (335,374,377,380,384,387,390) or x.style.name in ['Bảng','Hình ảnh']:
  t=x.text.strip().replace('Bảng  ','Bảng ').replace('Usecase','Ca sử dụng').replace('Use Case','ca sử dụng')
  if i in (374,377,380,384,387,390):t=re.sub(r'^Hình 2\.\d+',f'Hình 2.{[374,377,380,384,387,390].index(i)+8}',t)
  t=re.sub(r'^(Bảng \d+\.\d+) ',r'\1. ',t)
  caption(x,t,t.startswith('Hình'))
 elif x.style.name=='Normal' and i>=104 and x.text.strip():fmt(x)
def picstate(i):
 return p[i]._p.getparent() is not None

h('3.2.1. Tổ chức màn hình theo đối tượng sử dụng',3)
para('Ứng viên cần tìm được vị trí và theo dõi hồ sơ mà không phải có tài khoản nhân viên. Vì vậy, cổng tuyển dụng có điều hướng riêng đến danh sách việc làm, nội dung doanh nghiệp và không gian ứng viên. Trang đăng nhập nhân viên sử dụng email và mật khẩu. Với tài khoản đã bật xác thực bổ sung, biểu mẫu tiếp nhận mã xác thực ở bước tiếp theo.')
para('Trong khu vực nội bộ, nhân viên có thể tra cứu dữ liệu cá nhân. Quản lý cần xem đơn thuộc phạm vi phụ trách, trong khi nhân sự có thêm thao tác với bảng lương và tuyển dụng. Việc ẩn chức năng theo vai trò giúp rút ngắn thao tác. Máy chủ vẫn kiểm tra quyền trong từng yêu cầu.')
h('3.2.2. Bố cục và phản hồi thao tác',3)
para('Trên màn hình rộng, thanh điều hướng đặt bên trái để dành phần giữa cho bảng, bộ lọc và biểu đồ. Trên điện thoại, các khối thông tin được xếp lại theo chiều dọc. Bảng nhiều cột cần cho phép cuộn trong vùng riêng. Khi mở hộp thoại, người dùng phải nhìn thấy tiêu đề, trường cần nhập và thao tác xác nhận.')
para('Cấu hình giao diện ưu tiên Inter cho tiêu đề và Be Vietnam Pro cho nội dung. Trạng thái được thể hiện bằng chữ kèm màu để phân biệt đơn chờ duyệt, đơn đã xử lý và trường hợp lỗi. Chẳng hạn, khi chưa phát sinh phiếu lương, màn hình báo kỳ trống. Nếu yêu cầu tải thất bại, người dùng nhận thông báo lỗi thay vì số tiền bằng 0.')
h('3.2.3. Bản phác thảo giao diện',3)
fig(419,'Hình 3.3. Bố cục bảng điều khiển trên máy tính')
para('Thứ tự đọc bắt đầu từ thông tin tài khoản và các thao tác thường dùng, tiếp theo là các chỉ số và danh sách cần xử lý. Các khối có thể thay đổi theo quyền tài khoản. Người dùng không phải rời bảng điều khiển để kiểm tra số đơn còn chờ.')
fig(422,'Hình 3.4. Bố cục màn hình di động và Kiosk chấm công')
para('Hai màn hình trên phục vụ hai hoàn cảnh sử dụng khác nhau. Nhân viên thao tác trực tiếp trên điện thoại, còn tại Kiosk người dùng cần đọc được hướng dẫn và kết quả ở khoảng cách xa hơn. Khi chưa cấu hình mã thiết bị, Kiosk hiển thị hướng dẫn cấu hình thay vì báo đã kết nối.')
h('3.3. Thiết kế lớp và dịch vụ')
h('3.3.1. Trách nhiệm của các thành phần',3)
para('Trong mã nguồn, Mongoose mô tả cấu trúc tài liệu và ràng buộc khi lưu. Các hàm dịch vụ chịu trách nhiệm xử lý nghiệp vụ. Sơ đồ lớp dưới đây biểu diễn cả hai nhóm theo trách nhiệm logic. Một dịch vụ có thể là mô-đun xuất các hàm JavaScript, không nhất thiết được triển khai bằng từ khóa class.')
table('Bảng 3.1. Trách nhiệm của mô hình và dịch vụ nghiệp vụ',[
['Thành phần','Dữ liệu đầu vào','Trách nhiệm và kết quả'],
['User và authService','Email, mật khẩu, mã bổ sung khi có','Xác minh tài khoản và cấp phiên. Làm mới phiên chỉ khi thông tin xác thực còn hợp lệ.'],
['FaceTemplate và dịch vụ đối chiếu','Mẫu đã đăng ký, vector từ thiết bị','Giải mã mẫu trong phạm vi công ty, đối chiếu và trả kết quả nhận diện.'],
['AttendanceLog và dịch vụ Kiosk','Mã thiết bị, nhân viên, ngày công','Đối chiếu trạng thái hiện tại trước khi ghi thời điểm vào ca hoặc tan ca.'],
['LeaveRequest và dịch vụ đơn từ','Loại đơn, thời gian, người duyệt','Kiểm tra số dư và thứ tự phê duyệt. Ghi nhận người thực hiện và trạng thái mới.'],
['Payroll và dịch vụ tính lương','Kỳ, hồ sơ lương, công, đơn và cấu hình','Tính thu nhập, khấu trừ, lương thực nhận và kiểm tra trạng thái khóa.'],
['JobPosting và dịch vụ tuyển dụng','Tin tuyển, hồ sơ, thời điểm phỏng vấn','Kiểm tra trạng thái tin và quyền truy cập. Cập nhật ứng viên trong đúng tin.'],
['PolicyChunk và dịch vụ tra cứu','Câu hỏi và phạm vi công ty','Chọn các đoạn nội quy liên quan để hỗ trợ giải thích cho người dùng.']
],[4.2,4.4,7.4])
h('3.3.2. Mối quan hệ giữa các lớp',3)
fig(441,'Hình 3.5. Quan hệ giữa các mô hình dữ liệu và dịch vụ')
para('Một người dùng có thể vừa là người lập đơn, vừa là người phê duyệt đơn của nhóm. Hai quan hệ này cần được kiểm tra độc lập. Nếu chỉ kiểm tra vai trò quản lý, hệ thống có thể cho phép người dùng tự duyệt đơn của mình. Vì vậy, bước duyệt còn so sánh người thực hiện với chủ đơn và trạng thái hiện tại.')
h('3.4. Thiết kế cơ sở dữ liệu')
h('3.4.1. Tổ chức dữ liệu trong MongoDB',3)
para('Hệ thống có 11 tập tài liệu. Tên trong các bảng dưới đây là tên collection do Mongoose ánh xạ tại thời điểm chạy. Trường _id xác định duy nhất một tài liệu. Trừ companies, mỗi tập có companyId để phân định doanh nghiệp. Các trường được chọn là trường phục vụ giải thích nghiệp vụ, không phải toàn bộ lược đồ.')
table('Bảng 3.2. Dữ liệu tổ chức, hồ sơ và nhận diện',[
['Collection','Trường tiêu biểu','Ý nghĩa và liên kết'],
['companies','name, code, settings, jobAlerts','Tên, mã đơn vị, cấu hình dùng chung và đăng ký nhận thông tin việc làm.'],
['departments','parentDepartmentId, managerId','Liên kết với đơn vị cấp trên và người quản lý. Đơn vị cấp gốc không bắt buộc có cấp trên.'],
['users','employeeCode, departmentId, role, contracts, leaveBalance','Mã nhân viên, đơn vị và vai trò. Hợp đồng và số dư nghỉ gắn với hồ sơ nhân viên.'],
['facetemplates','userId, encryptedPayload, hasConsent, modelVersion','Lưu mẫu mã hóa, sự đồng ý và phiên bản mô hình. Không gửi mẫu qua API danh sách nhân viên.']
],[3.9,5.4,6.7])
para('Thiết kế tách mẫu khuôn mặt khỏi hồ sơ thông thường để giới hạn truy cập. Khi lấy danh sách nhân viên, giao diện chỉ cần tên, mã và phòng ban. Khi xác thực khuôn mặt, dịch vụ mới truy cập mẫu của doanh nghiệp tương ứng. Mã nhân viên có ý nghĩa trong phạm vi đơn vị, còn tham chiếu giữa các tài liệu sử dụng ObjectId.')
table('Bảng 3.3. Dữ liệu chấm công, đơn từ và lương',[
['Collection','Trường tiêu biểu','Đơn vị ghi nhận'],
['attendancelogs','userId, date, checkInTime, checkOutTime, method, status','Ngày công của một người. Các trường thời gian vào, ra và số phút làm việc được dùng để tổng hợp công.'],
['leaverequests','userId, type, startDate, endDate, status, managerApproval, hrApproval','Một yêu cầu cùng kết quả của từng bước duyệt. Loại đơn quyết định cách kiểm tra số dư hoặc giờ làm thêm.'],
['payrolls','userId, period, grossIncome, personalIncomeTax, netSalary, periodLockedAt','Phiếu của một nhân viên theo kỳ. Mốc khóa giúp ngăn thao tác tính lại khi kỳ đã chốt.']
],[3.9,5.4,6.7])
para('Ví dụ, khi nhân viên nộp đơn nghỉ năm, tài liệu đơn lưu người yêu cầu, ngày nghỉ và bước duyệt. Nếu từ chối, không được coi khoảng thời gian đó là nghỉ đã duyệt. Khi tổng hợp lương, dịch vụ phải phân biệt ngày nghỉ hưởng lương với ngày chưa có dữ liệu chấm công. Hai tình huống đều có thể thiếu thời gian vào ca nhưng có ý nghĩa khác nhau.')
table('Bảng 3.4. Dữ liệu thông báo, kiểm toán, chính sách và tuyển dụng',[
['Collection','Trường tiêu biểu','Mục đích sử dụng'],
['notifications','userId, title, type, isRead, remindAt','Hiển thị thông tin theo người nhận, ghi trạng thái đã đọc và thời điểm nhắc lại.'],
['auditlogs','userId, targetUserId, action, timestamp','Phân biệt người thực hiện với người chịu tác động, phục vụ kiểm tra thao tác nhạy cảm.'],
['policychunks','title, content, category, embedding','Lưu đoạn nội quy theo chủ đề, kèm vector khi đã được tạo.'],
['jobpostings','departmentId, title, status, candidates','Tin thuộc một phòng ban. Mảng ứng viên chứa hồ sơ, lịch sử trạng thái và thông tin phỏng vấn.']
],[3.9,5.4,6.7])
h('3.4.2. Liên kết và ràng buộc dữ liệu',3)
fig(471,'Hình 3.6. Sơ đồ liên kết của 11 collection trong MongoDB',13)
para('Các đường nối biểu diễn tham chiếu logic. MongoDB không tự kiểm tra khóa ngoại như hệ quản trị quan hệ. Ví dụ, dịch vụ tuyển dụng cần kiểm tra phòng ban còn tồn tại trong đúng công ty trước khi ghi tin. Khi đóng tin, ứng dụng loại vị trí đó khỏi danh sách công khai nhưng vẫn giữ hồ sơ để nhân sự xử lý.')
para('Việc nhúng ứng viên giúp đọc lịch sử theo từng vị trí. Đổi lại, kích thước tài liệu tăng theo số hồ sơ. Hệ thống giới hạn số phiên bản giới thiệu CV và chỉ trả trường phù hợp cho từng vai trò. Nếu số hồ sơ trong một tin tăng mạnh, hướng cải tiến là đo kích thước thực tế và đánh giá việc phân trang hoặc tách dữ liệu.')
h('CHƯƠNG 4. XÂY DỰNG ỨNG DỤNG',1)
h('4.1. Công cụ và môi trường thực hiện')
para('Em đối chiếu mã nguồn tại phiên bản bc6e604, dựng giao diện từ thư mục frontend và chạy các bộ kiểm thử trong backend. Dữ liệu minh họa được tạo trên cơ sở dữ liệu MongoDB riêng. Ảnh chụp trong chương này dùng các tài khoản thử nghiệm, vì vậy một số danh sách ở trạng thái chưa phát sinh dữ liệu.')
table('Bảng 4.1. Công nghệ sử dụng trong phiên bản thực nghiệm',[
['Thành phần','Công cụ','Vai trò'],
['Trình duyệt','React, TypeScript, Vite, Tailwind CSS','Tổ chức trang, kiểm tra kiểu, đóng gói giao diện và bố trí theo chiều rộng màn hình.'],
['Máy chủ','Node.js, Express, Socket.IO','Cung cấp API, xử lý yêu cầu, xác thực phiên và chuyển thông báo tới người nhận.'],
['Dữ liệu','MongoDB, Mongoose','Quản lý lược đồ, chỉ mục, truy vấn và dữ liệu nhúng.'],
['Kiosk','face-api, TensorFlow.js','Phát hiện khuôn mặt, xác định điểm mốc và trích xuất đặc trưng tại trình duyệt.'],
['Trợ lý và dự báo','Gemini, công cụ nghiệp vụ, hồi quy logistic','Hỗ trợ tra cứu, đối chiếu CV và tính chỉ báo nguy cơ nghỉ việc theo các biến đã chọn.'],
['Kiểm thử','Jest, Supertest, Playwright, Chrome','Kiểm tra hàm tính toán, phản hồi API, luồng hiển thị và ghi nhận ảnh minh họa.']
],[3.3,4.7,8])
para('Trong môi trường phát triển, lệnh npm run dev tại thư mục gốc khởi động frontend ở cổng 5173 và backend ở cổng 5000. Tiến trình kiểm tra cổng trước khi chạy để tránh mở hai phiên. Lịch quét hợp đồng và chốt công chỉ khởi tạo sau khi máy chủ đã lắng nghe thành công.')
h('4.2. Kết quả xây dựng các chức năng')
screens=[
('login','Đăng nhập nội bộ','Tài khoản nội bộ sử dụng email và mật khẩu. Biểu mẫu hỗ trợ hiển thị mật khẩu và khôi phục truy cập. Khi máy chủ yêu cầu xác thực bổ sung, người dùng nhập mã trước khi vào bảng điều khiển. Phiên bản này đã bỏ nút đổi ngôn ngữ và hai lựa chọn đăng nhập QR, Passkey trên màn hình.'),
('home','Bảng điều khiển của ban giám đốc','Sau khi đăng nhập, bảng điều khiển hiển thị các chức năng theo vai trò. CEO và quản lý nhân sự có thể mở báo cáo tổng hợp ngay tại đây, xem số lượng tin mở, nhân viên, công hợp lệ, đơn chờ và phiếu đã khóa. Báo cáo hỗ trợ xuất Excel và in.'),
('users','Danh sách nhân viên và bộ lọc','Màn hình cho phép tìm nhân viên theo thông tin nhận dạng công việc. Khi kiểm tra một thay đổi, người phụ trách mở đúng hồ sơ trước khi sửa. Thông tin tiền lương được kiểm soát riêng với quyền xem danh sách.'),
('attendance','Chấm công và lịch sử công','Nhân viên có thể xem tình trạng chấm công trong ngày. Khi sử dụng GPS, trình duyệt yêu cầu quyền truy cập vị trí. Nếu không lấy được vị trí, ứng dụng cần hướng dẫn người dùng kiểm tra quyền trước khi thử lại.'),
('leave-requests','Theo dõi và xử lý đơn từ','Người lập chọn loại đơn và khoảng thời gian. Quản lý xem đơn thuộc phạm vi phụ trách và thực hiện bước duyệt trước khi chuyển đến nhân sự. Ca thử ở mục 4.3 kiểm tra cả trường hợp chuyển sai thứ tự.'),
('payrolls','Bảng lương theo kỳ','Người phụ trách chọn tháng để xem kết quả tính và trạng thái khóa. Khi chuyển nhanh giữa các tháng, trang chỉ sử dụng phản hồi thuộc yêu cầu mới nhất. Trên dữ liệu minh họa, kỳ chưa có phiếu được hiển thị riêng để tránh nhầm với lỗi kết nối.'),
('careers','Cổng tuyển dụng công khai','Ứng viên tìm theo vị trí, kỹ năng hoặc địa điểm. Gợi ý xuất hiện khi nhập. Khi bật tìm theo ngữ nghĩa, ứng dụng gửi yêu cầu xếp hạng các tin công khai. Nếu dịch vụ không phản hồi, ứng dụng có thể quay về lọc từ khóa.'),
('recruitment','Quản lý tin và hồ sơ ứng tuyển','Cán bộ tuyển dụng chọn phòng ban, mô tả yêu cầu và khai báo khoảng lương. Khi lưu, máy chủ kiểm tra phòng ban và mức lương. Đóng tin làm thay đổi danh sách ở cổng công khai. Phần quản lý vẫn cần dữ liệu của tin đã đóng để theo dõi hồ sơ.'),
('candidate-portal','Không gian ứng viên','Ứng viên xác thực bằng OTP hoặc liên kết gửi đến email đã nộp hồ sơ. Sau xác thực, người dùng có thể cập nhật thông tin bổ sung, lưu bản nháp giới thiệu và phản hồi lịch phỏng vấn. Khi nhà tuyển dụng đổi lịch, phản hồi dựa trên lịch cũ bị từ chối.'),
('retention','Theo dõi nguy cơ nghỉ việc','Trang phân tích trình bày kết quả theo phạm vi dữ liệu được phép xem. Khi chưa đủ dữ liệu, người đọc không thể suy ra tỷ lệ nghỉ việc từ các ô trống. Kết quả phân loại cần được đối chiếu với tình hình của nhóm và trao đổi trực tiếp với nhân viên.'),
('settings','Cấu hình nghiệp vụ doanh nghiệp','Các tham số dùng chung được quản lý trên màn hình cấu hình. Trước khi thay đổi một tham số ảnh hưởng đến lương, người phụ trách cần kiểm tra kỳ hiệu lực và đối chiếu với phiếu ở kỳ trước.')]
for j,(file,label,desc) in enumerate(screens,1):
 if j in [1,3,5,7,9,11]:h({1:'4.2.1. Truy cập và tổng quan',3:'4.2.2. Hồ sơ và chấm công',5:'4.2.3. Đơn từ và tiền lương',7:'4.2.4. Đồng bộ tin tuyển dụng',9:'4.2.5. Hồ sơ ứng viên và phân tích nhân sự',11:'4.2.6. Cấu hình hệ thống'}[j],3)
 fig(file,f'Hình 4.{j}. {label}',9.1);para(desc)

h('4.3. Kiểm thử ứng dụng')
h('4.3.1. Môi trường và phương pháp',3)
para('Em chạy Jest theo thứ tự từng bộ với tùy chọn --runInBand, giới hạn mỗi ca ở 60 giây và chỉ định cơ sở dữ liệu riêng trên MongoDB cục bộ. Supertest tạo yêu cầu tới ứng dụng Express để kiểm tra phản hồi và trạng thái sau thao tác. Các kịch bản cần gửi thư hoặc gọi dịch vụ ngoài có thể dùng đối tượng mô phỏng. Kết quả của chúng chỉ xác nhận cách ứng dụng xử lý phản hồi.')
para('Ba kỹ thuật được sử dụng gồm phân lớp tương đương theo vai trò, kiểm tra biên của dữ liệu đầu vào và kiểm tra chuyển trạng thái. Ví dụ, cùng thao tác đọc phiếu lương được thực hiện bởi chủ phiếu, quản lý và nhân sự. Với ngày nghỉ, bộ thử phân biệt số ngày hợp lệ với số ngày vượt số dư. Với kỳ lương, yêu cầu tính được lặp lại sau khi đã khóa.')
para('Các bảng sau trình bày 15 tình huống tiêu biểu. Một ca Jest có thể kiểm tra nhiều tình huống liên tiếp, chẳng hạn đóng rồi mở lại một tin. Do đó không cộng số hàng trong các bảng này vào tổng số ca tự động.')
cases=[
('Quy trình nộp và phê duyệt đơn', 'DV',[
('Nộp đơn nghỉ năm','Nhân viên có đủ số dư','Tạo đơn chờ duyệt','PENDING'),
('Vượt số dư nghỉ','Số ngày xin nghỉ lớn hơn số dư','Từ chối yêu cầu','HTTP 422'),
('Tự duyệt đơn','Người duyệt cũng là chủ đơn','Chặn thao tác','HTTP 403'),
('Duyệt sai thứ tự','Nhân sự duyệt trước quản lý','Không chấp nhận chuyển bước','HTTP 400'),
('Nộp đơn làm thêm','Loại OT và dữ liệu hợp lệ','Tiếp nhận yêu cầu','Tạo đơn OT')]),
('Phân quyền và khóa kỳ lương','LG',[
('Tính lương sai quyền','Tài khoản nhân viên','Từ chối tính lương','HTTP 403'),
('Khóa kỳ tháng 5','Nhân sự khóa kỳ đã tính','Lưu thời điểm khóa','Có mốc khóa'),
('Tính lại kỳ khóa','Kỳ 05/2026 đã khóa','Báo xung đột','HTTP 409'),
('Khóa hai lần','Gửi lại yêu cầu khóa','Không khóa lặp','HTTP 409'),
('Đọc lương cấp dưới','Quản lý đọc phiếu của nhân viên','Từ chối đọc','HTTP 403')]),
('Đồng bộ tin tuyển dụng và hồ sơ','TD',[
('Nhập sai khoảng lương','Tối thiểu 200, tối đa 100','Từ chối tạo tin','HTTP 400'),
('Phòng ban không còn','Mã đơn vị không tồn tại','Không tạo tin','HTTP 400'),
('Sửa địa điểm','Đổi thành QA Office','Tin công khai phản ánh thay đổi','Đúng địa điểm'),
('Đóng rồi mở lại','OPEN → CLOSED → OPEN','Tin ẩn rồi xuất hiện lại','Đúng thứ tự'),
('Dùng lại mã truy cập','Đã dùng mã hoặc liên kết một lần','Không cấp hai phiên từ cùng yêu cầu','Chặn dùng lại')])]
for j,(titlecase,key,rows) in enumerate(cases,2):
 h(f'4.3.{j}. '+titlecase,3)
 table(f'Bảng 4.{j}. Kiểm thử {titlecase.lower()}',[['Mã','Thao tác','Điều kiện thử','Mong đợi','Thực tế','Kết quả']]+[[key+str(k+1),*row,'Đạt']for k,row in enumerate(rows)],[1.45,3.0,3.65,3.6,2.8,1.5],11)
 para(['Hai lỗi tự duyệt và duyệt vượt cấp có nguyên nhân khác nhau. Tự duyệt là lỗi về quyền đối với chính bản ghi. Duyệt vượt cấp là lỗi về trạng thái của đơn. Bộ kiểm thử phân biệt hai trường hợp bằng mã phản hồi và điều kiện trước thao tác.',
 'Sau khi khóa kỳ, việc từ chối yêu cầu tính lại giúp bảo vệ kết quả đã chốt. Hệ thống cũng tách quyền quản lý nhân viên khỏi quyền đọc lương. Vì vậy, quản lý có thể thực hiện nghiệp vụ duyệt đơn nhưng bị từ chối khi đọc trực tiếp phiếu của cấp dưới.',
 'Ca thử kiểm tra đồng thời API nội bộ và danh sách công khai. Sau khi thay đổi trạng thái, bài thử tìm lại tin theo mã định danh. Việc chỉ kiểm tra thông báo lưu thành công trên giao diện sẽ không phát hiện được trường hợp tin đã đóng vẫn xuất hiện cho ứng viên.'][j-2])
h('4.3.5. Tổng hợp kết quả và giới hạn',3)
para('Lần chạy ghi nhận 27/27 bộ và 273/273 ca đạt, không có ca thất bại. Thời gian Jest báo cáo là 230,78 giây. Đây là thời gian chạy toàn bộ bộ kiểm thử trên máy thực hiện, không phải thời gian phản hồi của một yêu cầu. Phụ lục A ghi lại lệnh chạy và cách đối chiếu các ca tiêu biểu.')
para('Kết quả trên không bao gồm một đợt đo tải đồng thời, kiểm thử giao thư đến hộp thư thật hay đánh giá khả năng chống giả mạo bằng camera. Ảnh chụp màn hình chứng minh trạng thái hiển thị tại thời điểm ghi nhận. Để đưa vào vận hành, cần chạy thử với người dùng được phép, thiết bị và chính sách của từng đơn vị.')
h('4.4. Đánh giá chỉ báo nguy cơ nghỉ việc')
para('Bảng 4.5 tổng hợp lại báo cáo thí nghiệm có trong kho mã [15]. Các giá trị thuộc thí nghiệm mô hình trên tập IBM HR Analytics, độc lập với 273 ca Jest. AUC đo khả năng xếp hạng hai nhóm trên nhiều ngưỡng. Độ chính xác của cảnh báo và độ bao phủ phụ thuộc ngưỡng phân loại đã chọn.')
table('Bảng 4.5. So sánh các phương pháp dự báo trên tập thử',[
['Phương pháp','Precision','Recall','F1','AUC'],
['Luật cơ sở','32,86%','48,94%','39,32%','0,6843'],
['Hồi quy logistic','32,26%','42,55%','36,70%','0,7160'],
['Rừng ngẫu nhiên','40,74%','23,40%','29,73%','0,7101']],[5.7,2.8,2.5,2.5,2.5])
para('Hồi quy logistic có AUC cao nhất trong ba phương pháp, nhưng F1 thấp hơn phương pháp dùng luật. Với precision 32,26%, chỉ khoảng một phần ba số cảnh báo dương tính trong phép thử ứng với trường hợp nghỉ việc. Vì vậy, dùng cảnh báo để tự động đưa ra quyết định nhân sự sẽ tạo ra nhiều kết luận thiếu căn cứ.')
para('Cách sử dụng phù hợp trong phạm vi đồ án là xem tín hiệu theo nhóm, tìm hiểu nguyên nhân có thể thay đổi được và đánh giá lại trên dữ liệu của đơn vị. Trước khi áp dụng, cần so sánh với một phương pháp đơn giản, chọn ngưỡng theo mục tiêu sử dụng và theo dõi sai số qua nhiều kỳ.')
h('KẾT LUẬN',1)
h('Kết quả đạt được')
para('Đồ án xuất phát từ một vấn đề cụ thể trong quản lý nhân sự. Khi một đơn nghỉ thay đổi trạng thái, bảng công và dữ liệu tính lương phải phản ánh cùng một quyết định. Việc đưa các nghiệp vụ về cùng hệ thống cho phép kiểm tra người thực hiện, thời điểm xử lý và điều kiện để chuyển sang bước tiếp theo.')
para('Em đã xây dựng các chức năng quản lý hồ sơ, phòng ban, chấm công, phê duyệt đơn và tính lương theo kỳ. Cổng tuyển dụng và không gian ứng viên dùng chung dữ liệu tin tuyển dụng với bộ phận nhân sự. Các công cụ hỗ trợ bằng AI tập trung vào tra cứu chính sách, đối chiếu hồ sơ và phân tích biến động nhân sự.')
para('Trong quá trình kiểm thử, các tình huống có giá trị nhất là những thao tác hợp lệ về mặt giao diện nhưng sai về quyền hoặc thời điểm. Ba ví dụ là quản lý tự duyệt đơn, tính lại kỳ lương đã khóa và trả lời lịch phỏng vấn sau khi lịch đã thay đổi. Các trường hợp này cho thấy cần kiểm tra lại điều kiện tại máy chủ ngay khi ghi dữ liệu.')
h('Hạn chế và hướng phát triển')
para('Bộ kiểm thử hiện chủ yếu phản ánh hành vi trên dữ liệu được chuẩn bị trước. Kết quả chưa thể đại diện cho mọi doanh nghiệp. Kiosk cần được đánh giá riêng theo ánh sáng, loại camera và điều kiện sử dụng. Chức năng gửi thư và thông báo đẩy cần thử trên hạ tầng vận hành với sự đồng ý của người nhận.')
para('Hướng phát triển trước mắt là tổ chức một đợt dùng thử có kiểm soát. Với nghiệp vụ lương, em đề xuất đối chiếu kết quả trên các kỳ liên tiếp và ghi nhận chênh lệch theo từng khoản. Với chấm công, cần đo cả tỷ lệ nhận nhầm và tỷ lệ từ chối nhầm. Với mô hình nghỉ việc, cần kiểm định bằng dữ liệu phù hợp, theo dõi chất lượng cảnh báo và duy trì bước xem xét của cán bộ nhân sự.')
h('PHỤ LỤC',1)
h('Phụ lục A. Tái lập kiểm thử')
para('Phiên bản đối chiếu là bc6e604 trong kho AnhTuan112004/DATN. Chuẩn bị Node.js, npm và MongoDB, cài phụ thuộc bằng npm ci tại thư mục gốc và cấu hình môi trường theo mẫu của dự án. Chỉ định MONGODB_URI tới một cơ sở dữ liệu thử nghiệm riêng trước khi chạy Jest. Không chạy bộ kiểm thử ghi dữ liệu trên cơ sở dữ liệu vận hành.')
for a,b in [('1. Dựng giao diện','npm --prefix frontend run build'),('2. Kiểm thử backend','npm --prefix backend test -- --silent --testTimeout=60000'),('3. Chạy thử tại máy','npm run dev')]:
 x=para(a);x.runs[0].bold=True;x.paragraph_format.keep_with_next=True
 x=fmt(d.add_paragraph(b),11,A.LEFT,1.1,4,0);x.runs[0].font.name='Consolas'
para('Ảnh minh họa được chụp bằng Chrome từ bản dựng giao diện ở kích thước 1440 × 900 px. API dùng máy chủ Express cục bộ và dữ liệu tài khoản thử. Khi chưa đăng nhập, yêu cầu khôi phục phiên có thể nhận mã 401. Ứng dụng tiếp tục hiển thị giao diện công khai.')
h('Phụ lục B. Địa chỉ đối chiếu trong mã nguồn')
for a,b in [('Đơn từ','backend/tests/leave/leaveRequests.test.js'),('Tiền lương','backend/tests/payroll/payrollWorkflow.test.js'),('Tuyển dụng','backend/tests/recruitment/careerPassport.test.js'),('Đối chiếu khuôn mặt','backend/src/services/faceMatchingService.js'),('Mô hình nghỉ việc','backend/src/services/attritionPredictorService.js'),('Màn hình và phân quyền','frontend/src/App.tsx'),('Cấu trúc lưu trữ','backend/src/models/')]:
 fmt(d.add_paragraph(a+' — '+b),12,A.LEFT,1.08,4,0)
h('TÀI LIỆU THAM KHẢO VÀ TRÍCH DẪN',1)
refs=['Lê Trọng Nhất. Bài giảng học phần Phân tích và Đặc tả yêu cầu phần mềm. Trường Đại học Nguyễn Trãi, 2026.',
'Quốc hội. Bộ luật Lao động số 45/2019/QH14, 2019.',
'Quốc hội. Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, 2025.',
'Chính phủ. Nghị định số 145/2020/NĐ-CP về điều kiện lao động và quan hệ lao động, 2020.',
'Ủy ban Thường vụ Quốc hội. Nghị quyết số 110/2025/UBTVQH15 về điều chỉnh mức giảm trừ gia cảnh của thuế thu nhập cá nhân, 2025.',
'Fowler, M. UML Distilled, ấn bản thứ ba. Addison-Wesley, 2003.',
'Lugaresi, C. và cộng sự. MediaPipe: A Framework for Building Perception Pipelines. arXiv:1906.08172, 2019.',
'Google. Gemini API – Function calling. https://ai.google.dev/gemini-api/docs/function-calling',
'Pedregosa, F. và cộng sự. Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research, tập 12, tr. 2825–2830, 2011.',
'IBM HR Analytics Employee Attrition & Performance. Kaggle. https://www.kaggle.com/datasets/pavansubhasht/ibm-hr-analytics-attrition-dataset',
'MongoDB. Data Modeling. https://www.mongodb.com/docs/manual/data-modeling/',
'OpenJS Foundation. Node.js Documentation. https://nodejs.org/api/',
'React. Tài liệu hướng dẫn phát triển giao diện. https://react.dev/learn',
'Nguyễn Anh Tuấn. Mã nguồn và kiểm thử PeopleInsight AI, phiên bản bc6e604. https://github.com/AnhTuan112004/DATN/tree/bc6e604',
'PeopleInsight AI. Báo cáo thực nghiệm mô hình dự báo nghỉ việc. Tệp docs/report/ml-attrition-evaluation.md tại phiên bản [14].']
for i,s in enumerate(refs,1):
 x=fmt(d.add_paragraph(f'[{i}] '+s),13,A.LEFT,1.2,5,0)
 x.paragraph_format.left_indent=Cm(.9);x.paragraph_format.first_line_indent=Cm(-.9);x.paragraph_format.keep_together=True
for i,sec in enumerate(d.sections):
 sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.left_margin=Cm(3);sec.right_margin=sec.top_margin=sec.bottom_margin=Cm(2);sec.footer_distance=sec.header_distance=Cm(1.27)
 sec.footer.is_linked_to_previous=False
 for el in list(sec.footer._element):rm(el)
 x=sec.footer.add_paragraph();fmt(x,13,A.CENTER,1,0,0)
 if i:
  field(x,'PAGE');font(x.runs[0]);sec.different_first_page_header_footer=False
  for el in sec._sectPr.xpath('./w:pgNumType'):rm(el)
  sec._sectPr.append(elem('pgNumType',fmt='lowerRoman' if i==1 else 'decimal',start=1))
for i in [207,222,242,270,276]:
 p[i].add_run(' ['+{207:'13',222:'12',242:'11',270:'8',276:'9'}[i]+']')
for i in [289,397]:p[i].add_run(' Các ký hiệu mô hình hóa tham khảo [1], [6].')
for i in [199,220,225,249,346,350,354,358,362,367,373,376,379,383,386,389]:
 if p[i]._p.xpath('.//w:drawing'):p[i].paragraph_format.keep_with_next=True
for node in list(body.xpath('.//w:highlight|.//w:commentRangeStart|.//w:commentRangeEnd|.//w:commentReference')):rm(node)
used={e.get(qn('r:embed')) for e in body.xpath('.//a:blip')}|{e.get(qn('r:id'))for e in body.xpath('.//*[@r:id]')}
for key,rel in list(d.part.rels.items()):
 if rel.reltype.endswith('/image') and key not in used:d.part.drop_rel(key)
d.core_properties.title='Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI'
d.core_properties.author='Nguyễn Anh Tuấn'
d.core_properties.subject='Đồ án tốt nghiệp đại học – K23CNT1'
d.save('tmp/NTU-draft.docx')
print('Saved',len(d.paragraphs),len(d.tables),len(d.inline_shapes))
