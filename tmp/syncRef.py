import glob,zipfile,xml.etree.ElementTree as E,sys,re,pathlib
sys.path.insert(0,'tmp/reviewlibs')
files=[glob.glob('*BAN_NOP.docx')[0],glob.glob('C:/Users/nguye/Downloads/PL05*1).docx')[0]]
w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def read(f):
 z=zipfile.ZipFile(f)
 d=E.fromstring(z.read('word/document.xml'))
 return z,d,d.find(w+'body').findall(w+'p')
def txt(p):return ''.join(i.text or '' for i in p.iter(w+'t'))
from docx import Document
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE as RT
f=glob.glob('*DOI_CHIEU*docx')[0]
a=Document(f)
urls={}
for p in a.paragraphs[-23:]:
 s=txt(p._p)
 m=re.match(r'\[\d+\]',s)
 if m and 'https://' in s:urls[m.group()]=re.search('https://[^ ]+',s).group().rstrip('.;')
 if 'peopleinsight.vercel.app' in s:
  ts=list(p._p.iter(w+'t'))
  ts[0].text='• Địa chỉ giao diện triển khai của hệ thống là https://peopleinsight.io.vn.'
  for node in ts[1:]:node.text=''
for n in list(a._element.iter(w+'hyperlink')):
 if not n.get(qn('r:id')):continue
 if txt(n) in urls:n.set(qn('r:id'),a.part.relate_to(urls[txt(n)],RT.HYPERLINK,is_external=True))
 else:
  for c in list(n):n.addprevious(c)
  n.getparent().remove(n)
used={n.get(qn('r:id')) for n in a._element.iter()}
for rid,rel in list(a.part.rels.items()):
 if rel.reltype==RT.HYPERLINK and rid not in used:a.part.drop_rel(rid)
a.save(f)
print(len(urls))
