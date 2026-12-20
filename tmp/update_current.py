import glob,zipfile,xml.etree.ElementTree as E,sys,re,pathlib
sys.path.insert(0,'tmp/reviewlibs')
files=[glob.glob('*BAN_NOP.docx')[0],glob.glob('C:/Users/nguye/Downloads/PL05*1).docx')[0]]
w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def read(f):
 z=zipfile.ZipFile(f)
 d=E.fromstring(z.read('word/document.xml'))
 return z,d,d.find(w+'body').findall(w+'p')
def txt(p):return ''.join(i.text or '' for i in p.iter(w+'t'))
from docx import Document
from docx.shared import Pt,Cm,RGBColor
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from copy import deepcopy
a,b=map(Document,files)
p=a.paragraphs
def put(x,s):
 nodes=x._p.findall('.//'+w+'t')
 if not nodes:return
 nodes[0].text=s
 for n in nodes[1:]:n.text=''
def change(i,s):
 old=p[i].text
 put(p[i],s)
 for n in p[i]._p.iter(w+'instrText'):
  if n.text and old in n.text:n.text=n.text.replace(old,s)
 for x in p[20:174]:
  if x.text.startswith(old) and old:
   nodes=x._p.findall('.//'+w+'t')
   if nodes and nodes[0].text==old:nodes[0].text=s
for i,s in {
17:'PeopleInsight AI hỗ trợ quản lý nhân sự, chấm công, xử lý đơn, tính lương, tuyển dụng và tra cứu thông tin. Kiosk dùng face-api [15] để trích xuất đặc trưng khuôn mặt. Sau khi tìm được mẫu tương ứng, thiết bị kiểm tra dấu hiệu người thật bằng hai mô hình MiniFASNet. Máy chủ đối chiếu lại danh tính trước khi ghi công. Với câu hỏi về lương và phép, máy chủ truy vấn dữ liệu theo quyền của người dùng. Hệ thống còn sử dụng hồi quy logistic để ước lượng nguy cơ nghỉ việc.',
187:'1. Xây dựng chức năng chấm công tự động qua camera tại Kiosk.',
188:'• Bước 1. Thiết bị trích xuất vectơ 128 chiều, gửi đến máy chủ để tìm mẫu đã đăng ký và chỉ kiểm tra dấu hiệu người thật khi có kết quả phù hợp.',
189:'• Bước 2. Khi kiểm tra thụ động đạt yêu cầu, máy chủ kiểm tra mã dùng một lần, tính nhất quán của hai mẫu và danh tính trước khi ghi công.',
192:'• Đối chiếu kết quả tính lương với 22 tình huống tham chiếu, bao gồm các khoản bảo hiểm, tiền ăn ca và tiền làm thêm giờ.',
212:'Kiosk sử dụng face-api và hai mô hình MiniFASNet chạy qua ONNX Runtime Web. Gemini hỗ trợ lựa chọn chức năng tra cứu. Máy chủ tính điểm nguy cơ nghỉ việc theo các hệ số hồi quy logistic.',
264:'1. Kiểm tra khuôn mặt tại Kiosk. Thiết bị đối chiếu danh tính qua máy chủ rồi phân tích hình ảnh bằng mô hình chống giả mạo thụ động. Khi chưa đủ căn cứ xác minh, hệ thống không ghi công.',
305:'• Kiosk sử dụng face-api [15] để phát hiện khuôn mặt và trích xuất vectơ đặc trưng. Hình 1.10 minh họa cách biểu diễn điểm mốc của MediaPipe [8] để so sánh với phương pháp triển khai.',
308:'Trong các phương pháp kiểm tra chủ động, điểm mốc có thể được dùng để tính các đại lượng sau.',
313:'+ Góc quay đầu mô tả sự thay đổi tư thế khuôn mặt. Trong phiên bản triển khai, nhân viên không phải quay đầu hoặc chớp mắt theo yêu cầu.',
315:'Hình 1.11. Minh họa phát hiện khuôn mặt và các điểm mốc trên ảnh [15]',
316:'Máy chủ so sánh vectơ 128 chiều với các mẫu đã đăng ký trong cùng doanh nghiệp. Khoảng cách Euclid càng nhỏ thì hai mẫu càng gần nhau. Độ gần của hai vectơ chỉ phản ánh mức tương đồng về danh tính. Kiosk còn phải kiểm tra dấu hiệu người thật trước khi gửi yêu cầu ghi công.',
318:'Hình 1.12. Phân bố khoảng cách Euclid và độ trễ mô phỏng từ bộ dữ liệu trials.csv',
443:'2. Trình duyệt phát hiện khuôn mặt và trích xuất vectơ đặc trưng bằng face-api.',
444:'3. Kiosk gửi vectơ đến POST /api/kiosk/identify. Nếu không tìm được mẫu phù hợp, lượt quét dừng trước khi ghi công.',
445:'4. Kiosk kiểm tra dấu hiệu người thật bằng MiniFASNetV2 và MiniFASNetV1SE. Khi đạt yêu cầu, thiết bị gửi mã dùng một lần cùng hai vectơ đến POST /api/kiosk/check-in.',
446:'5. Máy chủ kiểm tra thiết bị, mã xác thực và độ nhất quán của mẫu, đối chiếu lại danh tính rồi xử lý giờ vào hoặc giờ ra theo bản ghi trong ngày.',
447:'6. Kiosk hiển thị kết quả và tiếp tục quét. Việc rời khung hình không tạo yêu cầu tan ca.',
509:'• Giao diện Kiosk điều khiển camera, trích xuất vectơ, gọi API nhận diện và thực hiện kiểm tra thụ động trước khi gửi yêu cầu chấm công.',
624:'Hình 4.2. Màn hình tổng hợp thu nhập và bảng lương',
626:'Kiosk kiểm tra danh tính trước khi chạy hai mô hình chống giả mạo thụ động. Trong chế độ tự động, khi chưa có bản ghi trong ngày, máy chủ ghi giờ vào. Nếu đã có giờ vào và chưa có giờ ra, lượt xác minh tiếp theo có thể kết thúc ca sớm. Cần bổ sung điều kiện theo giờ kết thúc ca để hạn chế tình huống này.',
628:'Hình 4.3. Giao diện chấm công và trạng thái kết nối định vị',
640:'Hình 4.5. Màn hình quản lý vị trí tuyển dụng và ứng viên',
646:'Hình 4.8. Giao diện tùy chỉnh màu sắc và tài nguyên hiển thị',
648:'Phần này phân biệt kết quả kiểm thử mã nguồn, dữ liệu mô phỏng và kết quả khảo sát đã ghi nhận trong quá trình phát triển.',
650:'Bảng dưới đây tổng hợp kết quả theo hồ sơ của từng đợt kiểm thử. Phép đo mô phỏng và kết quả của các phiên bản trước cần được đánh giá riêng khi thay đổi mô hình nhận diện hoặc môi trường triển khai.'
}.items():change(i,s)
for k,s in {3:'Chấm công bằng khuôn mặt tại Kiosk',11:'Kiosk được cấp quyền camera và có mã thiết bị hợp lệ. Nhân viên có mẫu khuôn mặt đang hoạt động.',20:'4. Kiosk gửi vectơ tới máy chủ để đối chiếu với các mẫu đã đăng ký.',22:'5. Khi tìm được mẫu phù hợp, Kiosk kiểm tra dấu hiệu người thật. Máy chủ xác minh lại hai vectơ và mã dùng một lần.',26:'7. Kiosk hiển thị kết quả và tự tiếp tục quét.',30:'2.1 Thiết bị cần xác định riêng từng khuôn mặt để tránh dùng lẫn mẫu.',33:'5.1 Người quản trị muốn chọn chế độ chấm công.',34:'6.1 CEO hoặc quản lý nhân sự chọn vào ca, tan ca hoặc tự động.'}.items():put(list(__import__('docx').text.paragraph.Paragraph(x,a) for x in a.tables[5]._tbl.iter(w+'p'))[k],s)
from docx.text.paragraph import Paragraph
uc=[Paragraph(n,a) for n in a.tables[5]._tbl.iter(w+'p')]
for k,s in {30:'1.1 Có nhiều người trong vùng quét.',31:'2.1 Kiosk cần xác định riêng khuôn mặt đang được xử lý để tránh dùng lẫn mẫu.',33:'4.1 Hệ thống báo chưa tìm được mẫu phù hợp và không ghi công.',34:'5.1 Người quản trị cần đặt chế độ chấm công.',35:'6.1 CEO hoặc quản lý nhân sự chọn Vào ca, Tan ca hoặc Tự động.'}.items():put(uc[k],s)
p[385].style='Normal'
change(649,'4.3.1. Kết quả kiểm thử hồi quy và kiểm tra giao diện')
change(650,'Ngày 20/12/2026, cả 300 kiểm thử trong 29 bộ kiểm thử máy chủ đều đạt. Giao diện biên dịch thành công. Qua kết nối thử nghiệm giữa Vite và Express, yêu cầu kiểm tra trạng thái nhận mã 200. Năm yêu cầu truy cập dữ liệu hoặc chức năng được bảo vệ khi chưa xác thực đều nhận mã 401. Các kết quả này chưa xác nhận chất lượng camera và dịch vụ bên ngoài trong môi trường triển khai.')
for n in a.tables[27]._tbl.iter(w+'p'):
 x=Paragraph(n,a)
 if x.text.startswith('26 test suites'):put(x,'29 bộ kiểm thử máy chủ, gồm xác thực, phân quyền, lương, chấm công và tuyển dụng')
 if '248/248' in x.text:put(x,'Đạt 300/300 kiểm thử ngày 20/12/2026')
for n in a._element.iter():
 if n.tag in [w+'t',w+'instrText'] and n.text:n.text=n.text.replace('chính sáchh','chính sách').replace(chr(96),'').replace('Kiosk FaceID (face-api, thử thách chớp mắt, mẫu khuôn mặt mã hóa AES-256-GCM)','Kiosk FaceID với mẫu khuôn mặt mã hóa AES-256-GCM')
for i,t in enumerate(a.tables):
 sample=b.tables[3 if i==0 else 4 if i<=3 else 6 if i==4 else 7 if i<=10 else 9 if i<=14 else 12 if i<=25 else 16]
 t.style=sample.style.name
 for r,row in enumerate(t.rows):
  ref=sample.rows[min(r,len(sample.rows)-1)].cells[0].paragraphs[0]
  for c in row.cells:
   for x in c.paragraphs:
    if x.text.startswith('Kiosk dùng face-api'):put(x,'Kiosk tìm mẫu đã đăng ký, kiểm tra dấu hiệu người thật bằng MiniFASNet và gửi yêu cầu ghi công khi đạt yêu cầu.')
    if 'gemini-3.1-flash-lite' in x.text:put(x,'Gemini theo cấu hình và hồi quy logistic tại máy chủ')
    for u in x.runs:
     u.font.name='Times New Roman'
     u.font.size=next((v.font.size for v in ref.runs if v.font.size),Pt(13))
  if r==0 and i not in range(5,11):row._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
for sid in ['Caption','Bng']:
 target=a.styles[sid]._element
 target.getparent().replace(target,deepcopy(b.styles[sid]._element))
for i,x in enumerate(p):
 if i<175:continue
 if re.match(r'^(Hình|Bảng)\s+\d+\.\d+',x.text) and x.style.style_id in ['Bng','Caption','Hnhnh']:
  fig=x.text.startswith('Hình')
  x.style='Caption' if fig else 'Bng'
  x.alignment=1
  x.paragraph_format.first_line_indent=Pt(0)
  x.paragraph_format.keep_with_next=not fig
  for u in x.runs:
   u.font.name='Times New Roman';u.font.size=Pt(13);u.bold=False;u.italic=True
  if fig and p[i-1]._p.find('.//'+w+'drawing') is not None:
   p[i-1].paragraph_format.keep_with_next=True;p[i-1].alignment=1
  for n in x._p.iter(w+'instrText'):
   if n.text and n.text.strip().startswith(('Hình','Bảng')):n.text=x.text
  for q in p[100:174]:
   if len(x.text.split(' ',2))>1 and q.text.startswith(x.text.split(' ',2)[0]+' '+x.text.split(' ',2)[1]+' '):
    ns=[n for n in q._p.iter(w+'t') if n.text]
    if len(ns)>1 and ns[-1].text.isdigit():
     ns[0].text=x.text
     for n in ns[1:-1]:n.text=''
p[3].alignment=0
p[106]._p.getparent().remove(p[106]._p)
put(p[153],p[433].text)
out=files[0].replace('BAN_NOP','DOI_CHIEU_PL05')
for i in (1,2):
 dest=a.sections[i].footer
 dest.is_linked_to_previous=False
 el=dest._element
 for node in list(el):el.remove(node)
 for node in b.sections[i].footer._element:el.append(deepcopy(node))
for i in (401,407,413,419,425):
 p[i]._p.getparent().remove(p[i]._p)
 p[i+1].paragraph_format.page_break_before=True
for t in a.tables:
 for node in t._tbl.iter(w+'p'):
  para=Paragraph(node,a)
  para.paragraph_format.keep_with_next=False
  para.paragraph_format.space_before=Pt(2)
  para.paragraph_format.space_after=Pt(2)
for i in (0,2,3,4):
 p[i].paragraph_format.space_before=Pt(18 if i!=4 else 48)
for n in p[3]._p.iter(w+'r'):
 if any(txt(n).startswith(t) for t in ('Giảng viên','Sinh viên','Mã sinh viên','Lớp:')):__import__('docx').text.run.Run(n,p[3]).bold=True
import io
title='Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI'
refs={key:a.part.get_or_add_image(io.BytesIO(b.part.related_parts[key].blob))[0] for key in ['rId8','rId9']}
for old in p[:6]:old._p.getparent().remove(old._p)
for index,original in enumerate(b._element.body[:23]):
 el=deepcopy(original)
 for child in list(el.iter()):
  if child.tag in [w+'footerReference',w+'bookmarkStart',w+'bookmarkEnd']:child.getparent().remove(child)
  if child.tag.endswith('}docPr'):child.set('id',str(10000+index))
  for key,value in child.attrib.items():
   if value in refs:child.set(key,refs[value])
 for para in el.iter(w+'p'):
  if para.find('.//'+w+'p') is not None:continue
  content=txt(para).strip()
  replace={'Như Ý Cát Tường':'Nguyễn Anh Tuấn','K22CNT4':'K23CNT1','2210900036':'2310900113'}.get(content)
  if content.lower().startswith('xây dựng sàn'):replace=title.upper() if index==0 else title
  if replace:put(Paragraph(para,a),replace)
 if index==0:
  for box in el.iter(w+'txbxContent'):
   for para in list(box.findall(w+'p')):
    if txt(para).startswith('Hà Nội'):
     prev=para.getprevious()
     while prev is not None and prev.tag==w+'p' and not txt(prev) and prev.find('.//'+w+'drawing') is None:
      box.remove(prev)
      prev=para.getprevious()
     Paragraph(para,a).paragraph_format.space_before=Pt(12)
 p[6]._p.addprevious(el)
p[492].paragraph_format.keep_with_next=True
p[494]._p.getparent().remove(p[494]._p)
p[495].paragraph_format.page_break_before=True
assert not any(v in txt(a._element) for v in ['Như Ý Cát Tường','K22CNT4','2210900036','XÂY DỰNG SÀN'])
a.save(out)
src=pathlib.Path('docs/HUONG_DAN_HE_THONG_VA_BAN_DO_CODE.md')
g=Document()
sec=g.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7);sec.left_margin=Cm(2.3);sec.right_margin=Cm(2);sec.top_margin=Cm(2);sec.bottom_margin=Cm(2)
normal=g.styles['Normal'];normal.font.name='Calibri';normal.font.size=Pt(12);normal.paragraph_format.space_after=Pt(7);normal.paragraph_format.line_spacing=1.15
sec.header.paragraphs[0].add_run('PEOPLEINSIGHT AI     /     SỔ TAY HỆ THỐNG                                     20.12.2026').bold=True
foot=sec.footer.paragraphs[0];foot.alignment=2;foot.add_run('Nguyễn Anh Tuấn     •     ');fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');foot._p.append(fld)
def rich(q,s):
 for v in re.split(r'(\*\*.*?\*\*|\x60[^\x60]+\x60)',s):
  u=q.add_run(v.strip('*'+chr(96)));u.bold=v.startswith('**')
  if v.startswith(chr(96)):u.font.size=Pt(10);u.font.color.rgb=RGBColor.from_string('155D74')
table=None
for line in src.read_text(encoding='utf-8-sig').splitlines():
 if not line.strip():continue
 if line.startswith('|'):
  if line.startswith('|---'):continue
  cells=line.strip('|').split('|')
  if table is None:table=g.add_table(rows=0,cols=len(cells));table.style='Light Shading Accent 1'
  row=table.add_row()
  if len(table.rows)==1:row._tr.get_or_add_trPr().append(OxmlElement('w:tblHeader'))
  for c,v in zip(row.cells,cells):rich(c.paragraphs[0],v.strip())
  continue
 table=None
 if line.startswith('#'):g.add_heading(line.lstrip('# '),line.count('#',0,3)-1)
 else:rich(g.add_paragraph(style='List Bullet' if line.startswith('- ') else 'Normal'),line.removeprefix('- '))
guide='docs/HUONG_DAN_HE_THONG_PEOPLEINSIGHT_AI.docx'
g.save(guide)
for f in [out,guide]:
 doc=Document(f);print(f,len(doc.paragraphs),len(doc.tables),len(doc.inline_shapes))
 z=zipfile.ZipFile(f);assert not z.testzip()
 for n in z.namelist():
  if n.endswith(('.xml','.rels')):E.fromstring(z.read(n))

