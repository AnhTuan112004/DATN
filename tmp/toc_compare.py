import sys
sys.path.insert(0,'tmp/pydeps')
from docx import Document
files=[r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']
for f in files:
 d=Document(f);print('\n##',f)
 for i,p in enumerate(d.paragraphs):
  if 'MỤC LỤC' in p.text: lo=i;break
 for i in range(lo, min(lo+65,len(d.paragraphs))):
  p=d.paragraphs[i]
  if p.text.strip():print(i,p.style.style_id,repr(p.text[:220]))
