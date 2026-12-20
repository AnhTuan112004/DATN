import sys
sys.path.insert(0,'tmp/pydeps')
from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph
f=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx';d=Document(f)
seen=0
for i,ch in enumerate(d._element.body):
 if ch.tag.endswith('}p'):
  p=Paragraph(ch,d._body);t=p.text.strip();ins=' | '.join(p._p.xpath('.//w:instrText/text()'))
  if i>20 and i<180 and (t or ins):print(i,'P',repr(t[:105]),'FIELD',ins[:60])
 elif ch.tag.endswith('}tbl'):
  tb=Table(ch,d._body);txt=' | '.join(c.text[:30] for c in tb.rows[0].cells)
  if i<180:print(i,'TABLE',len(tb.rows),'x',len(tb.columns),repr(txt))
