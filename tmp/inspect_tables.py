import sys,os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx';d=Document(f)
print('PARAGRAPHS FRONT')
for i,p in enumerate(d.paragraphs[:55]):
 if p.text.strip():print(i,repr(p.text[:120]))
print('\nTABLES')
for i,t in enumerate(d.tables):
 texts=[]
 for row in t.rows[:3]:texts.append(' | '.join(c.text.replace('\n',' ')[:60] for c in row.cells[:4]))
 fills=[]
 for row in t.rows[:3]:
  for c in row.cells[:4]:
   x=c._tc.tcPr.find('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}shd')
   if x is not None:fills.append(x.get('{http://schemas.openxmlformats.org/wordprocessingml/2006/main}fill'))
 print(i,'rows',len(t.rows),'cols',len(t.columns),'style',t.style.style_id if t.style else None,'texts',texts,'fills',fills[:10])
