import sys,zipfile,xml.etree.ElementTree as ET,os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
for f in [r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']:
 d=Document(f);print('\n##',os.path.basename(f))
 for i,p in enumerate(d.paragraphs[:150]):
  ppr=p._p.pPr;sect=ppr.sectPr if ppr is not None else None
  breaks=p._p.xpath('.//w:br')
  if i<40 or sect is not None or breaks:
   print(i,'sect?',bool(sect),'br',[b.get('{%s}type'%ns['w']) for b in breaks],repr(p.text[:140]))
 with zipfile.ZipFile(f) as z:
  r=ET.fromstring(z.read('word/document.xml'));body=r.find('w:body',ns)
  print('body children with sectPr:')
  for i,e in enumerate(list(body)):
   if e.tag.endswith('}p') and e.find('w:pPr/w:sectPr',ns) is not None:
    print(' child',i,'text',''.join(x.text or '' for x in e.findall('.//w:t',ns))[:100])
  print('docdefaults')
  st=ET.fromstring(z.read('word/styles.xml')); dd=st.find('w:docDefaults',ns); print(ET.tostring(dd,encoding='unicode')[:1800] if dd is not None else None)
  print('pgBorders',len(r.findall('.//w:pgBorders',ns)))
