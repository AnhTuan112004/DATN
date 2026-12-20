import sys,re,zipfile,os,shutil,hashlib
from pathlib import Path
sys.path.insert(0,'tmp/pydeps')
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH
SRC=Path(r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_KhoiPhuc.docx')
OUT=Path('tmp/report-nav-fixed.docx')
d=Document(SRC)
counts={1:0,2:0,3:0}
for p in d.paragraphs:
 t=p.text.strip()
 if not t:continue
 if t in ('MỤC LỤC','LỜI CẢM ƠN') or t.startswith(('DANH MỤC CÁC TỪ VIẾT TẮT','DANH MỤC BẢNG BIỂU','DANH MỤC HÌNH ẢNH','TÓM TẮT NỘI DUNG ĐỒ ÁN')) or t in ('PHẦN MỞ ĐẦU','MỞ ĐẦU','KẾT LUẬN','TÀI LIỆU THAM KHẢO','PHỤ LỤC') or re.match(r'^CHƯƠNG\s+\d+',t):
  level=1
 elif t.startswith('TỔNG KẾT CHƯƠNG'):
  level=2
 elif re.match(r'^\d+\.\d+\.\d+(?:\.|\s)',t) and len(t)<200 and p.alignment!=WD_ALIGN_PARAGRAPH.JUSTIFY:
  level=3
 elif re.match(r'^\d+\.\d+(?:\.|\s)',t) and len(t)<200 and p.alignment!=WD_ALIGN_PARAGRAPH.JUSTIFY:
  level=2
 elif re.match(r'^\d+\.\s+\D',t) and len(t)<120 and p.alignment==WD_ALIGN_PARAGRAPH.LEFT and p.runs and any(r.bold for r in p.runs):
  level=2
 else:continue
 p.style=d.styles[f'Heading {level}']
 counts[level]+=1
# Ensure Word exposes the built-in heading levels in Navigation Pane.
for lvl in (1,2,3):
 st=d.styles[f'Heading {lvl}']
 ppr=st._element.get_or_add_pPr()
 ol=ppr.find(qn('w:outlineLvl'))
 if ol is None:ol=OxmlElement('w:outlineLvl');ppr.append(ol)
 ol.set(qn('w:val'),str(lvl-1))
d.save(OUT)
# Restore canonical namespace prefixes on document.xml; this avoids Word's mc:Ignorable prefix mismatch.
with zipfile.ZipFile(OUT,'r') as z: entries={n:z.read(n) for n in z.namelist()}
s=entries['word/document.xml'].decode('utf-8')
for old,new in [('ns0','w'),('ns1','mc'),('ns2','r'),('ns3','wp'),('ns4','a'),('ns5','pic'),('ns6','m')]:
 s=s.replace(f'xmlns:{old}=',f'xmlns:{new}=').replace(f'{old}:',f'{new}:')
s=s.replace('xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"','xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"',1)
entries['word/document.xml']=s.encode('utf-8')
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as z:
 for n,b in entries.items():z.writestr(n,b)
# Validate parsing and outline styles.
check=Document(OUT)
print('output',OUT,OUT.stat().st_size,'headings',counts,'sections',len(check.sections),'paras',len(check.paragraphs),'tables',len(check.tables))
print('outline styles',[(i,check.styles[f'Heading {i}']._element.pPr.find(qn('w:outlineLvl')).get(qn('w:val'))) for i in (1,2,3)])
print('sha256',hashlib.sha256(OUT.read_bytes()).hexdigest())
