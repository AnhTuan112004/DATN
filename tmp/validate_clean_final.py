import sys,zipfile,hashlib,xml.etree.ElementTree as ET,posixpath
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong_Sach.docx';d=Document(f);z=zipfile.ZipFile(f);x=z.read('word/document.xml').decode('utf8')
headers=[tuple(c.text.strip() for c in t.rows[0].cells) for t in d.tables]
rels=ET.fromstring(z.read('word/_rels/document.xml.rels'));avail={r.get('Id') for r in rels};root=ET.fromstring(z.read('word/document.xml'));ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
refs=[e.get('{%s}id'%ns['r']) for e in root.findall('.//w:footerReference',ns)+root.findall('.//w:headerReference',ns)]
print('open',len(d.paragraphs),'paras',len(d.tables),'tables',len(d.sections),'sections','zip',z.testzip())
print('index fields',x.count(' TOC '),'caption entries',x.count(' TC '),'navigation headings',sum(1 for p in d.paragraphs if p.style.style_id in ('Heading1','Heading2','Heading3')))
print('legacy index tables remaining',any(h in {('Nội dung','Trang'),('Ký hiệu bảng','Tên bảng biểu','Trang'),('Ký hiệu hình','Tên hình ảnh, sơ đồ','Trang')} for h in headers),'table shading',x.count('<w:shd'),'footer refs valid',all(r in avail for r in refs))
print('sha256',hashlib.sha256(open(f,'rb').read()).hexdigest())
