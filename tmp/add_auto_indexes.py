import sys,re,zipfile,hashlib,os
from pathlib import Path
sys.path.insert(0,'tmp/pydeps')
from docx import Document
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import RGBColor,Pt
SRC=Path(r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_KhoiPhuc.docx')
OUT=Path('tmp/report-fields-fixed.docx')
d=Document(SRC)

def add_complex_field(p,instruction,result=' '):
    begin_run=OxmlElement('w:r'); begin=OxmlElement('w:fldChar');begin.set(qn('w:fldCharType'),'begin');begin_run.append(begin);p._p.append(begin_run)
    instr_run=OxmlElement('w:r');instr=OxmlElement('w:instrText');instr.set(qn('xml:space'),'preserve');instr.text=instruction;instr_run.append(instr);p._p.append(instr_run)
    sep_run=OxmlElement('w:r');sep=OxmlElement('w:fldChar');sep.set(qn('w:fldCharType'),'separate');sep_run.append(sep);p._p.append(sep_run)
    result_run=OxmlElement('w:r');t=OxmlElement('w:t');t.text=result;result_run.append(t);p._p.append(result_run)
    end_run=OxmlElement('w:r');end=OxmlElement('w:fldChar');end.set(qn('w:fldCharType'),'end');end_run.append(end);p._p.append(end_run)

def add_hidden_tc(p,record,letter):
    begin_run=OxmlElement('w:r');begin=OxmlElement('w:fldChar');begin.set(qn('w:fldCharType'),'begin');begin_run.append(begin);p._p.append(begin_run)
    instr_run=OxmlElement('w:r');instr=OxmlElement('w:instrText');instr.set(qn('xml:space'),'preserve');instr.text=f' TC "{record.replace(chr(34),chr(39))}" \\f {letter} \\l 1 ';instr_run.append(instr);p._p.append(instr_run)
    sep_run=OxmlElement('w:r');sep=OxmlElement('w:fldChar');sep.set(qn('w:fldCharType'),'separate');sep_run.append(sep);p._p.append(sep_run)
    hidden_run=OxmlElement('w:r');rpr=OxmlElement('w:rPr');vanish=OxmlElement('w:vanish');rpr.append(vanish);hidden_run.append(rpr);t=OxmlElement('w:t');t.text=record;hidden_run.append(t);p._p.append(hidden_run)
    end_run=OxmlElement('w:r');end=OxmlElement('w:fldChar');end.set(qn('w:fldCharType'),'end');end_run.append(end);p._p.append(end_run)

def field_slot(title):
    ps=d.paragraphs
    idx=next(i for i,p in enumerate(ps) if p.text.strip()==title)
    for q in ps[idx+1:]:
        if q.text.strip() and q.text.strip().startswith('DANH MỤC'): break
        if not q.text.strip() and not q._p.xpath('.//w:br') and not q._p.xpath('.//w:fldChar'):
            return q
    raise RuntimeError('No empty field slot after '+title)

add_complex_field(field_slot('MỤC LỤC'),' TOC \\o "1-3" \\h \\z \\u ')
add_complex_field(field_slot('DANH MỤC BẢNG BIỂU'),' TOC \\f B \\h \\z ')
add_complex_field(field_slot('DANH MỤC HÌNH ẢNH'),' TOC \\f H \\h \\z ')
entries=0
for p in d.paragraphs:
    t=p.text.strip()
    m=re.match(r'^(Bảng|Hình)\s+(\d+(?:\.\d+)+)\.?\s*(.*)$',t,re.I)
    if not m: continue
    letter='B' if m.group(1).lower()=='bảng' else 'H'
    caption=f'{m.group(1)} {m.group(2)}. {m.group(3)}'.strip()
    add_hidden_tc(p,caption,letter);entries+=1
# Recalculate the fields when Word opens the document.
upd=d.settings.element.find(qn('w:updateFields'))
if upd is None:upd=OxmlElement('w:updateFields');d.settings.element.append(upd)
upd.set(qn('w:val'),'true')
d.save(OUT)
# Keep standard namespace prefixes in document.xml so Office's mc:Ignorable declaration remains valid.
with zipfile.ZipFile(OUT,'r') as z: files={n:z.read(n) for n in z.namelist()}
s=files['word/document.xml'].decode('utf-8')
for old,new in [('ns0','w'),('ns1','mc'),('ns2','r'),('ns3','wp'),('ns4','a'),('ns5','pic'),('ns6','m')]:
    s=s.replace(f'xmlns:{old}=',f'xmlns:{new}=').replace(f'{old}:',f'{new}:')
doc_start=s.find('<w:document')
root=s[doc_start:s.find('>',doc_start)]
extra=''
if 'xmlns:w14=' not in root:extra+=' xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"'
if 'xmlns:wp14=' not in root:extra+=' xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing"'
s=s.replace('xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"','xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'+extra,1)
files['word/document.xml']=s.encode('utf-8')
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED) as z:
    for n,b in files.items():z.writestr(n,b)
check=Document(OUT);xml=zipfile.ZipFile(OUT).read('word/document.xml').decode('utf-8')
print('output',OUT,'size',OUT.stat().st_size,'fields',xml.count('TOC'), 'tc_entries',entries,'nav_headings',sum(1 for p in check.paragraphs if p.style.style_id in ('Heading1','Heading2','Heading3')),'zip',zipfile.ZipFile(OUT).testzip(),'sha256',hashlib.sha256(OUT.read_bytes()).hexdigest())
