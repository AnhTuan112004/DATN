import sys, os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
files=[r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']
for f in files:
 d=Document(f);print('\n##',os.path.basename(f),'paras',len(d.paragraphs),'tables',len(d.tables),'sections',len(d.sections))
 for i,s in enumerate(d.sections):print('SEC',i,'size',s.page_width,s.page_height,'margin',s.top_margin,s.right_margin,s.bottom_margin,s.left_margin,'orient',s.orientation)
 for i,p in enumerate(d.paragraphs[:]):
  t=p.text.strip().replace('\n',' ') 
  if t and (i<45 or 'MỤC LỤC' in t or 'DANH MỤC' in t or t.startswith('CHƯƠNG') or i in range(0,40)):
   r=next((r for r in p.runs if r.text.strip()),None)
   direct= ''
   if r:
    direct=f' font={r.font.name} size={r.font.size.pt if r.font.size else None} bold={r.bold} color={r.font.color.rgb if r.font.color else None}'
   pf=p.paragraph_format
   print(f'{i:03d} style={p.style.style_id} align={p.alignment} before={pf.space_before.pt if pf.space_before else None} after={pf.space_after.pt if pf.space_after else None} line={pf.line_spacing} '+direct+' | '+t[:150])
 print('KEY STYLES')
 for sid in ['Normal','Heading1','Heading2','Heading3','Title','Subtitle','TOC1','TOC2','TOC3','TableofFigures','Caption']:
  try:
   st=d.styles[sid];r=st.font
   print(sid,'name',r.name,'size',r.size.pt if r.size else None,'bold',r.bold,'italic',r.italic,'color',r.color.rgb if r.color else None,'space',st.paragraph_format.space_before.pt if st.paragraph_format.space_before else None,st.paragraph_format.space_after.pt if st.paragraph_format.space_after else None,'line',st.paragraph_format.line_spacing)
  except KeyError:pass
