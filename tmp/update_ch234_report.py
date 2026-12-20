from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from lxml import etree
from copy import deepcopy
from difflib import SequenceMatcher
from docx.text.run import Run

SRC = Path(r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx')
OUT = Path('tmp/report-ch234-reviewed.docx')
MEDIA = Path('tmp/ch234_media'); MEDIA.mkdir(exist_ok=True)
FONT='C:/Windows/Fonts/arial.ttf'; BOLD='C:/Windows/Fonts/arialbd.ttf'
NAVY='#000000'; INK='#1F1F1F'; MUTED='#4A4A4A'; PURPLE='#1F4E79'; GREEN='#1F4E79'; BLUE='#1F4E79'; PALE='#F3F7FB'; LINE='#A6A6A6'; WHITE='#FFFFFF'; AMBER='#1F4E79'
def font(n,b=False): return ImageFont.truetype(BOLD if b else FONT,n)
def wrap(d,s,ft,w):
    out=[]
    for para in s.split('\n'):
        line=''
        for word in para.split():
            cand=(line+' '+word).strip()
            if d.textbbox((0,0),cand,font=ft)[2] <= w: line=cand
            else:
                if line: out.append(line)
                line=word
        if line: out.append(line)
    return out
def drawtext(d,x,y,s,size=25,color=INK,b=False,w=800,leading=1.25):
    ft=font(size,b)
    for line in wrap(d,s,ft,w): d.text((x,y),line,font=ft,fill=color); y+=int(size*leading)
    return y
def card(d,xy,title,body,edge=BLUE,fill=WHITE,fs=22):
    edge=BLUE; fill=WHITE
    x1,y1,x2,y2=xy; d.rounded_rectangle(xy,18,fill=fill,outline=edge,width=3)
    drawtext(d,x1+22,y1+14,title,23,edge,True,x2-x1-44)
    drawtext(d,x1+22,y1+48,body,min(fs,19),INK,False,x2-x1-44,1.16)
def arrow(d,a,b,c=PURPLE):
    import math
    c=BLUE
    d.line((a,b),fill=c,width=4); ang=math.atan2(b[1]-a[1],b[0]-a[0]); p=(b[0]-17*math.cos(ang-.5),b[1]-17*math.sin(ang-.5)); q=(b[0]-17*math.cos(ang+.5),b[1]-17*math.sin(ang+.5)); d.polygon((b,p,q),fill=c)
def architecture():
    im=Image.new('RGB',(1900,1160),WHITE); d=ImageDraw.Draw(im)
    drawtext(d,50,32,'KIẾN TRÚC PEOPLEINSIGHT AI — ĐỐI CHIẾU TRIỂN KHAI HIỆN TẠI',36,NAVY,True,1800)
    drawtext(d,52,86,'Sơ đồ khái quát các tầng và các giới hạn cần lưu ý; middleware, validation và tenant plugin không áp dụng đồng nhất cho mọi route/model.',22,MUTED,False,1770)
    bands=[(145,'TRÌNH DIỄN','#EEF4FF',BLUE),(340,'API & MIDDLEWARE','#EFFAF4',GREEN),(535,'NGHIỆP VỤ / DỊCH VỤ','#FFF7ED',AMBER),(730,'MODEL & DỮ LIỆU','#F6F0FF',PURPLE),(925,'HẠ TẦNG','#F3F6F9',MUTED)]
    for y,title,bg,edge in bands:
        bg='#F2F6FA'; edge=BLUE
        d.rounded_rectangle((42,y,1858,y+164),18,fill=bg,outline=edge,width=2); drawtext(d,63,y+12,title,21,edge,True,500)
    card(d,(350,190,820,290),'Frontend nội bộ','React / TypeScript · các màn hình HR, nhân viên và dashboard',BLUE)
    card(d,(870,190,1340,290),'Kiosk','face-api.js · vector 128D; UI hiện gửi direct_ và chưa chạy challenge liveness',BLUE)
    card(d,(1390,190,1810,290),'Web công khai','Careers · Newsroom · Chi tiết việc làm · Không gian ứng viên',BLUE)
    card(d,(350,385,910,485),'Express routes + middleware','JWT / Kiosk auth, RBAC, rate limit và audit được gắn theo route; public routes có luồng riêng',GREEN)
    card(d,(990,385,1810,485),'Controllers + validation','Zod .strict() chỉ ở endpoint dùng schema tương ứng; không áp dụng mặc định cho toàn bộ request',GREEN)
    card(d,(350,580,910,680),'Services nghiệp vụ','Auth, HR, attendance, leave, recruitment; service chịu trách nhiệm các kiểm tra nghiệp vụ',AMBER)
    card(d,(990,580,1810,680),'Payroll · AI · Biometric','Khóa payroll áp dụng lên tài liệu Payroll; ATS-lite đối chiếu từ khóa; attrition dùng hệ số IBM và mặc định/suy ra',AMBER)
    card(d,(350,775,910,875),'Tenant context/plugin','AsyncLocalStorage + plugin trên model/hook được cấu hình; không bao phủ mọi model/route',PURPLE)
    card(d,(990,775,1810,875),'11 Mongoose models','9 collection lõi + 2 mở rộng; Company là tenant root, PolicyChunk có lọc company ở service',PURPLE)
    card(d,(600,970,1320,1080),'MongoDB · dịch vụ ngoài','Transactions ở một số luồng như duyệt phép; cron nhắc hợp đồng và chốt ABSENT; Gemini/SMTP/Socket tùy luồng',MUTED)
    for x in [585,1105,1600]: arrow(d,(x,290),(x if x!=1600 else 1400,375),BLUE)
    arrow(d,(650,485),(650,570),GREEN); arrow(d,(1400,485),(1400,570),GREEN)
    arrow(d,(650,680),(650,765),AMBER); arrow(d,(1400,680),(1400,765),AMBER)
    arrow(d,(650,875),(850,960),PURPLE); arrow(d,(1400,875),(1100,960),PURPLE)
    im.save(MEDIA/'29.png',optimize=True)
def packages():
    im=Image.new('RGB',(1900,1160),WHITE); d=ImageDraw.Draw(im)
    drawtext(d,50,32,'CẤU TRÚC GÓI FRONTEND VÀ BACKEND — THEO THƯ MỤC ĐANG CÓ',36,NAVY,True,1800)
    drawtext(d,52,86,'Sơ đồ nhóm chức năng tiêu biểu; không gán số lượng màn hình/module cố định vì cấu trúc thay đổi theo phiên bản.',22,MUTED,False,1770)
    d.rounded_rectangle((45,145,925,1100),24,fill='#F7F9FD',outline=BLUE,width=3); drawtext(d,75,165,'CLIENT · frontend/src',28,BLUE,True,800)
    d.rounded_rectangle((975,145,1855,1100),24,fill='#F6FCFA',outline=GREEN,width=3); drawtext(d,1005,165,'SERVER · backend/src',28,GREEN,True,800)
    ys=[235,410,585,760,935]
    for y,t,b in zip(ys,['pages / features','components','context / hooks','api / utils','theme / types'],['Trang nội bộ, Careers, Candidate Portal, Login, Kiosk','AppLayout, ChatWidget, thông báo, form và hộp thoại','AuthContext, SocketContext, ThemeContext','apiClient, endpoint clients, tiện ích và làm sạch nội dung','tokens.css, index.css và kiểu dữ liệu TypeScript']): card(d,(90,y,880,y+135),t,b,BLUE,'#FFFFFF',20)
    for y,t,b in zip(ys,['routes / middleware','controllers / validations','services / ai','models / plugins','jobs / socket / config'],['Các route API; middleware được gắn theo từng luồng','Điều phối request; Zod dùng tại schema đã khai báo','Nghiệp vụ HR, payroll, recruitment, AI và sinh trắc học','Mongoose models; tenant plugin chỉ trên các hook được gắn','Cron hợp đồng/ABSENT, Socket.IO và cấu hình tích hợp']): card(d,(1020,y,1810,y+135),t,b,GREEN,'#FFFFFF',20)
    im.save(MEDIA/'30.png',optimize=True)
def classmap():
    im=Image.new('RGB',(1900,1160),WHITE); d=ImageDraw.Draw(im)
    drawtext(d,50,32,'MODEL VÀ SERVICE TIÊU BIỂU — SƠ ĐỒ KHÁI QUÁT THEO MÃ NGUỒN',36,NAVY,True,1800)
    drawtext(d,52,86,'Các thao tác nghiệp vụ thuộc service, không phải phương thức của mọi Mongoose model; sơ đồ không liệt kê đầy đủ mọi thuộc tính.',22,MUTED,False,1770)
    card(d,(55,180,900,515),'Mongoose models','Company · User · Department\nAttendanceLog · LeaveRequest · Payroll\nFaceTemplate · Notification · AuditLog\nPolicyChunk · JobPosting\n\nFaceTemplate: descriptors và encryptedPayload cùng tồn tại trong schema.',BLUE,'#F8FAFF',24)
    card(d,(1000,180,1845,515),'Services nghiệp vụ','AuthService · Attendance/Kiosk services\nLeaveRequestService · PayrollService / calc\nRecruitmentService · AttritionPredictorService\nFaceMatchingService · AI chat service\n\nChallenge service tồn tại riêng; giao diện Kiosk hiện chưa gọi challenge liveness.',GREEN,'#F7FCFA',24)
    arrow(d,(900,345),(990,345),PURPLE)
    card(d,(55,610,900,1035),'Quan hệ dữ liệu chính','Company 1—N Department / User\nUser 1—N AttendanceLog / LeaveRequest / Payroll\nUser 1—N FaceTemplate (theo nghiệp vụ đăng ký)\nJobPosting chứa danh sách hồ sơ ứng viên\nNotification và AuditLog gắn công ty/người dùng theo trường dữ liệu.',PURPLE,'#FBF9FF',23)
    card(d,(1000,610,1845,1035),'Hành vi được thực thi ở service / middleware','Tenant scope: plugin trên model/hooks đã gắn và bộ lọc ở một số service.\nDuyệt phép: transaction ở bước HR và khi hủy đơn đã duyệt.\nPayroll lock: hook chặn cập nhật tài liệu Payroll đã khóa; không khóa tự động AttendanceLog/LeaveRequest.\nATS-lite: đối chiếu từ khóa; attrition: điểm tham khảo, chưa hiệu chuẩn dữ liệu công ty.',AMBER,'#FFFBF5',22)
    im.save(MEDIA/'33.png',optimize=True)
architecture(); packages(); classmap()

doc=Document(SRC)
def rewrite_paragraph(p,new_text):
    old_runs=list(p.runs); old_text=''.join(r.text for r in old_runs)
    if not old_runs:
        p.add_run(new_text); return
    spans=[]; pos=0
    for r in old_runs:
        txt=r.text; spans.append((pos,pos+len(txt),deepcopy(r._r.rPr) if r._r.rPr is not None else None)); pos+=len(txt)
    pieces=[]
    def append_old_slice(a,b):
        for r,(lo,hi,rpr) in zip(old_runs,spans):
            x=max(a,lo); y=min(b,hi)
            if x<y: pieces.append((old_text[x:y],rpr))
    matcher=SequenceMatcher(a=old_text,b=new_text,autojunk=False)
    for tag,a1,a2,b1,b2 in matcher.get_opcodes():
        if tag=='equal': append_old_slice(a1,a2)
        elif tag in ('insert','replace') and b1<b2:
            nearest=max(0,min(len(spans)-1,next((i for i,(lo,hi,_) in enumerate(spans) if hi>=a1),len(spans)-1)))
            pieces.append((new_text[b1:b2],spans[nearest][2]))
    compact=[]
    for txt,rpr in pieces:
        key=rpr.xml if rpr is not None else None
        if compact and compact[-1][2]==key: compact[-1]=(compact[-1][0]+txt,compact[-1][1],key)
        else: compact.append((txt,rpr,key))
    for r in old_runs: p._p.remove(r._r)
    for txt,rpr,_ in compact:
        if not txt: continue
        r=p.add_run()
        r.text=txt
        if rpr is not None: r._r.insert(0,deepcopy(rpr))
def setp(i,s):
    rewrite_paragraph(doc.paragraphs[i],s)
def setcell(cell,s):
    rewrite_paragraph(cell.paragraphs[0],s)

paragraphs={
199:'Chương 2 phân tích yêu cầu chức năng, yêu cầu phi chức năng, xác định 6 nhóm người dùng và mô hình hóa 6 quy trình nghiệp vụ chính. Các tham chiếu pháp luật trong báo cáo được xem là căn cứ/giả định thiết kế tại thời điểm xây dựng; việc phần mềm có tham số chính sách không đồng nghĩa đã được xác nhận tuân thủ pháp luật.',
203:'Hệ thống hỗ trợ ghi nhận công, tính lương và quản lý nhân sự. Một số luồng AI gọi dịch vụ bên ngoài; riêng truy vấn số liệu nghiệp vụ theo Phương án A được máy chủ tra cứu và dựng câu trả lời, trong khi nội dung tệp người dùng tải lên có thể được gửi đến Gemini để phân tích.',
238:'• Mục đích: Cung cấp chỉ báo tham khảo để HR xem xét và trao đổi hỗ trợ phù hợp; điểm số không xác nhận ý định nghỉ việc của nhân viên.',
239:'• Các bước thực hiện: Mô hình dùng sáu đặc trưng; một số trường được suy ra hoặc gán mặc định khi thiếu và một số mã nhân viên demo có dữ liệu ghi đè xác định. Hệ số logistic được huấn luyện trên dữ liệu IBM, chưa hiệu chuẩn theo doanh nghiệp; kết quả là điểm/mức rủi ro tham khảo, không phải nguyên nhân nhân quả.',
240:'6. Quy trình tuyển dụng, đối chiếu từ khóa kỹ năng ATS-lite và gửi thư mời phỏng vấn:',
241:'• Đối tượng tham gia: Ứng viên (CANDIDATE), Trưởng phòng Nhân sự (HR_MANAGER), Ban Giám đốc (CEO), dịch vụ ATS-lite đối chiếu từ khóa và dịch vụ Email SMTP.',
314:'3. Động cơ calc.js áp dụng bộ tham số được cấu hình theo mốc ngày hiệu lực trong mã (trước/sau 01/07/2026) để tính Gross, các khoản miễn thuế được cấu hình, bảo hiểm và thuế TNCN. Các giá trị là logic phần mềm; báo cáo chưa xác nhận tính hợp pháp của chính sách.',
316:'5. Khi HR chốt kỳ, máy chủ lưu policySnapshot và periodLockedAt trên các tài liệu Payroll rồi gửi thông báo phiếu lương. Hook bảo vệ tài liệu Payroll đã khóa; bản ghi AttendanceLog và LeaveRequest không tự động bị khóa theo kỳ lương.',
340:'1. Khởi chạy khi HR/CEO mở trang phân tích rủi ro; mã hiện không khai báo cron định kỳ để chạy dự báo thôi việc.',
353:'Chương 2 trình bày yêu cầu, 6 tác nhân và 6 quy trình nghiệp vụ bằng use case, tuần tự và hoạt động. Các mô hình mô tả luồng theo triển khai hiện tại; những phần phụ thuộc cấu hình hoặc còn giới hạn được ghi chú trong từng mục. Đây là cơ sở tham khảo cho thiết kế kiến trúc và 11 collection ở Chương 3.',
357:'Hệ thống tổ chức theo mô hình Client–Server với frontend React/TypeScript và backend Node.js/Express, giao tiếp qua REST và Socket.IO. Các route được gắn middleware xác thực, phân quyền, kiểm tra dữ liệu và audit theo cấu hình từng luồng; route công khai và một số luồng thiết bị có xử lý riêng. Không phải mọi request đều đi qua cùng một chuỗi middleware.',
363:'3. Các route bảo vệ cần áp dụng middleware xác thực/phân quyền và service cần lọc dữ liệu theo công ty phù hợp. Route công khai, route thiết bị và model chưa gắn tenant plugin có phạm vi xử lý riêng; không khẳng định mọi truy vấn tự động được lọc tenant.',
372:'• backend.routes_middleware: Express tiếp nhận các nhóm route API. Tùy route, mã nguồn gắn rate limit, JWT hoặc kiosk auth, RBAC và audit; không phải mọi middleware đều chạy trên tất cả endpoint.',
373:'• backend.controllers_validations: Các endpoint có khai báo schema Zod dùng schema đó để kiểm tra dữ liệu; chế độ .strict() chỉ có hiệu lực tại schema được cấu hình, không phải mặc định toàn hệ thống.',
377:'• backend.ai_biometric_ml: FaceMatchingService có thể giải mã encryptedPayload trong bộ nhớ để so khớp; schema FaceTemplate đồng thời còn trường descriptors bản rõ. HR AI có nhánh truy vấn nghiệp vụ không gửi kết quả truy vấn lại Gemini, nhưng văn bản trích xuất từ tệp tải lên có thể được gửi đến dịch vụ này. Attrition dùng hệ số logistic đã lưu.',
379:'• backend.tenant_isolation: AsyncLocalStorage và tenantPlugin cung cấp tenant context cho các model/hook đã gắn plugin. Một số service tự lọc companyId; Company là tenant root, PolicyChunk được lọc tại service. Không phải mọi model và mọi truy vấn đều tự động được plugin bao phủ.',
382:'• infra.mongodb_atlas: MongoDB lưu dữ liệu; transaction được dùng ở một số nghiệp vụ như duyệt phép. Chốt Payroll dùng cập nhật có điều kiện/hook bảo vệ bản ghi Payroll, không đóng băng tự động nguồn AttendanceLog hoặc LeaveRequest.',
383:'• infra.external_realtime: Socket.IO phát thông báo, node-cron nhắc hợp đồng và chốt trạng thái ABSENT theo lịch; SMTP gửi OTP/thư tuyển dụng theo cấu hình; Gemini được gọi ở các luồng AI tương ứng.',
389:'1. pages/ & features/: Chứa các trang nội bộ và công khai như Dashboard, Users, Attendance, Leave Requests, Payroll, Attrition, Recruitment/CMS, Careers, Newsroom, Candidate Portal, Login và Kiosk. React.lazy được dùng cho một số màn hình; danh sách route có thể thay đổi theo phiên bản.',
397:'3. services/, services/payroll/ và ai/: Chứa nghiệp vụ HR, tuyển dụng, payroll và AI. Service dùng model và bộ lọc tenant theo từng luồng; tenantPlugin chỉ áp dụng cho model/hook được cấu hình.',
400:'Giao diện sử dụng bố cục responsive với các kích thước dưới đây làm mốc thiết kế. Mức độ hỗ trợ thực tế cần được đánh giá theo thiết bị và lần kiểm thử cụ thể:',
409:'• Sáu theme được khai báo trong tokens.css. Mức tương phản WCAG AA chưa được kiểm định đầy đủ cho mọi tổ hợp màu và trạng thái.',
433:'Luồng trao đổi thông điệp — Tính lương và chốt kỳ: PayrollService.runCompanyPayroll() lấy tham số qua policyResolver, gom dữ liệu công/OT và gọi calc.calculatePayroll(); kết quả lưu vào Payroll cùng policySnapshot. Khi chốt, lockCompanyPayroll cập nhật periodLockedAt trên các tài liệu Payroll. Guard bảo vệ bản ghi Payroll đã khóa; AttendanceLog và LeaveRequest không bị khóa tự động bởi cờ này.',
440:'Hình 3.5 minh họa một số model và service tiêu biểu theo mã nguồn, nhằm phân biệt nơi lưu dữ liệu với nơi thực thi nghiệp vụ. Sơ đồ không phải danh mục đầy đủ mọi thuộc tính/phương thức UML; các quan hệ thể hiện ở mức khái quát.',
437:'Bảng 3.4. Thuộc tính FaceTemplate và các thao tác FaceMatchingService tiêu biểu',
442:'Hình 3.5. Sơ đồ khái quát model, service và quan hệ nghiệp vụ PeopleInsight AI',
478:'PeopleInsight AI được tổ chức trong một kho mã gồm frontend và backend; phần mềm sử dụng các công nghệ và thư viện được liệt kê dưới đây. Cấu trúc, số lượng collection và cơ chế bảo vệ được mô tả theo mã nguồn hiện tại, không khẳng định tuân thủ tuyệt đối một bản thiết kế đóng băng.',
521:'• Về kiến trúc và dữ liệu: Mã nguồn khai báo 11 collections (9 lõi và 2 mở rộng); RBAC và tenant filtering được triển khai trên các luồng tương ứng, không phải mọi truy vấn đều do tenant plugin tự bảo vệ. Bộ kiểm thử được lưu ghi nhận 27/27 suite và 273/273 test đạt trong lần chạy đó.',
}
for i,s in paragraphs.items(): setp(i,s)

# Tables are checked against the current schemas and service code.
setcell(doc.tables[6].cell(1,1),'- Các số liệu hiệu năng là mục tiêu/điểm tham chiếu; kết quả đo tải được báo riêng theo kịch bản, còn xử lý camera phụ thuộc thiết bị. Không xem các ngưỡng này là cam kết SLA nếu chưa đo trên môi trường triển khai. / - Payroll cần được benchmark bằng dữ liệu và cấu hình cụ thể trước khi kết luận thời gian xử lý.')
setcell(doc.tables[6].cell(2,1),'- Mật khẩu được băm; refresh token có trạng thái và được xoay vòng. / - Tenant filtering được áp dụng theo middleware/service/plugin trên các luồng đã cấu hình; chưa khẳng định bao phủ mọi model/query. / - FaceTemplate có encryptedPayload nhưng schema vẫn lưu descriptors; không thể mô tả toàn bộ vector chỉ được mã hóa. / - Không đưa ra kết luận tuân thủ pháp luật chỉ từ cấu hình phần mềm.')
setcell(doc.tables[6].cell(3,1),'- Chrome responsive đã được ghi nhận trong lần smoke test ở Chương 4; chưa có bằng chứng kiểm thử đầy đủ cả Chrome, Edge, Safari và Firefox. / - Breakpoint desktop, tablet, mobile và Kiosk là mục tiêu thiết kế; mức tương thích webcam tùy trình duyệt và thiết bị.')
setcell(doc.tables[6].cell(4,1),'- Báo cáo ghi nhận SUS 82,50/100 trên mẫu khảo sát 12 người; đây là kết quả mẫu, không phải yêu cầu đảm bảo cho mọi người dùng. / - Giao diện có gợi ý câu hỏi nhanh ở các luồng được cấu hình.')
setcell(doc.tables[6].cell(5,1),'- API dùng access token và refresh-token state lưu trong cơ sở dữ liệu; không mô tả máy chủ là hoàn toàn stateless. / - Mã nguồn khai báo 11 collections (9 lõi, 2 mở rộng); khả năng mở rộng phụ thuộc cấu hình và tải triển khai.')

setcell(doc.tables[7].cell(2,2),'- Quản lý hồ sơ, hợp đồng và đăng ký FaceTemplate; duyệt bước 2 theo luồng đơn. / - Tính/chốt Payroll và xem phân tích thôi việc tham khảo. / - Quản lý tin tuyển dụng, rà ATS-lite theo từ khóa, đặt lịch phỏng vấn và gửi email theo cấu hình SMTP. / - Đổi/khôi phục mật khẩu qua OTP email.')
setcell(doc.tables[7].cell(4,2),'- Chấm công Kiosk hoặc GPS trên mobile (API QR chưa được nối thành lựa chọn trên giao diện). / - Xem/cập nhật hồ sơ cá nhân, hợp đồng, số dư phép; gửi đơn và xem phiếu lương của mình. / - Hỏi HR AI; văn bản trích xuất từ tệp tải lên có thể được gửi đến Gemini. / - Đổi/khôi phục mật khẩu qua OTP email.')
setcell(doc.tables[8].cell(17,1),'4.1 Hiện thông báo không tìm thấy mẫu và gợi ý dùng chấm công GPS trên điện thoại hoặc liên hệ HR để được hỗ trợ; giao diện không có nhập mã nhân viên xác minh 1:1.')
setcell(doc.tables[10].cell(6,1),'Tạo/cập nhật bảng lương và đánh dấu periodLockedAt trên tài liệu Payroll để chặn cập nhật tài liệu Payroll theo guard hiện có; không tự khóa bản ghi chấm công hoặc đơn từ nguồn.')
setcell(doc.tables[11].cell(6,1),'Hiển thị câu trả lời sau xử lý DOMPurify. Ở nhánh tra cứu dữ liệu nghiệp vụ, máy chủ tự truy vấn và dựng kết quả thay vì gửi dữ liệu truy vấn cho Gemini; văn bản trích xuất từ tệp tải lên có thể được gửi tới Gemini để phân tích.')
setcell(doc.tables[12].cell(2,1),'Tính điểm tham khảo từ 6 đặc trưng, phân loại theo ngưỡng cấu hình và hiển thị các yếu tố đóng góp; đây không phải nguyên nhân nghỉ việc hoặc xác suất đã hiệu chuẩn.')
setcell(doc.tables[12].cell(6,1),'Hiển thị điểm/mức rủi ro tham khảo và các yếu tố đóng góp. Dữ liệu thiếu có thể được suy ra/mặc định; một số hồ sơ demo bị ghi đè theo mã nhân viên. Mô hình chưa hiệu chuẩn trên dữ liệu công ty.')
setcell(doc.tables[12].cell(10,1),'Dùng sáu đặc trưng của mô hình; trường thiếu có thể được suy ra hoặc gán mặc định và một số mã demo có giá trị ghi đè xác định.')
setcell(doc.tables[12].cell(11,1),'Chạy hồi quy logistic để tạo điểm/ước lượng rủi ro theo hệ số đã lưu; chưa hiệu chuẩn thành xác suất nghỉ việc của doanh nghiệp.')
setcell(doc.tables[12].cell(12,1),'Phân loại theo ngưỡng cấu hình và xếp hạng các yếu tố đóng góp mạnh; không gọi các yếu tố này là nguyên nhân nhân quả.')
setcell(doc.tables[12].cell(17,1),'2.2 Dùng dữ liệu hiện có; trường OT thiếu có thể được gán mặc định, nhưng một số hồ sơ demo được mã nguồn ghi đè dữ liệu. Kết quả cần được xem là tham khảo.')
setcell(doc.tables[13].cell(1,1),'Quản lý tuyển dụng, ATS-lite đối chiếu từ khóa kỹ năng và gửi thư mời phỏng vấn')
setcell(doc.tables[17].cell(1,0),'+ decryptDescriptors(encryptedPayload): Number[][] / + getDecryptedDescriptors(): Number[][] / + calculateEuclideanDistance(v1, v2): Number / + calculateCosineDistance(v1, v2): Number / + matchFace1ToN(queryVector, faceTemplates): MatchDecision / + verifyLivenessContinuity(vStart, vEnd): ContinuityResult (backend; Kiosk UI chưa gọi challenge)')
setcell(doc.tables[17].cell(1,1),'+ _id, companyId, userId: ObjectId / - descriptors: Number[][] (128D, schema còn trường này) / + encryptedPayload: String / + modelName, modelVersion: String / + vectorDimension: Number / + hasConsent: Boolean / + consentTimestamp, registeredAt: Date / + enrolledBy: ObjectId')
setcell(doc.tables[24].cell(3,2),'Thời điểm chốt Payroll và người chốt; guard từ chối một số cập nhật lên tài liệu Payroll đã khóa. Không tự khóa AttendanceLog/LeaveRequest.')
setcell(doc.tables[24].cell(7,2),'Các khoản miễn thuế và thu nhập chịu thuế theo logic/cấu hình trong ứng dụng; chưa phải xác nhận pháp lý.')
setcell(doc.tables[26].cell(5,2),'Thông tin chi tiết bổ sung và thời gian. details là Mixed; schema không tự bảo đảm đã loại bỏ mật khẩu/vector, nên nội dung ghi log cần được lọc ở nơi tạo log.')
setcell(doc.tables[29].rows[1].cells[2],'REST API, RBAC và xác thực JWT/HttpOnly cookie. Zod .strict() chỉ áp dụng ở endpoint có schema tương ứng; tenant filtering tùy middleware/service/plugin được cấu hình.')
setcell(doc.tables[29].rows[4].cells[2],'Chat/tool Gemini theo từng luồng; ATS tuyển dụng hiện đối chiếu từ khóa kỹ năng, không phải xếp hạng semantic bằng Gemini. Attrition dùng hệ số logistic đã lưu, có trường suy ra/mặc định và chưa hiệu chuẩn doanh nghiệp.')
setcell(doc.tables[30].rows[4].cells[3],'Đạt trong bộ prompt/kịch bản được ghi nhận')
setcell(doc.tables[30].rows[6].cells[2],'Build và smoke test đạt theo hồ sơ chạy đã ghi; 22 route được mở trong lần đó. Không dùng kết quả này để khẳng định không có file thừa hoặc mọi tiêu chí đã đạt.')
setcell(doc.tables[30].rows[6].cells[3],'Đạt trong phạm vi lần chạy ghi nhận')

# Correct stale ATS headings and payroll/attrition prose wherever it appears in chapters.
for pi,p in enumerate(doc.paragraphs):
    old=p.text
    new=old.replace('sàng lọc hồ sơ AI ATS','đối chiếu từ khóa hồ sơ ATS-lite').replace('sàng lọc CV bằng AI','đối chiếu từ khóa CV bằng ATS-lite')
    if new!=old:
        setp(pi,new)
for t in doc.tables:
    for row in t.rows:
        for c in row.cells:
            old=c.text
            new=old.replace('sàng lọc hồ sơ AI ATS','đối chiếu từ khóa hồ sơ ATS-lite').replace('sàng lọc hồ sơ ứng viên AI ATS','đối chiếu từ khóa hồ sơ ứng viên ATS-lite')
            if new!=old: setcell(c,new)

doc.save(OUT)
# Replace Ch.3 figures 3.1, 3.2 and 3.5 with diagrams that distinguish actual layers/models/services.
ns={'a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
with ZipFile(OUT) as zin:
    root=etree.fromstring(zin.read('word/document.xml')); relroot=etree.fromstring(zin.read('word/_rels/document.xml.rels'))
    rels={e.get('Id'):e.get('Target') for e in relroot}; blips=root.xpath('.//a:blip',namespaces=ns); repl={}
    for idx in [29,30,33]:
        target=rels[blips[idx-1].get('{%s}embed'%ns['r'])]
        name='word/'+target.replace('../','') if not target.startswith('media/') else 'word/'+target
        repl[name]=(MEDIA/f'{idx}.png').read_bytes()
    with ZipFile(OUT.with_suffix('.tmp.docx'),'w',ZIP_DEFLATED) as zout:
        for info in zin.infolist(): zout.writestr(info,repl.get(info.filename,zin.read(info.filename)))
OUT.with_suffix('.tmp.docx').replace(OUT)
print(f'Saved {OUT}; paragraphs={len(doc.paragraphs)}, tables={len(doc.tables)}, images={len(doc.inline_shapes)}')
