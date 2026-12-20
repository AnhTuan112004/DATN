import sys
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx';d=Document(f)
for i,t in enumerate(d.tables):
 empty=[ri for ri,row in enumerate(t.rows) if all(not c.text.strip() for c in row.cells)]
 if empty:print(i,'rows',len(t.rows),'empty rows',empty)
