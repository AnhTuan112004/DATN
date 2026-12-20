import sys,zipfile,hashlib,re
from pathlib import Path
sys.path.insert(0,'tmp/pydeps')
from docx import Document
from docx.oxml.ns import qn
SRC=Path(r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx')
OUT=Path('tmp/report-clean-indexes.docx')
d=Document(SRC)
remove_labels={
 ('Nội dung','Trang'),
 ('Ký hiệu bảng','Tên bảng biểu','Trang'),
 ('Ký hiệu hình','Tên hình ảnh, sơ đồ','Trang'),
}
removed=[];empty=[]
for t in list(d.tables):
 header=tuple(c.text.strip() for c in t.rows[0].cells)
 if header in remove_labels:
  removed.append((header,len(t.rows)));t._element.getparent().remove(t._element);continue
 if all(not c.text.strip() for row in t.rows for c in row.cells):
  empty.append((len(t.rows),len(t.columns)));t._element.getparent().remove(t._element);continue
 # PL05 uses plain, unfilled tables. Remove fills and neutralize explicit blue borders.
 for el in list(t._tbl.iter()):
  if el.tag==qn('w:shd'):
   parent=el.getparent()
   if parent is not None:parent.remove(el)
  elif el.tag in (qn('w:top'),qn('w:left'),qn('w:bottom'),qn('w:right'),qn('w:insideH'),qn('w:insideV')):
   col=el.get(qn('w:color'))
   if col and col.upper()!='AUTO':el.set(qn('w:color'),'000000')
# Save and restore canonical Word namespace declarations after python-docx serialization.
d.save(OUT)
with zipfile.ZipFile(OUT,'r') as z:files={n:z.read(n) for n in z.namelist()}
s=files['word/document.xml'].decode('utf-8')
for old,new in [('ns0','w'),('ns1','mc'),('ns2','r'),('ns3','wp'),('ns4','a'),('ns5','pic'),('ns6','m')]:
 s=s.replace(f'xmlns:{old}=',f'xmlns:{new}=').replace(f'{old}:',f'{new}:')
start=s.find('<w:document');end=s.find('>',start);root=s[start:end]
extra=''
if 'xmlns:w14=' not in root:extra+=' xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"'
if 'xmlns:wp14=' not in root:extra+=' xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"'
s=s.replace('xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"','xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'+extra,1)
files['word/document.xml']=s.encode('utf-8')
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as z:
 for n,b in files.items():z.writestr(n,b)
check=Document(OUT);xml=zipfile.ZipFile(OUT).read('word/document.xml').decode('utf8')
print('removed legacy lists',removed,'removed empty tables',empty)
print('tables left',len(check.tables),'paragraphs',len(check.paragraphs),'headings',sum(1 for p in check.paragraphs if p.style.style_id in ('Heading1','Heading2','Heading3')))
print('fields TOC',xml.count(' TOC '),'TC entries',xml.count(' TC '),'old index tables',[(i,[c.text for c in t.rows[0].cells]) for i,t in enumerate(check.tables) if tuple(c.text.strip() for c in t.rows[0].cells) in remove_labels])
print('shading left',xml.count('<w:shd'),'bytes',OUT.stat().st_size,'zip',zipfile.ZipFile(OUT).testzip(),'sha256',hashlib.sha256(OUT.read_bytes()).hexdigest())
