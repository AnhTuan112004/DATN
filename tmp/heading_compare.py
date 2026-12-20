import sys
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f=r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx';d=Document(f)
for i,p in enumerate(d.paragraphs[130:220],130):
 if p.text.strip(): print(i,p.style.style_id, p.alignment, repr(p.text[:150]))
print('--- target headings')
t=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx';d=Document(t)
for i,p in enumerate(d.paragraphs):
 if p.text.startswith(('PHẦN MỞ ĐẦU','CHƯƠNG','TỔNG KẾT CHƯƠNG')) or (p.text[:2].strip().replace('.','').isdigit() and len(p.text)<110):
  print(i,p.style.style_id,p.alignment,repr(p.text[:140]))
