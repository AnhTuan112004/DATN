from pathlib import Path
import re, zipfile, xml.etree.ElementTree as ET

SRC = Path('docs/HUONG_DAN_HE_THONG_VA_BAN_DO_CODE.md')
OUT = Path('docs/HUONG_DAN_HE_THONG_PEOPLEINSIGHT_AI.docx')
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG = 'http://schemas.openxmlformats.org/package/2006/relationships'
CT = 'http://schemas.openxmlformats.org/package/2006/content-types'
EP = 'http://schemas.openxmlformats.org/officeDocument/2006/extended-properties'
DC = 'http://purl.org/dc/elements/1.1/'
for prefix, uri in [('w', W), ('r', R), ('rel', PKG), ('ct', CT), ('ep', EP), ('dc', DC)]:
    ET.register_namespace(prefix, uri)
q = lambda tag: f'{{{W}}}{tag}'
source = SRC.read_text(encoding='utf-8-sig').splitlines()
document = ET.Element(q('document'))
body = ET.SubElement(document, q('body'))

def run(p, text, bold=False, code=False, size=None, color=None):
    r = ET.SubElement(p, q('r'))
    if bold or code or size or color:
        rp = ET.SubElement(r, q('rPr'))
        if code:
            fonts = ET.SubElement(rp, q('rFonts'))
            for face in ('ascii', 'hAnsi', 'eastAsia'): fonts.set(q(face), 'Consolas')
            ET.SubElement(rp, q('color')).set(q('val'), '1F4E79')
            shd = ET.SubElement(rp, q('shd')); shd.set(q('val'), 'clear'); shd.set(q('fill'), 'EAF1F8')
        if bold: ET.SubElement(rp, q('b'))
        if size:
            ET.SubElement(rp, q('sz')).set(q('val'), str(size))
            ET.SubElement(rp, q('szCs')).set(q('val'), str(size))
        if color and not code: ET.SubElement(rp, q('color')).set(q('val'), color)
    t = ET.SubElement(r, q('t'))
    if text[:1].isspace() or text[-1:].isspace(): t.set('{http://www.w3.org/XML/1998/namespace}space', 'preserve')
    t.text = text

def inline(p, text):
    pattern = re.compile(r'(\*\*.+?\*\*|`[^`]+`|\*[^*]+\*)')
    pos = 0
    for m in pattern.finditer(text):
        if m.start() > pos: run(p, text[pos:m.start()])
        token = m.group()
        if token.startswith('**'): run(p, token[2:-2], bold=True)
        elif token.startswith('`'): run(p, token[1:-1], code=True, size=19)
        else: run(p, token[1:-1])
        pos = m.end()
    if pos < len(text): run(p, text[pos:])

def paragraph(text='', style='Normal', align=None):
    p = ET.SubElement(body, q('p'))
    pp = ET.SubElement(p, q('pPr'))
    ET.SubElement(pp, q('pStyle')).set(q('val'), style)
    if align: ET.SubElement(pp, q('jc')).set(q('val'), align)
    if text: inline(p, text)
    return p

def table(rows):
    tbl = ET.SubElement(body, q('tbl'))
    props = ET.SubElement(tbl, q('tblPr'))
    borders = ET.SubElement(props, q('tblBorders'))
    for side in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        b = ET.SubElement(borders, q(side)); b.set(q('val'), 'single'); b.set(q('sz'), '4'); b.set(q('color'), 'B7C9D6')
    ET.SubElement(props, q('tblLayout')).set(q('type'), 'autofit')
    grid = ET.SubElement(tbl, q('tblGrid'))
    column_count = max(len(row) for row in rows)
    for _ in range(column_count): ET.SubElement(grid, q('gridCol')).set(q('w'), str(9496 // column_count))
    for row_index, cells in enumerate(rows):
        tr = ET.SubElement(tbl, q('tr'))
        ET.SubElement(ET.SubElement(tr, q('trPr')), q('cantSplit'))
        for cell in cells:
            tc = ET.SubElement(tr, q('tc'))
            tcp = ET.SubElement(tc, q('tcPr'))
            if row_index == 0:
                shade = ET.SubElement(tcp, q('shd')); shade.set(q('val'), 'clear'); shade.set(q('fill'), 'DDEBF7')
            p = ET.SubElement(tc, q('p'))
            ET.SubElement(ET.SubElement(p, q('pPr')), q('pStyle')).set(q('val'), 'TableText')
            inline(p, cell.strip())

# Trang đầu
paragraph('HƯỚNG DẪN HỆ THỐNG', 'Title', 'center')
paragraph('PEOPLEINSIGHT AI', 'Subtitle', 'center')
paragraph('Chức năng • Luồng xử lý • Vị trí mã nguồn • Nơi lưu dữ liệu', 'Subtitle', 'center')
paragraph('Bản hướng dẫn được đối chiếu với mã nguồn ngày 20/12/2026.', 'Normal', 'center')
paragraph('Dùng Navigation Pane trong Word để chuyển nhanh giữa các chương. Đường dẫn mã nguồn có số dòng để tra cứu trong VS Code.', 'Normal', 'center')
paragraph('Nội dung chính', 'Heading1')
for item in ['Cách đọc luồng chức năng', 'Bức tranh dữ liệu: lưu ở đâu?', 'Đăng nhập, quên mật khẩu, bảo mật và quyền', 'Hồ sơ, tổ chức và thao tác CRUD', 'Chấm công: kiosk khuôn mặt, GPS, QR và sửa giải trình', 'Đơn nghỉ, OT, WFH và phê duyệt', 'Tính lương, thuế, bảng lương và khóa kỳ', 'Tuyển dụng, CV, phỏng vấn và Candidate Portal', 'AI HR, đọc tài liệu, chính sách và thông báo', 'Dự báo nghỉ việc và biểu đồ', 'Những điểm tài liệu/kế hoạch cũ cần tránh nói quá', 'Cách tự tìm đúng vị trí trong VS Code']:
    paragraph(item, 'ListBullet')

# Chuyển phần nội dung Markdown sang tiêu đề Word, đoạn văn và bảng.
idx = next((i for i, line in enumerate(source) if line.startswith('## Cách đọc sơ đồ chức năng')), len(source))
while idx < len(source):
    line = source[idx].strip()
    if not line:
        idx += 1; continue
    if line.startswith('|'):
        rows = []
        while idx < len(source) and source[idx].strip().startswith('|'):
            cells = [x.strip() for x in source[idx].strip().strip('|').split('|')]
            if not all(re.fullmatch(r':?-{2,}:?', x.replace(' ', '')) for x in cells): rows.append(cells)
            idx += 1
        if rows: table(rows)
        continue
    if line.startswith('## '): paragraph(line[3:].strip(), 'Heading1'); idx += 1; continue
    if line.startswith('### '): paragraph(line[4:].strip(), 'Heading2'); idx += 1; continue
    if line.startswith('# '): idx += 1; continue
    if line.startswith('> '): paragraph(line[2:].strip(), 'Callout'); idx += 1; continue
    if line.startswith('- '): paragraph(line[2:].strip(), 'ListBullet'); idx += 1; continue
    if re.match(r'^\d+\.\s+', line): paragraph(re.sub(r'^\d+\.\s+', '', line), 'ListNumber'); idx += 1; continue
    parts = [line]; idx += 1
    while idx < len(source):
        nxt = source[idx].strip()
        if not nxt or nxt.startswith(('#', '|', '> ', '- ')) or re.match(r'^\d+\.\s+', nxt): break
        parts.append(nxt); idx += 1
    paragraph(' '.join(parts))

sect = ET.SubElement(body, q('sectPr'))
size = ET.SubElement(sect, q('pgSz')); size.set(q('w'), '11906'); size.set(q('h'), '16838')
margins = ET.SubElement(sect, q('pgMar'))
for key, value in [('top','1134'),('right','1134'),('bottom','1134'),('left','1276'),('header','567'),('footer','567'),('gutter','0')]: margins.set(q(key), value)

styles = ET.Element(q('styles'))
def add_style(style_id, name, base='Normal', points=22, bold=False, color=None, after=200, outline=None):
    s = ET.SubElement(styles, q('style')); s.set(q('type'), 'paragraph'); s.set(q('styleId'), style_id)
    ET.SubElement(s, q('name')).set(q('val'), name)
    if base: ET.SubElement(s, q('basedOn')).set(q('val'), base)
    pp = ET.SubElement(s, q('pPr')); spacing = ET.SubElement(pp, q('spacing')); spacing.set(q('after'), str(after)); spacing.set(q('line'), '300'); spacing.set(q('lineRule'), 'auto')
    if outline is not None: ET.SubElement(pp, q('outlineLvl')).set(q('val'), str(outline))
    rp = ET.SubElement(s, q('rPr')); fonts = ET.SubElement(rp, q('rFonts'))
    for face in ('ascii','hAnsi','eastAsia','cs'): fonts.set(q(face), 'Times New Roman')
    ET.SubElement(rp, q('sz')).set(q('val'), str(points)); ET.SubElement(rp, q('szCs')).set(q('val'), str(points))
    if bold: ET.SubElement(rp, q('b'))
    if color: ET.SubElement(rp, q('color')).set(q('val'), color)
add_style('Normal','Normal',None,22,after=220)
add_style('Title','Title','Normal',40,True,'17365D',180)
add_style('Subtitle','Subtitle','Normal',26,True,'4472C4',180)
add_style('Heading1','heading 1','Normal',30,True,'17365D',260,0)
add_style('Heading2','heading 2','Normal',25,True,'2F5597',200,1)
add_style('ListBullet','List Bullet','Normal',21,after=100)
add_style('ListNumber','List Number','Normal',21,after=100)
add_style('TableText','Table Text','Normal',19,after=50)
add_style('Callout','Callout','Normal',21,False,'7F6000',180)

# WordprocessingML requires run properties in a fixed sequence, regardless of
# which visual options (bold, size, code font, colour) were requested above.
rpr_order = 'rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath rPrChange'.split()
ranks = {name: position for position, name in enumerate(rpr_order)}
for run_properties in list(document.iter(q('rPr'))) + list(styles.iter(q('rPr'))):
    children = list(run_properties)
    children.sort(key=lambda child: ranks.get(child.tag.rsplit('}', 1)[-1], len(ranks)))
    for child in list(run_properties): run_properties.remove(child)
    for child in children: run_properties.append(child)

settings = ET.Element(q('settings'))
relationships = ET.Element(f'{{{PKG}}}Relationships')
rel = ET.SubElement(relationships, f'{{{PKG}}}Relationship'); rel.set('Id','rId1'); rel.set('Type',R+'/officeDocument'); rel.set('Target','word/document.xml')
doc_rels = ET.Element(f'{{{PKG}}}Relationships')
for rid, typ, target in [('rIdStyles','styles','styles.xml'),('rIdSettings','settings','settings.xml')]:
    rel = ET.SubElement(doc_rels, f'{{{PKG}}}Relationship'); rel.set('Id',rid); rel.set('Type',R+'/'+typ); rel.set('Target',target)
content_types = ET.Element(f'{{{CT}}}Types')
for ext, typ in [('rels','application/vnd.openxmlformats-package.relationships+xml'),('xml','application/xml')]:
    e = ET.SubElement(content_types, f'{{{CT}}}Default'); e.set('Extension',ext); e.set('ContentType',typ)
for part, typ in [('/word/document.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'),('/word/styles.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml'),('/word/settings.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml'),('/docProps/core.xml','application/vnd.openxmlformats-package.core-properties+xml'),('/docProps/app.xml','application/vnd.openxmlformats-officedocument.extended-properties+xml')]:
    e = ET.SubElement(content_types, f'{{{CT}}}Override'); e.set('PartName',part); e.set('ContentType',typ)
core = ET.Element('{http://schemas.openxmlformats.org/package/2006/metadata/core-properties}coreProperties')
ET.SubElement(core, f'{{{DC}}}title').text = 'Hướng dẫn hệ thống PeopleInsight AI'
ET.SubElement(core, f'{{{DC}}}subject').text = 'Chức năng, luồng xử lý, vị trí mã nguồn và lưu trữ dữ liệu'
ET.SubElement(core, f'{{{DC}}}creator').text = 'OpenAI'
app = ET.Element(f'{{{EP}}}Properties'); ET.SubElement(app, f'{{{EP}}}Application').text = 'Microsoft Word'
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    ET.register_namespace('', CT)
    z.writestr('[Content_Types].xml', ET.tostring(content_types, encoding='UTF-8', xml_declaration=True))
    ET.register_namespace('', PKG)
    z.writestr('_rels/.rels', ET.tostring(relationships, encoding='UTF-8', xml_declaration=True))
    z.writestr('word/_rels/document.xml.rels', ET.tostring(doc_rels, encoding='UTF-8', xml_declaration=True))
    ET.register_namespace('w', W)
    for name, element in [('word/document.xml',document),('word/styles.xml',styles),('word/settings.xml',settings)]:
        z.writestr(name, ET.tostring(element, encoding='UTF-8', xml_declaration=True))
    z.writestr('docProps/core.xml', ET.tostring(core, encoding='UTF-8', xml_declaration=True))
    z.writestr('docProps/app.xml', ET.tostring(app, encoding='UTF-8', xml_declaration=True))
print(f'Created {OUT}: {OUT.stat().st_size} bytes; headings={len(body.findall(q("p")))} paragraphs; tables={len(body.findall(q("tbl")))}')
