from copy import deepcopy
from pathlib import Path
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

SRC=Path('tmp/report-ch234-reviewed.docx')
OUT=Path('tmp/report-sample-style.docx')
LOGO=Path('tmp/ntu-image-1.png')
doc=Document(SRC)
BLACK=RGBColor(0,0,0)

def set_run_font(run,size=None,bold=None,italic=None,underline=None):
    run.font.name='Times New Roman'
    run._element.get_or_add_rPr().rFonts.set(qn('w:eastAsia'),'Times New Roman')
    run.font.color.rgb=BLACK
    if size is not None: run.font.size=Pt(size)
    if bold is not None: run.bold=bold
    if italic is not None: run.italic=italic
    if underline is not None: run.underline=underline

def insert_logo_before(paragraph):
    logo_p=paragraph.insert_paragraph_before()
    logo_p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    pf=logo_p.paragraph_format
    pf.space_before=Pt(5); pf.space_after=Pt(10); pf.line_spacing=1.0
    r=logo_p.add_run(); r.add_picture(str(LOGO),width=Inches(1.75))
    return logo_p

def border_for_section(sectpr):
    old=sectpr.find(qn('w:pgBorders'))
    if old is not None: sectpr.remove(old)
    borders=OxmlElement('w:pgBorders')
    borders.set(qn('w:offsetFrom'),'page')
    borders.set(qn('w:display'),'allPages')
    for side in ('top','left','bottom','right'):
        edge=OxmlElement(f'w:{side}')
        edge.set(qn('w:val'),'single'); edge.set(qn('w:sz'),'18')
        edge.set(qn('w:space'),'32'); edge.set(qn('w:color'),'000000')
        borders.append(edge)
    children=list(sectpr)
    insert_at=next((i+1 for i,e in enumerate(children) if e.tag==qn('w:pgMar')),len(children))
    sectpr.insert(insert_at,borders)
    typ=sectpr.find(qn('w:type'))
    if typ is not None: typ.set(qn('w:val'),'nextPage')
    else:
        typ=OxmlElement('w:type'); typ.set(qn('w:val'),'nextPage')
        sectpr.insert(0,typ)

def section_break_at(paragraph_index):
    p=paragraph_index if hasattr(paragraph_index,'_p') else doc.paragraphs[paragraph_index]
    # This paragraph already marks the end of a cover page. Replace its manual page break
    # with a section break so the page frame does not continue into the body.
    for br in list(p._p.xpath('.//w:br[@w:type="page"]')): br.getparent().remove(br)
    ppr=p._p.get_or_add_pPr()
    old=ppr.find(qn('w:sectPr'))
    if old is not None: ppr.remove(old)
    sectpr=deepcopy(doc.sections[-1]._sectPr)
    border_for_section(sectpr)
    ppr.append(sectpr)

# Keep the existing two-page cover content, and match the sample's centered university mark.
cover1=doc.paragraphs[1]; cover2=doc.paragraphs[6]
coverinfo1=doc.paragraphs[2]; coverinfo2=doc.paragraphs[7]
coverbreak1=doc.paragraphs[4]; coverbreak2=doc.paragraphs[9]
for i in (0,5):
    p=doc.paragraphs[i]
    for r in p.runs:
        if '-----------------***-----------------' in r.text:
            r.text=r.text.replace('-----------------***-----------------','')

# Match the sample's title hierarchy while retaining the exact project title wording.
for p in (cover1,cover2):
    old=p.text
    lines=[x.strip() for x in old.splitlines() if x.strip()]
    project=next((x for x in lines if 'PEOPLEINSIGHT AI' in x.upper()),'Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI')
    if project.isupper(): project='Phát triển hệ thống quản lý nhân sự doanh nghiệp tích hợp trí tuệ nhân tạo PeopleInsight AI'
    p.clear(); p.alignment=WD_ALIGN_PARAGRAPH.CENTER
    pf=p.paragraph_format; pf.space_before=Pt(20); pf.space_after=Pt(6); pf.line_spacing=1.08
    for txt,size,bold,ul,breaks in [
        ('ĐỒ ÁN',15,False,False,1),
        ('TỐT NGHIỆP ĐẠI HỌC',18,True,False,2),
        ('ĐỀ TÀI',12,True,True,1),
        (project,14,True,False,1),
        ('Ngành: Công nghệ thông tin',12,False,False,0),
    ]:
        r=p.add_run(txt); set_run_font(r,size,bold,False,ul)
        if breaks: r.add_break()
        if breaks==2: r.add_break()

# Insert the institution logo after the college heading on both cover sheets.
insert_logo_before(cover1)
insert_logo_before(cover2)

# Align the cover metadata as in the sample's two-column label/value block.
for p in (coverinfo1,coverinfo2):
    lines=[line for line in p.text.splitlines() if line.strip() and not line.strip().startswith('Ngành:')]
    p.clear()
    r=p.add_run('\n'.join(lines))
    set_run_font(r,13)
    p.alignment=WD_ALIGN_PARAGRAPH.LEFT
    pf=p.paragraph_format; pf.left_indent=Inches(1.0); pf.space_before=Pt(12); pf.space_after=Pt(10); pf.line_spacing=1.5
    pf.tab_stops.add_tab_stop(Inches(2.0),WD_TAB_ALIGNMENT.LEFT)
    p.runs[0].text=re.sub(r':[ ]{2,}', ':\t', p.runs[0].text)

# Restore the same formal cover page structure: two framed cover sheets, no frame on body pages.
section_break_at(coverbreak1)
section_break_at(coverbreak2)

# Standardize report typography to the sample: Times New Roman and black text.
for style in doc.styles:
    if getattr(style,'font',None) is not None:
        style.font.name='Times New Roman'
        style.font.color.rgb=BLACK
        try: style._element.rPr.rFonts.set(qn('w:eastAsia'),'Times New Roman')
        except Exception: pass
for p in doc.paragraphs:
    for r in p.runs: set_run_font(r)
for table in doc.tables:
    for row in table.rows:
        for cell in row.cells:
            cell.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
            for p in cell.paragraphs:
                for r in p.runs: set_run_font(r)

# Use the sample's light blue table headings, with black text and restrained borders.
for table in doc.tables:
    for cell in table.rows[0].cells:
        tcpr=cell._tc.get_or_add_tcPr()
        shd=tcpr.find(qn('w:shd'))
        if shd is not None and shd.get(qn('w:fill')) in ('1F497D','102C57'):
            shd.set(qn('w:fill'),'D9EAF7')
            for p in cell.paragraphs:
                for r in p.runs:
                    set_run_font(r,bold=True)
    tblpr=table._tbl.tblPr
    borders=tblpr.find(qn('w:tblBorders'))
    if borders is None:
        borders=OxmlElement('w:tblBorders'); tblpr.append(borders)
    for side in ('top','left','bottom','right','insideH','insideV'):
        edge=borders.find(qn(f'w:{side}'))
        if edge is None: edge=OxmlElement(f'w:{side}'); borders.append(edge)
        edge.set(qn('w:val'),'single'); edge.set(qn('w:sz'),'4')
        edge.set(qn('w:space'),'0'); edge.set(qn('w:color'),'A6A6A6')

# Keep all existing page-size/margin settings and page-numbering fields.
doc.save(OUT)
check=Document(OUT)
print(f'Saved {OUT}: sections={len(check.sections)}, paragraphs={len(check.paragraphs)}, tables={len(check.tables)}, images={len(check.inline_shapes)}')
for i,s in enumerate(check.sections):
    has=s._sectPr.find(qn('w:pgBorders')) is not None
    print('section',i,'framed',has,'size',round(s.page_width.inches,2),'x',round(s.page_height.inches,2))
