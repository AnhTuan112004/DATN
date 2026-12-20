import sys,re
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx';d=Document(f)
for i,p in enumerate(d.paragraphs):
 t=p.text.strip()
 if re.match(r'^(Bảng|Hình)\s+\d+(?:\.\d+)+',t,re.I):
  r=next((r for r in p.runs if r.text.strip()),None)
  print(i,'align',p.alignment,'style',p.style.style_id,'font',r.font.size.pt if r and r.font.size else None,'bold',r.bold if r else None,'italic',r.italic if r else None,repr(t[:105]))
