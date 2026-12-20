import sys,re,zipfile,hashlib
from pathlib import Path
sys.path.insert(0,'tmp/pydeps')
from docx import Document
from docx.oxml.ns import qn
SRC=Path(r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx')
OUT=Path('tmp/report-indexes-clean-final.docx')
d=Document(SRC)
legacy={('Nội dung','Trang'),('Ký hiệu bảng','Tên bảng biểu','Trang'),('Ký hiệu hình','Tên hình ảnh, sơ đồ','Trang')}
removed=[]
# Remove only the old hand-built index tables. The Word TOC fields and the abbreviation table stay.
for table in list(d.tables):
 head=tuple(c.text.strip() for c in table.rows[0].cells)
 if head in legacy:
  removed.append((head,len(table.rows)));table._element.getparent().remove(table._element)
# Remove cross-reference prose mistakenly registered as figure-list entries; keep actual centered caption paragraphs.
false_refs={
 'Hình 3.2 thể hiện cách tổ chức các thư mục mã nguồn thực tế bên trong Frontend (`frontend/src/`) và Backend (`backend/src/`), giúp đối chiếu kiến trúc ở Hình 3.1 với cấu trúc dự án được triển khai.',
 'Hình 3.3 và Hình 3.4 là hai bản vẽ bố cục phác thảo (Wireframe) thể hiện cách sắp xếp các vùng chức năng trước khi phát triển giao diện thực tế.',
 'Hình 3.5 minh họa một số model và service tiêu biểu theo mã nguồn, nhằm phân biệt nơi lưu dữ liệu với nơi xử lý nghiệp vụ.',
 'Hình 3.6 minh họa mối quan hệ giữa toàn bộ 11 collections trong cơ sở dữ liệu MongoDB, phân biệt rõ 9 bảng cốt lõi P0 với 2 bảng mở rộng P1.'
}
false_prefixes=(r'^Hình 3\.2\.?\s+thể hiện',r'^Hình 3\.3\.?\s+và Hình 3\.4',r'^Hình 3\.5\.?\s+minh họa',r'^Hình 3\.6\.?\s+minh họa')
removed_tc=0
for p in d.paragraphs:
 if not any(re.search(rx,p.text.strip(),re.I) for rx in false_prefixes):continue
 children=list(p._p)
 for i,ch in enumerate(children):
  instr=' '.join((node.text or '') for node in ch.iter() if node.tag==qn('w:instrText'))
  if ' TC ' not in (' '+instr+' '):continue
  start=i
  while start>0:
   vals=[node.get(qn('w:fldCharType')) for node in children[start].iter() if node.tag==qn('w:fldChar')]
   if 'begin' in vals:break
   start-=1
  end=i
  while end<len(children):
   vals=[node.get(qn('w:fldCharType')) for node in children[end].iter() if node.tag==qn('w:fldChar')]
   if 'end' in vals:break
   end+=1
  for node in children[start:end+1]:
   if node.getparent() is p._p:p._p.remove(node)
  removed_tc+=1
  break
# Also remove those four stale cached result lines from Word's generated figure-list field.
removed_cached=0
for p in list(d.paragraphs):
 if p.style.style_id=='TOC1' and any(re.search(rx,p.text.strip(),re.I) for rx in false_prefixes):
  p._p.getparent().remove(p._p);removed_cached+=1
# Remove all fills from retained tables and use neutral black rules.
for table in d.tables:
 for el in list(table._tbl.iter()):
  if el.tag==qn('w:shd'):
   if el.getparent() is not None:el.getparent().remove(el)
  elif el.tag in (qn('w:top'),qn('w:left'),qn('w:bottom'),qn('w:right'),qn('w:insideH'),qn('w:insideV')):
   if el.get(qn('w:color')) and el.get(qn('w:color')).upper()!='AUTO':el.set(qn('w:color'),'000000')
# Request Word to refresh all remaining TOC, figure-list and table-list fields.
upd=d.settings.element.find(qn('w:updateFields'))
if upd is None:
 from docx.oxml import OxmlElement
 upd=OxmlElement('w:updateFields');d.settings.element.append(upd)
upd.set(qn('w:val'),'true')
d.save(OUT)
# Keep canonical Word namespace prefixes; python-docx may serialize document.xml using ns0/ns1.
with zipfile.ZipFile(OUT,'r') as z:files={n:z.read(n) for n in z.namelist()}
s=files['word/document.xml'].decode('utf-8')
for old,new in [('ns0','w'),('ns1','mc'),('ns2','r'),('ns3','wp'),('ns4','a'),('ns5','pic'),('ns6','m')]:s=s.replace(f'xmlns:{old}=',f'xmlns:{new}=').replace(f'{old}:',f'{new}:')
start=s.find('<w:document');end=s.find('>',start);root=s[start:end];extra=''
if 'xmlns:w14=' not in root:extra+=' xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"'
if 'xmlns:wp14=' not in root:extra+=' xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"'
s=s.replace('xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"','xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'+extra,1)
files['word/document.xml']=s.encode('utf-8')
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as z:
 for n,b in files.items():z.writestr(n,b)
check=Document(OUT);xml=zipfile.ZipFile(OUT).read('word/document.xml').decode('utf8')
print('removed old tables',removed,'cross-reference TC entries',removed_tc,'stale cached figure-list lines',removed_cached)
print('remaining tables',len(check.tables),'headings',sum(1 for p in check.paragraphs if p.style.style_id in ('Heading1','Heading2','Heading3')))
print('TOC fields',xml.count(' TOC '),'TC fields',xml.count(' TC '),'blue fills',len(re.findall(r'w:fill="(?:D9EAF7|F2F5F9|4F81BD|5B9BD5|4472C4)"',xml)),'shading elements',xml.count('<w:shd'),'zip',zipfile.ZipFile(OUT).testzip(),'size',OUT.stat().st_size,'sha256',hashlib.sha256(OUT.read_bytes()).hexdigest())
