import sys,os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
for f in [r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']:
 d=Document(f);print('\n###',os.path.basename(f))
 for i,p in enumerate(d.paragraphs):
  if not p.text.strip():continue
  if any(x in p.text for x in ['MỤC LỤC','CHƯƠNG 1','1.1.','1.1 ','DANH MỤC','TÓM TẮT','PHẦN MỞ ĐẦU']):
   print('IDX',i,repr(p.text[:180]),'style',p.style.style_id,'align',p.alignment,'format',p.paragraph_format.line_spacing,p.paragraph_format.first_line_indent,p.paragraph_format.left_indent)
   for j,r in enumerate(p.runs[:5]): print(' RUN',j,repr(r.text[:80]),r.font.name,r.font.size.pt if r.font.size else None,r.bold,r.italic,r.font.color.rgb if r.font.color else None)
 print('BORDER COUNT',d._element.xpath('.//w:pgBorders'))
 print('TOC_FIELDS',d._element.xpath('.//w:instrText'))
 for i,s in enumerate(d.sections):print('sec',i,'start',s.start_type,'header',[(p.text) for p in s.header.paragraphs[:2]],'footer',[(p.text) for p in s.footer.paragraphs[:2]])
