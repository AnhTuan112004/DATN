import zipfile, xml.etree.ElementTree as ET, re, os
files=[r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']
ns={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
for f in files:
 print('\n===',os.path.basename(f),os.path.getsize(f))
 z=zipfile.ZipFile(f)
 for part in ['word/document.xml','word/styles.xml','word/settings.xml','word/numbering.xml']:
  if part in z.namelist():
   root=ET.fromstring(z.read(part))
   if part.endswith('document.xml'):
    body=root.find('w:body',ns); sects=body.findall('.//w:sectPr',ns)
    print('sections',len(sects),'paras',len(body.findall('.//w:p',ns)),'tables',len(body.findall('.//w:tbl',ns)),'pictures',len(body.findall('.//w:drawing',ns)))
    for i,s in enumerate(sects):
     pg=s.find('w:pgSz',ns); mar=s.find('w:pgMar',ns); print(' sect',i,'pgSz',pg.attrib if pg is not None else None,'margins',mar.attrib if mar is not None else None)
    ps=body.findall('w:p',ns)
    for i,p in enumerate(ps[:100]):
     t=''.join(x.text or '' for x in p.findall('.//w:t',ns)).strip().replace('\n',' ')
     if t:
      ppr=p.find('w:pPr',ns); sty=ppr.find('w:pStyle',ns) if ppr is not None else None
      rpr=ppr.find('w:rPr',ns) if ppr is not None else None
      jc=ppr.find('w:jc',ns) if ppr is not None else None
      sz=(rpr.find('w:sz',ns).get('{%s}val'%ns['w']) if rpr is not None and rpr.find('w:sz',ns) is not None else '')
      print(' p',i,'style',sty.get('{%s}val'%ns['w']) if sty is not None else '', 'sz',sz,'jc',jc.get('{%s}val'%ns['w']) if jc is not None else '',repr(t[:130]))
   elif part.endswith('styles.xml'):
    styles=root.findall('w:style',ns); print('styles',len(styles))
    for s in styles:
     id=s.get('{%s}styleId'%ns['w']); name=s.find('w:name',ns); r=s.find('w:rPr',ns); p=s.find('w:pPr',ns)
     if id and (id.startswith('Heading') or id in ('Normal','TOC1','TOC2','Title','Subtitle','Caption','TableNormal')):
      fonts=r.find('w:rFonts',ns) if r is not None else None; sz=r.find('w:sz',ns) if r is not None else None; col=r.find('w:color',ns) if r is not None else None
      sp=p.find('w:spacing',ns) if p is not None else None
      print(' style',id, 'name',name.attrib if name is not None else '', 'font',fonts.attrib if fonts is not None else '', 'sz',sz.attrib if sz is not None else '', 'color',col.attrib if col is not None else '', 'spacing',sp.attrib if sp is not None else '')
   elif part.endswith('settings.xml'):
    print('updateFields',[(x.tag.split('}')[-1],x.attrib) for x in root.findall('w:updateFields',ns)])
