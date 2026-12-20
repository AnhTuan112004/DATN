import sys,collections,os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
for f in [r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']:
 d=Document(f); fonts=collections.Counter();sizes=collections.Counter();cols=collections.Counter();fills=collections.Counter();
 for p in d.paragraphs:
  for r in p.runs:
   if r.text.strip():fonts[r.font.name]+=len(r.text);sizes[r.font.size.pt if r.font.size else None]+=len(r.text);cols[str(r.font.color.rgb) if r.font.color else None]+=len(r.text)
 for tb in d.tables:
  for row in tb.rows:
   for c in row.cells:
    for p in c.paragraphs:
     for r in p.runs:
      if r.text.strip():fonts[r.font.name]+=len(r.text);sizes[r.font.size.pt if r.font.size else None]+=len(r.text);cols[str(r.font.color.rgb) if r.font.color else None]+=len(r.text)
    sh=c._tc.tcPr.find("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}shd")
    if sh is not None:fills[sh.get("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}fill")]+=1
 print(os.path.basename(f),'sizes',sizes.most_common(12),'fonts',fonts.most_common(8),'colors',cols.most_common(8),'fills',fills.most_common(10))
