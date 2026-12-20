from copy import deepcopy
from pathlib import Path
from io import BytesIO
import re, sys, zipfile, shutil, os
import xml.etree.ElementTree as etree
sys.path.insert(0, 'tmp/pydeps')
from docx import Document
from docx.text.paragraph import Paragraph
from docx.table import Table
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH

SAMPLE=Path(r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx')
TARGET=Path(r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx')
BACKUP=Path('tmp/report-before-PL05-match.docx')
OUT=Path('tmp/report-PL05-matched.docx')
if not BACKUP.exists(): shutil.copy2(TARGET,BACKUP)
sample=Document(SAMPLE)
doc=Document(BACKUP)
W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
R='{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'
RELNS='http://schemas.openxmlformats.org/package/2006/relationships'
CTNS='http://schemas.openxmlformats.org/package/2006/content-types'

# Replace only the duplicated cover region with the exact cover layout from PL05.
body=doc._element.body
sbody=sample._element.body
sample_children=list(sbody)
cover_end=next(i for i,e in enumerate(sample_children) if e.tag==W+'p' and e.find('w:pPr/w:sectPr',namespaces={'w':W[1:-1]}) is not None)
cover_nodes=[deepcopy(e) for e in sample_children[:cover_end+1]]
# Find the end of the two old cover pages in the current report.
old_children=list(body)
cover_breaks=[]
for i,e in enumerate(old_children):
    if e.tag==W+'p' and e.find('w:pPr/w:sectPr',namespaces={'w':W[1:-1]}) is not None:
        cover_breaks.append(i)
        if len(cover_breaks)==2: break
if len(cover_breaks)<2: raise RuntimeError('Expected two existing cover section breaks; source document structure differs.')
remove_end=cover_breaks[1]
for e in old_children[:remove_end+1]: body.remove(e)
for offset,e in enumerate(cover_nodes): body.insert(offset,e)

# Remap image relationships in copied cover drawings and avoid duplicate drawing IDs.
existing_docpr=[int(x.get('id')) for x in body.iter() if x.tag.endswith('}docPr') and x.get('id','').isdigit()]
next_docpr=max(existing_docpr,default=0)+1
for node in cover_nodes:
    for el in node.iter():
        if el.tag.endswith('}docPr'):
            el.set('id',str(next_docpr)); next_docpr+=1
        for attr,val in list(el.attrib.items()):
            if attr == R+'embed' and val in sample.part.related_parts:
                part=sample.part.related_parts[val]
                if getattr(part,'content_type','').startswith('image/'):
                    rid,_=doc.part.get_or_add_image(BytesIO(part.blob))
                    el.set(attr,rid)
                else:
                    raise RuntimeError(f'Unexpected non-image relationship on copied cover: {val} {part.content_type}')

# Fill cover fields while preserving all layout and image objects from the sample.
def node_text(node): return ''.join((t.text or '') for t in node.iter(W+'t'))
cover_paras=[e for e in cover_nodes if e.tag==W+'p']
def find_cover_para(snippet):
    return next(e for e in cover_paras if snippet in node_text(e))
def replace_text_in_para(node,old,new):
    for t in node.iter(W+'t'):
        if t.text and old in t.text:
            t.text=t.text.replace(old,new); return
    raise RuntimeError(f'Cover text not found: {old}')
replace_text_in_para(find_cover_para('Xây dựng sàn thương mại điện tử'),'Xây dựng sàn thương mại điện tử đặc sản vùng miền tích hợp Chatbot tư vấn bán hàng','Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI')
cover_tables=[e for e in cover_nodes if e.tag==W+'tbl']
if not cover_tables: raise RuntimeError('PL05 cover information table was not found.')
cover_table=Table(cover_tables[0],doc._body)
cover_values=['Nguyễn Anh Tuấn','K23CNT1','2310900113']
for row,value in zip(cover_table.rows,cover_values):
    row.cells[1].text=value

# Copy sample paragraph style definitions and defaults, retaining any project-only styles.
source_styles=sample.styles.element
target_styles=doc.styles.element
source_defaults=source_styles.find(qn('w:docDefaults'))
target_defaults=target_styles.find(qn('w:docDefaults'))
if source_defaults is not None:
    if target_defaults is not None: target_styles.remove(target_defaults)
    target_styles.insert(0,deepcopy(source_defaults))
for st in source_styles.findall(qn('w:style')):
    sid=st.get(qn('w:styleId'))
    if not sid: continue
    old=next((x for x in target_styles.findall(qn('w:style')) if x.get(qn('w:styleId'))==sid),None)
    if old is not None: target_styles.replace(old,deepcopy(st))
    else: target_styles.append(deepcopy(st))

# Match three section layouts to PL05: cover, front matter, and main text.

# Restore the sample's second section boundary immediately before the opening section.
opening=next(p for p in doc.paragraphs if p.text.strip() in ('PHẦN MỞ ĐẦU','MỞ ĐẦU'))
opening.text='MỞ ĐẦU'
prev=opening._p.getprevious()
if prev is None: raise RuntimeError('Opening section page break paragraph was not found.')
prev_p=Paragraph(prev,opening._parent)
# Remove manual page-break runs; the sample section break supplies the page break.
for br in list(prev_p._p.xpath('.//w:br')): br.getparent().remove(br)
for sect in list(prev_p._p.xpath('./w:pPr/w:sectPr')): sect.getparent().remove(sect)
ppr=prev_p._p.get_or_add_pPr()
ppr.append(deepcopy(sample.sections[1]._sectPr))
# Ensure body final section uses the exact third section properties of the sample.
body.sectPr.clear(); body.sectPr.extend(deepcopy(sample.sections[2]._sectPr))

# Helpers for template-based paragraph styling.
def clear_run_direct_formatting(p):
    for r in p.runs:
        rpr=r._r.rPr
        if rpr is not None: r._r.remove(rpr)
def clear_para_direct_layout(p, keep_indents=True):
    ppr=p._p.pPr
    if ppr is None:return
    for tag in ('w:jc','w:spacing'):
        e=ppr.find(qn(tag))
        if e is not None:ppr.remove(e)

def set_run_font(run,size=13):
    run.font.name='Times New Roman'
    run._element.get_or_add_rPr().get_or_add_rFonts().set(qn('w:eastAsia'),'Times New Roman')
    run.font.color.rgb=__import__('docx').shared.RGBColor(0,0,0)
    if size is not None:run.font.size=__import__('docx').shared.Pt(size)

heading_count={1:0,2:0,3:0}; caption_count=0
for p in doc.paragraphs:
    text=p.text.strip()
    if not text: continue
    # Centered display headings whose title/format are explicitly shown in PL05.
    if text=='MỤC LỤC':
        p.style=doc.styles['Normal']; p.alignment=WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before=None; p.paragraph_format.space_after=None; p.paragraph_format.line_spacing=None
        for r in p.runs:
            r.font.name='Times New Roman'; r.font.size=__import__('docx').shared.Pt(16); r.bold=True; r.font.color.rgb=__import__('docx').shared.RGBColor(0,0,0)
        continue
    if text=='LỜI CẢM ƠN':
        p.style=doc.styles['Normal']; p.alignment=WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before=None; p.paragraph_format.space_after=None; p.paragraph_format.line_spacing=None
        for r in p.runs:
            r.font.name='Times New Roman'; r.font.size=__import__('docx').shared.Pt(14); r.bold=True; r.font.color.rgb=__import__('docx').shared.RGBColor(0,0,0)
        continue
    if text.startswith(('DANH MỤC CÁC TỪ VIẾT TẮT','DANH MỤC BẢNG BIỂU','DANH MỤC HÌNH ẢNH','TÓM TẮT NỘI DUNG ĐỒ ÁN')):
        p.style=doc.styles['Heading1']; clear_para_direct_layout(p); clear_run_direct_formatting(p); heading_count[1]+=1; continue
    if text=='MỞ ĐẦU' or re.match(r'^CHƯƠNG\s+\d+',text) or text in ('KẾT LUẬN','TÀI LIỆU THAM KHẢO','PHỤ LỤC'):
        p.style=doc.styles['Heading1']; clear_para_direct_layout(p); clear_run_direct_formatting(p); heading_count[1]+=1; continue
    if text.startswith('TỔNG KẾT CHƯƠNG'):
        p.style=doc.styles['Heading2']; clear_para_direct_layout(p); clear_run_direct_formatting(p); heading_count[2]+=1; continue
    # Keep existing numbering/content; assign the same semantic heading levels used by the PL05 TOC.
    if re.match(r'^\d+\.\d+\.\d+(?:\.|\s)',text) and len(text)<200 and p.alignment!=WD_ALIGN_PARAGRAPH.JUSTIFY:
        p.style=doc.styles['Heading3']; clear_para_direct_layout(p); clear_run_direct_formatting(p); heading_count[3]+=1; continue
    if re.match(r'^\d+\.\d+(?:\.|\s)',text) and len(text)<200 and p.alignment!=WD_ALIGN_PARAGRAPH.JUSTIFY:
        p.style=doc.styles['Heading2']; clear_para_direct_layout(p); clear_run_direct_formatting(p); heading_count[2]+=1; continue
    # Intro headings are numbered one level deep in the current report.
    if re.match(r'^\d+\.\s+\D',text) and len(text)<120 and p.alignment==WD_ALIGN_PARAGRAPH.LEFT and p.runs and any(r.bold for r in p.runs):
        p.style=doc.styles['Heading2']; clear_para_direct_layout(p); clear_run_direct_formatting(p); heading_count[2]+=1; continue
    if re.match(r'^(?:Hình|Bảng)\s+\d+(?:\.\d+)+',text):
        p.style=doc.styles['Caption']; clear_para_direct_layout(p)
        for r in p.runs:set_run_font(r,9)
        caption_count+=1; continue
    # PL05 body uses Times New Roman, 13 pt, and inherited paragraph spacing/line height.
    p.style=doc.styles['Normal']; clear_para_direct_layout(p)
    for r in p.runs:
        set_run_font(r,13)

# Normalize table text and remove the report's added cell fills: PL05 tables have no shading.
table_runs=0
for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            for shd in list(cell._tc.tcPr.findall(qn('w:shd'))):cell._tc.tcPr.remove(shd)
            for p in cell.paragraphs:
                for r in p.runs:
                    set_run_font(r,13);table_runs+=1

# Add live TOC and list fields to the blank paragraphs following their headings.
def add_simple_field(p,instruction):
    # Replace any stale placeholder or field in this empty paragraph.
    for child in list(p._p):
        if child.tag!=qn('w:pPr'):p._p.remove(child)
    fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),instruction)
    run=OxmlElement('w:r');t=OxmlElement('w:t');t.text=' ';run.append(t);fld.append(run)
    p._p.append(fld)

def next_empty_after(title):
    ps=doc.paragraphs
    idx=next(i for i,p in enumerate(ps) if p.text.strip()==title)
    for q in ps[idx+1:]:
        if q.text.strip() and q.text.strip().startswith('DANH MỤC'):break
        if not q.text.strip() and not q._p.xpath('.//w:br'):
            return q
    raise RuntimeError('No empty field paragraph after '+title)
add_simple_field(next_empty_after('MỤC LỤC'),' TOC \\o "1-3" \\h \\z \\u ')
add_simple_field(next_empty_after('DANH MỤC BẢNG BIỂU'),' TOC \\f B \\h \\z ')
add_simple_field(next_empty_after('DANH MỤC HÌNH ẢNH'),' TOC \\f H \\h \\z ')
# Add hidden TC records so Word can build accurate list-of-tables/figures with page numbers.
tc_count=0
for p in doc.paragraphs:
    title=p.text.strip()
    m=re.match(r'^(Bảng|Hình)\s+(\d+(?:\.\d+)+)\.?\s*(.*)$',title,re.I)
    if not m: continue
    typ='B' if m.group(1).lower()=='bảng' else 'H'
    record=f'{m.group(1)} {m.group(2)}. {m.group(3)}'.strip()
    fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),f' TC "{record.replace(chr(34), chr(39))}" \\f {typ} \\l 1 ')
    rr=OxmlElement('w:r');rpr=OxmlElement('w:rPr');vanish=OxmlElement('w:vanish');rpr.append(vanish);rr.append(rpr)
    tt=OxmlElement('w:t');tt.text=record;rr.append(tt);fld.append(rr);p._p.append(fld);tc_count+=1

# Ask Word to refresh TOC/list/page-number fields on open.
settings=doc.settings.element
upd=settings.find(qn('w:updateFields'))
if upd is None: upd=OxmlElement('w:updateFields');settings.append(upd)
upd.set(qn('w:val'),'true')

doc.save(OUT)

# Bring over the sample's header/footer parts, including its centered PAGE field, and remap section refs.
with zipfile.ZipFile(SAMPLE,'r') as zs, zipfile.ZipFile(OUT,'r') as zi:
    srel=etree.fromstring(zs.read('word/_rels/document.xml.rels'))
    part_rels={}
    for rel in srel:
        typ=rel.get('Type','')
        if typ.endswith('/footer') or typ.endswith('/header'):
            rid=rel.get('Id'); target='word/'+rel.get('Target').replace('../','')
            part_rels[rid]=(typ,target)
    with zipfile.ZipFile(OUT,'r') as ztmp:
        entries={n:ztmp.read(n) for n in ztmp.namelist()}
    docxml=entries['word/document.xml'].decode('utf-8')
    # Keep Office's canonical prefixes. ElementTree/python-docx may serialize them as ns0/ns1,
    # but mc:Ignorable stores prefix names as values and Word requires those prefixes declared.
    for old,new in [('ns0','w'),('ns1','mc'),('ns2','r'),('ns3','wp'),('ns4','a'),('ns5','pic'),('ns6','m')]:
        docxml=docxml.replace(f'xmlns:{old}=',f'xmlns:{new}=').replace(f'{old}:',f'{new}:')
    docxml=docxml.replace('xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"',
                          'xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"',1)
    relxml=entries['word/_rels/document.xml.rels'].decode('utf-8')
    ids=[]
    for rid in re.findall(r'\bId="(rId\d+)"',relxml):
        m=re.fullmatch(r'rId(\d+)',rid)
        if m:ids.append(int(m.group(1)))
    next_rid=max(ids,default=0)+1
    remap={}; extras={}
    for oldid,(typ,srcpart) in part_rels.items():
        new_id=f'rId{next_rid}';next_rid+=1
        ext='footer' if typ.endswith('/footer') else 'header'
        newpart=f'word/{ext}PL05_{len(extras)+1}.xml'
        remap[oldid]=new_id;extras[newpart]=zs.read(srcpart)
        relxml=relxml.replace('</Relationships>',f'<Relationship Id="{new_id}" Type="{typ}" Target="{newpart.split("/",1)[1]}"/></Relationships>')
    def rewrite_refs(match):
        oldid=match.group(2)
        if oldid not in remap: raise RuntimeError('Unmapped template header/footer relationship '+oldid)
        return match.group(1)+remap[oldid]+match.group(3)
    docxml=re.sub(r'(<w:(?:footerReference|headerReference)\b[^>]*\br:id=")(rId\d+)(")',rewrite_refs,docxml)
    content=entries['[Content_Types].xml'].decode('utf-8')
    for name in extras:
        ext='footer' if '/footer' in name else 'header'
        content=content.replace('</Types>',f'<Override PartName="/{name}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.{ext}+xml"/></Types>')
    entries['word/document.xml']=docxml.encode('utf-8')
    entries['word/_rels/document.xml.rels']=relxml.encode('utf-8')
    entries['[Content_Types].xml']=content.encode('utf-8')
    entries.update(extras)
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as zw:
    for name,data in entries.items():zw.writestr(name,data)

print('OUT',OUT,'bytes',OUT.stat().st_size)
print('cover_nodes',len(cover_nodes),'cover_tables',len(cover_tables),'paragraphs',len(doc.paragraphs),'tables',len(doc.tables),'inline_shapes',len(doc.inline_shapes))
print('headings',heading_count,'captions',caption_count,'TC_fields',tc_count,'table_text_runs',table_runs)
print('footer_relations',remap)
print('backup',BACKUP,'bytes',BACKUP.stat().st_size)

