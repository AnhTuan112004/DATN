from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from lxml import etree
from docx import Document
import io

FONT = 'C:/Windows/Fonts/arial.ttf'
BOLD = 'C:/Windows/Fonts/arialbd.ttf'
NAVY='#11142A'; INK='#17233E'; MUTED='#52627A'; PURPLE='#635BFF'; GREEN='#0BAA78'; BLUE='#3A69C7'; PALE='#F4F7FC'; LINE='#CBD5E1'; WHITE='#FFFFFF'; AMBER='#8A4510'
OUT=Path('tmp/fixed_media'); OUT.mkdir(exist_ok=True)

def f(size,bold=False): return ImageFont.truetype(BOLD if bold else FONT,size)
def wrap(draw,text,font,maxw):
    lines=[]
    for para in text.split('\n'):
        words=para.split(); line=''
        for word in words:
            candidate=(line+' '+word).strip()
            if draw.textbbox((0,0),candidate,font=font)[2] <= maxw: line=candidate
            else:
                if line: lines.append(line)
                line=word
        lines.append(line)
    return lines
def text(draw,xy,value,size=25,color=INK,bold=False,maxw=None,leading=1.24):
    ft=f(size,bold); x,y=xy
    for line in (wrap(draw,value,ft,maxw) if maxw else value.split('\n')):
        draw.text((x,y),line,font=ft,fill=color); y+=int(size*leading)
    return y
def box(draw,coords,fill=WHITE,outline=LINE,r=18,w=3): draw.rounded_rectangle(coords,radius=r,fill=fill,outline=outline,width=w)
def arrow(draw,a,b,color=PURPLE,w=4):
    import math
    draw.line((a,b),fill=color,width=w); ang=math.atan2(b[1]-a[1],b[0]-a[0]); n=18
    p=(b[0]-n*math.cos(ang-.48),b[1]-n*math.sin(ang-.48)); q=(b[0]-n*math.cos(ang+.48),b[1]-n*math.sin(ang+.48)); draw.polygon((b,p,q),fill=color)
def header(im,title,subtitle):
    d=ImageDraw.Draw(im); text(d,(48,30),title,38,NAVY,True,im.width-96); text(d,(50,82),subtitle,22,MUTED,False,im.width-100)

def kiosk_usecase():
    im=Image.new('RGB',(1700,998),WHITE); d=ImageDraw.Draw(im)
    header(im,'HÌNH 2.2. USE CASE KIOSK FACE ID — LUỒNG ĐANG TRIỂN KHAI','Nhận diện một khuôn mặt, chờ ổn định, gửi một vector 128 chiều để đối chiếu và ghi công.')
    box(d,(70,165,1630,900),'#FAFBFF',BLUE,24,4); text(d,(110,185),'PHẠM VI: KIOSK CHẤM CÔNG',24,BLUE,True)
    text(d,(115,475),'NHÂN VIÊN',25,INK,True); text(d,(1435,475),'DỊCH VỤ API',25,INK,True)
    items=[('Mở camera và phát hiện một khuôn mặt',280),('Chờ khuôn mặt ổn định khoảng 6 khung hình',395),('Trích xuất vector 128D bằng face-api.js',510),('Gửi nonce direct_ và vStart = vEnd',625),('Đối chiếu mẫu có đồng ý và ghi nhận chấm công',740)]
    for i,(label,y) in enumerate(items):
        box(d,(400,y,1300,y+82),'#FFFFFF' if i%2==0 else '#EEF5FF',BLUE,16,3); text(d,(425,y+25),label,25,INK,True,850)
    arrow(d,(260,465),(390,320),GREEN); arrow(d,(1310,780),(1410,465),PURPLE)
    box(d,(95,835,1605,880),'#FFF5E8','#D69E2E',12,2); text(d,(115,845),'Lưu ý: giao diện Kiosk hiện chưa thực hiện thử thách liveness; kiểm tra continuity chỉ chạy khi hai vector khác nhau.',19,AMBER,True,1470)
    return im

def ats_usecase():
    im=Image.new('RGB',(1700,998),WHITE); d=ImageDraw.Draw(im)
    header(im,'HÌNH 2.7. USE CASE TUYỂN DỤNG VÀ ATS-LITE ĐỐI CHIẾU TỪ KHÓA','Điểm số phản ánh cụm kỹ năng tìm thấy trong hồ sơ; không phải đánh giá năng lực bằng AI.')
    box(d,(70,165,1630,900),'#FAFBFF',BLUE,24,4); text(d,(110,185),'PHẠM VI: QUẢN LÝ HỒ SƠ ỨNG TUYỂN',24,BLUE,True)
    text(d,(105,420),'ỨNG VIÊN',25,INK,True); text(d,(105,455),'Nộp CV',21,MUTED); text(d,(1390,420),'HR / CEO',25,INK,True); text(d,(1390,455),'Rà soát',21,MUTED)
    items=[('Nhận CV và thông tin ứng tuyển',280),('Đối chiếu cụm kỹ năng với yêu cầu vị trí',405),('Lưu kỹ năng khớp / còn thiếu và điểm so khớp',530),('HR xem xét hồ sơ và quyết định trạng thái',655)]
    for i,(label,y) in enumerate(items):
        box(d,(400,y,1300,y+88),'#FFFFFF' if i%2==0 else '#EFF8F5',GREEN if i in (1,2) else BLUE,16,3); text(d,(425,y+27),label,24,INK,True,850)
    arrow(d,(255,430),(390,320),GREEN); arrow(d,(1310,695),(1380,455),PURPLE)
    box(d,(95,785,1605,850),'#FFF5E8','#D69E2E',12,2); text(d,(115,801),'Không phân tích ngữ nghĩa hoặc xác nhận năng lực; ngưỡng điểm chỉ hỗ trợ phân luồng ban đầu.',20,AMBER,True,1460)
    return im

def kiosk_sequence():
    im=Image.new('RGB',(1535,1000),WHITE); d=ImageDraw.Draw(im)
    header(im,'HÌNH 2.8. BIỂU ĐỒ TUẦN TỰ KIOSK FACE ID HIỆN TẠI','Luồng direct check-in trên giao diện; API challenge hiện chưa được gọi từ KioskPage.')
    xs=[145,455,795,1160]; names=['Nhân viên','KioskPage','API Kiosk','CSDL / FaceTemplate']
    for x,n in zip(xs,names): box(d,(x-112,145,x+112,207),'#EAF0FF',BLUE,12,2); text(d,(x-88,164),n,20,INK,True,180)
    for x in xs: d.line((x,207,x,835),fill='#AAB7CB',width=3)
    def msg(y,i,j,label,c=PURPLE):
        arrow(d,(xs[i],y),(xs[j],y),c,4); text(d,(min(xs[i],xs[j])+12,y-34),label,17,INK,True,abs(xs[j]-xs[i])-24)
    msg(270,0,1,'Đứng trước camera',GREEN)
    msg(340,1,2,'Phát hiện một mặt, ổn định khoảng 6 frame')
    msg(410,1,2,'Lấy vector 128D; gửi direct_, vStart = vEnd')
    msg(480,2,3,'Xác thực thiết bị; bỏ qua nonce direct_')
    msg(550,2,3,'Tìm mẫu có hasConsent = true')
    msg(620,3,2,'Trả mẫu ứng viên')
    # Matching runs in the service after templates are loaded; it is not a DB operation.
    d.line((795,675,850,675),fill=GREEN,width=4); d.line((850,675,850,710),fill=GREEN,width=4); arrow(d,(850,710),(795,710),GREEN,4)
    text(d,(804,638),'So khớp 1:N trong service',16,INK,True,165)
    msg(750,2,3,'Ghi AttendanceLog')
    msg(800,3,2,'Xác nhận lưu')
    msg(835,2,1,'Trả kết quả',GREEN)
    box(d,(65,865,1470,945),'#FFF5E8','#D69E2E',12,2); text(d,(90,884),'Không có bước yêu cầu chớp mắt/quay đầu trong luồng giao diện này; continuity chỉ chạy khi vStart và vEnd khác nhau.',19,AMBER,True,1370)
    return im

def ats_activity():
    im=Image.new('RGB',(1520,1000),WHITE); d=ImageDraw.Draw(im)
    header(im,'HÌNH 2.13. BIỂU ĐỒ HOẠT ĐỘNG ATS-LITE','Đếm kỹ năng khớp, tính điểm theo tỷ lệ và lưu kết quả để HR xem xét.')
    d.ellipse((735,145,785,195),fill=NAVY); arrow(d,(760,195),(760,220),BLUE)
    def b(y,label,fill='#EFF4FF',edge=BLUE,h=65):
        box(d,(300,y,1220,y+h),fill,edge,15,3); text(d,(328,y+18),label,23,INK,True,850)
    b(220,'Ứng viên nộp hồ sơ / CV')
    arrow(d,(760,285),(760,310),BLUE); b(310,'Kiểm tra dữ liệu; trích xuất văn bản CV nếu có')
    arrow(d,(760,375),(760,400),BLUE); b(400,'Đối chiếu từ khóa với kỹ năng yêu cầu của vị trí')
    arrow(d,(760,465),(760,490),BLUE)
    d.polygon(((760,490),(960,550),(760,610),(560,550)),fill='#FFF5D8',outline='#D69E2E'); text(d,(630,531),'Đã cấu hình kỹ năng?',21,INK,True,260)
    arrow(d,(560,550),(450,550),AMBER); text(d,(475,520),'Không',18,AMBER,True)
    box(d,(75,610,510,690),'#F5F6F8',LINE,15,2); text(d,(100,629),'Không tính điểm; HR xem xét thủ công',19,INK,True,385)
    arrow(d,(960,550),(1080,550),GREEN); text(d,(1000,520),'Có',18,GREEN,True)
    box(d,(1080,610,1460,735),'#EAF8F2',GREEN,15,2); text(d,(1105,628),'Tính tỷ lệ từ khóa; lưu kỹ năng khớp/còn thiếu và ngưỡng cấu hình',19,INK,True,330)
    arrow(d,(1270,735),(1270,775),PURPLE)
    box(d,(300,775,1220,845),'#EEF2FF',PURPLE,15,2); text(d,(328,795),'Cập nhật kết quả ATS-lite; HR xem xét và có thể đổi trạng thái',22,INK,True,850)
    box(d,(90,875,1430,940),'#FFF5E8','#D69E2E',12,2); text(d,(115,891),'Tự động phân luồng theo ngưỡng nhưng không thay thế đánh giá chuyên môn của nhà tuyển dụng.',19,AMBER,True,1290)
    return im

def mobile_kiosk_wireframe():
    im=Image.new('RGB',(2540,1000),WHITE); d=ImageDraw.Draw(im)
    header(im,'HÌNH 3.4. BỐ CỤC MOBILE VÀ KIOSK THEO CHỨC NĂNG HIỆN CÓ','Minh họa responsive theo triển khai hiện tại; không mô tả QR hoặc liveness như tính năng đã tích hợp.')
    box(d,(55,165,1115,925),'#F8FAFD',LINE,22,3); text(d,(90,190),'A. MOBILE — CHẤM CÔNG GPS',26,BLUE,True)
    box(d,(285,265,890,875),WHITE,BLUE,30,4); box(d,(350,295,825,355),'#EFF2FF',LINE,12,2); text(d,(385,312),'PeopleInsight · Chấm công',20,INK,True)
    box(d,(335,390,840,555),WHITE,LINE,18,2); text(d,(365,412),'Vị trí hiện tại',20,MUTED,True); text(d,(365,455),'GPS / Geofencing',28,INK,True); box(d,(365,500,810,540),PURPLE,PURPLE,16,2); text(d,(465,509),'Xác nhận chấm công',19,WHITE,True)
    box(d,(335,580,840,695),'#F6F8FC',LINE,16,2); text(d,(365,603),'Nhật ký ca làm việc',21,INK,True); text(d,(365,646),'Lịch sử / trạng thái hôm nay',18,MUTED)
    box(d,(335,715,840,815),'#F6F8FC',LINE,16,2); text(d,(365,745),'Đơn từ  ·  Số dư phép',19,INK,True)
    box(d,(1160,165,2480,925),NAVY,'#303A5D',22,3); text(d,(1200,190),'B. KIOSK — FACE-API, ĐỐI CHIẾU TRỰC TIẾP',26,'#C8C5FF',True)
    box(d,(1200,270,1825,815),'#202844','#59658A',16,2); text(d,(1240,298),'Camera',22,WHITE,True); box(d,(1250,345,1775,665),'#0B1020','#4A577D',14,2); text(d,(1405,485),'Khung hình camera',23,'#B8C3DD',True); text(d,(1265,705),'Một khuôn mặt · ổn định khoảng 6 frame',18,'#D8DDF0',False,540)
    box(d,(1865,270,2440,815),'#202844','#59658A',16,2); text(d,(1905,298),'Kết quả nhận diện',22,WHITE,True); text(d,(1905,360),'Vector 128 chiều',21,'#D8DDF0'); text(d,(1905,410),'Đối chiếu mẫu đã đồng ý',20,'#D8DDF0',500); text(d,(1905,460),'Vào ca / Tan ca',20,'#D8DDF0'); box(d,(1905,520,2400,582),'#174B43','#2D8877',16,2); text(d,(1940,540),'Ghi nhận chấm công',20,WHITE,True); text(d,(1905,620),'Chưa có challenge liveness trong UI.',18,'#FFCE9E',True,490); text(d,(1905,670),'QR có API riêng, chưa nối thành lựa chọn trên mobile.',17,'#FFCE9E',False,490)
    return im

media={17:kiosk_usecase(),22:ats_usecase(),23:kiosk_sequence(),28:ats_activity(),32:mobile_kiosk_wireframe()}
for n,im in media.items(): im.save(OUT/f'{n:02}.png',optimize=True)

# Clarify the ERD directly in the figure: encryption does not remove plaintext vectors.
erd=Image.open('tmp/docimgs/34.png').convert('RGB'); d=ImageDraw.Draw(erd)
d.rounded_rectangle((145,218,3785,264),radius=12,fill='#FFF5E8',outline='#D69E2E',width=3)
note='LƯU Ý FACE TEMPLATES: schema lưu cả descriptors (bản rõ) và encryptedPayload; mã hóa payload không xóa trường descriptors.'
ft=f(30,True); w=d.textbbox((0,0),note,font=ft)[2]; d.text(((erd.width-w)/2,224),note,font=ft,fill=AMBER); erd.save(OUT/'34.png',optimize=True)

# Replace the older logged-in screenshot with a fresh capture of the current login screen.
portal=Image.open('tmp/candidate-portal-current.png').convert('RGB'); portal.save(OUT/'41.png',optimize=True)

source=Path('2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx'); result=Path('tmp/report-images-corrected.docx')
ns={'a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
with ZipFile(source) as zin:
    root=etree.fromstring(zin.read('word/document.xml')); relroot=etree.fromstring(zin.read('word/_rels/document.xml.rels'))
    rels={e.get('Id'):e.get('Target') for e in relroot}; blips=root.xpath('.//a:blip',namespaces=ns); replace={}
    for idx in [17,22,23,28,32,34,41]:
        target=rels[blips[idx-1].get('{%s}embed'%ns['r'])]; name='word/'+target.replace('../','') if not target.startswith('media/') else 'word/'+target
        replace[name]=(OUT/f'{idx:02}.png').read_bytes()
    with ZipFile(result,'w',ZIP_DEFLATED) as zout:
        for info in zin.infolist(): zout.writestr(info,replace.get(info.filename,zin.read(info.filename)))

doc=Document(result)
def setp(p,value):
    if p.runs:
        p.runs[0].text=value
        for run in p.runs[1:]: run.text=''
    else: p.add_run(value)
def setcell(cell,value):
    setp(cell.paragraphs[0],value)
    for p in cell.paragraphs[1:]:
        for run in p.runs: run.text=''
setp(doc.paragraphs[421],doc.paragraphs[421].text.replace('4 nhóm chức năng rõ ràng','5 nhóm chức năng rõ ràng'))
setp(doc.paragraphs[424],'Ở màn hình điện thoại (390 × 844 px, Hình 3.4A), giao diện hiện dùng chấm công GPS/Geofencing, nhật ký ca làm việc và các tiện ích nhân viên. API QR đã có ở máy chủ nhưng chưa được nối thành lựa chọn trong giao diện mobile. Ở Kiosk (Hình 3.4B), face-api.js phát hiện một khuôn mặt, chờ ổn định khoảng sáu khung hình, lấy vector 128 chiều và gửi trực tiếp để đối chiếu; giao diện hiện chưa thực hiện thử thách liveness. Hình minh họa bố cục chức năng hiện có, không mô tả QR hoặc liveness như tính năng đã tích hợp.')
setp(doc.paragraphs[291],'2.2.6 Đặc tả use case UC_06: Quản lý tuyển dụng và ATS-lite đối chiếu từ khóa kỹ năng')
setp(doc.paragraphs[294],'Bảng 2.9. Bảng đặc tả use case UC_06: Quản lý tuyển dụng và ATS-lite đối chiếu từ khóa')
setp(doc.paragraphs[344],'2.4.3 Biểu đồ hoạt động: Quy trình ứng tuyển, ATS-lite đối chiếu từ khóa và HR rà soát')
setp(doc.paragraphs[349],'2. Máy chủ lưu hồ sơ vào jobPostings.candidates[] và đối chiếu cụm kỹ năng cấu hình với nội dung hồ sơ/CV. Điểm là tỷ lệ từ khóa khớp; không dùng số năm kinh nghiệm hay phân tích ngữ nghĩa.')
setp(doc.paragraphs[350],'3. HR hoặc CEO vào trang /recruitment xem điểm so khớp, kỹ năng tìm thấy/còn thiếu và rà soát hồ sơ. Kết quả ATS-lite chỉ hỗ trợ phân luồng; nhà tuyển dụng quyết định có tiếp tục, từ chối hay mời phỏng vấn.')
setp(doc.paragraphs[351],'4. Khi HR mời phỏng vấn, hệ thống cập nhật trạng thái ứng viên và gửi email qua cấu hình SMTP của hệ thống.')
repls={
'Hình 2.7. Usecase Tuyển dụng, sàng lọc hồ sơ ứng viên AI ATS và gửi thư mời phỏng vấn':'Hình 2.7. Use case tuyển dụng và ATS-lite đối chiếu từ khóa kỹ năng',
'Hình 2.13. Biểu đồ hoạt động: Quy trình ứng tuyển, sàng lọc hồ sơ AI ATS và gửi thư mời phỏng vấn':'Hình 2.13. Biểu đồ hoạt động ATS-lite đối chiếu từ khóa và HR rà soát hồ sơ',
'Hình 4.7. Giao diện Cổng ứng viên Candidate Portal (/candidate-portal)':'Hình 4.7. Giao diện đăng nhập Không gian ứng viên bằng OTP/liên kết (/candidate-portal)',
'Hình 4.7. Giao diện Không gian ứng viên (/candidate-portal)':'Hình 4.7. Giao diện đăng nhập Không gian ứng viên bằng OTP/liên kết (/candidate-portal)',
'Hình 4.4. Giao diện Phân tích nhân lực và dự báo nguy cơ thôi việc ML':'Hình 4.4. Giao diện dự báo nghỉ việc (kết quả minh họa trên dữ liệu mẫu)',
'Hình 4.1. Giao diện Bảng điều khiển tổng quan hệ thống PeopleInsight AI':'Hình 4.1. Giao diện Bảng điều khiển tổng quan (trạng thái dữ liệu thử nghiệm/rỗng)',
'Hình 4.2. Giao diện Bảng lương chuẩn pháp lý 2026 và chi tiết phiếu lương':'Hình 4.2. Giao diện bảng lương (trạng thái chưa có dữ liệu kỳ lương)',
'Hình 4.5. Giao diện Quản trị tuyển dụng AI và Pipeline ứng viên':'Hình 4.5. Giao diện quản trị tuyển dụng (trạng thái danh sách rỗng khi chụp)',
}
for p in doc.paragraphs:
    if p.text.startswith('Trong sơ đồ liên kết ở Hình 3.6, companies là gốc'):
        setp(p,'Trong sơ đồ liên kết ở Hình 3.6, companies là gốc tham chiếu tenant qua companyId trên các collection nghiệp vụ; cơ chế cô lập được thực thi ở middleware/service và plugin trên những hook được cấu hình. FaceTemplate có hasConsent và encryptedPayload, nhưng schema đồng thời lưu descriptors; hook pre-save tạo payload mã hóa mà không xóa vector bản rõ. Vì vậy sơ đồ không được hiểu là vector chỉ tồn tại ở dạng mã hóa.')
    for old,new in repls.items():
        if old in p.text: setp(p,p.text.replace(old,new))
    if p.text.startswith('Hình 2.13.'):
        setp(p,'Hình 2.13. Biểu đồ hoạt động ATS-lite đối chiếu từ khóa và HR rà soát hồ sơ')
for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for old,new in repls.items():
                if old in cell.text: setcell(cell,cell.text.replace(old,new))
doc.save(result)
print('Saved',result,'paragraphs',len(doc.paragraphs),'tables',len(doc.tables),'figures',len(doc.inline_shapes))
