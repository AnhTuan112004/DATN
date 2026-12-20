import sys,zipfile,collections,hashlib,re,os
sys.path.insert(0,'tmp/pydeps')
from docx import Document
f='tmp/report-PL05-matched.docx';orig='tmp/report-before-PL05-match.docx';d=Document(f)
with zipfile.ZipFile(f) as z:
 bad=z.testzip();print('zip_test',bad)
 x=z.read('word/document.xml').decode('utf8')
 print('fields',re.findall(r'<w:fldSimple[^>]*w:instr="([^"]+)',x)[:5],'TC count',x.count('TC &quot;'),'footers',[n for n in z.namelist() if 'footerPL05' in n],'headers',[n for n in z.namelist() if 'headerPL05' in n])
 print('pgBorders',x.count('pgBorders'),'PAGE fields',[re.findall(r'<w:instrText[^>]*>(.*?)</w:instrText>',z.read(n).decode('utf8')) for n in z.namelist() if re.match(r'word/footerPL05.*xml$',n)])
print('paras/tables/images/sections',len(d.paragraphs),len(d.tables),len(d.inline_shapes),len(d.sections))
for i,s in enumerate(d.sections):print('section',i,s.page_width,s.page_height,s.top_margin,s.right_margin,s.bottom_margin,s.left_margin)
for name in ['Normal','Heading1','Heading2','Heading3','Caption','TOC1','TOC2','TOC3']:
 try:
  st=d.styles[name];print('style',name,st.font.name,st.font.size.pt if st.font.size else None,st.font.bold,st.font.color.rgb if st.font.color else None,st.paragraph_format.line_spacing)
 except Exception as e:print('style error',name,e)
print('heading counts',collections.Counter(p.style.style_id for p in d.paragraphs if p.style.style_id in ('Heading1','Heading2','Heading3')))
print('coverhead',[p.text for p in d.paragraphs[:25] if p.text.strip()][:12])
print('page_title',next(p.text for p in d.paragraphs if p.text in ('MỞ ĐẦU','PHẦN MỞ ĐẦU')))
print('sha256',hashlib.sha256(open(f,'rb').read()).hexdigest(),'bytes',os.path.getsize(f))
# Assert all project paragraphs after front matter are text-preserved apart from intentional heading rename.
a=Document(orig);before=[p.text for p in a.paragraphs if p.text.strip()];after=[p.text for p in d.paragraphs if p.text.strip()]
print('text counts before/after',len(before),len(after),'project-specific phrase preserved',any('PeopleInsight AI' in t for t in after))
