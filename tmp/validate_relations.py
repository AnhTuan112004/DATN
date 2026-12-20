import sys,zipfile,xml.etree.ElementTree as E,posixpath,hashlib,os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f='tmp/report-PL05-matched.docx';z=zipfile.ZipFile(f);d=Document(f)
rels=E.fromstring(z.read('word/_rels/document.xml.rels'));relmap={r.get('Id'):r.get('Target') for r in rels}
root=E.fromstring(z.read('word/document.xml'));ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
refs=[e.get('{%s}id'%ns['r']) for e in root.findall('.//w:footerReference',ns)+root.findall('.//w:headerReference',ns)]
print('opened',len(d.paragraphs),len(d.tables),len(d.inline_shapes),len(d.sections),'zip',z.testzip())
print('header/footer refs',[(x,relmap.get(x)) for x in refs])
missing=[]
for n in z.namelist():
 if n.endswith('.rels'):
  rr=E.fromstring(z.read(n)); base=posixpath.dirname(n.replace('_rels/',''))
  for rel in rr:
   target=rel.get('Target','')
   if rel.get('TargetMode')=='External':continue
   resolved=posixpath.normpath(posixpath.join(base,target))
   if resolved not in z.namelist():missing.append((n,target,resolved))
print('broken relationships',missing[:10], 'count',len(missing))
print('fields',len(root.findall('.//w:fldSimple',ns)),'heading types',{s:sum(1 for p in d.paragraphs if p.style.style_id==s) for s in ('Heading1','Heading2','Heading3')})
print('hash',hashlib.sha256(open(f,'rb').read()).hexdigest(),'bytes',os.path.getsize(f))
