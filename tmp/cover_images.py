import sys
sys.path.insert(0,'tmp/pydeps')
from docx import Document
for f in [r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']:
 d=Document(f);print('\n',f)
 for i,p in enumerate(d.paragraphs[:24]):
  dr=len(p._p.xpath('.//w:drawing'))
  if p.text.strip() or dr:print(i,dr,repr(p.text[:100]))
