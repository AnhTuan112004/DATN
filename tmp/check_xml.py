import zipfile,xml.etree.ElementTree as E,re
z=zipfile.ZipFile('tmp/report-PL05-matched.docx');x=z.read('word/document.xml').decode('utf8')
print(x[:350]);print('MC ignorable=',re.search(r'mc:Ignorable="([^"]+)',x).group(1) if 'mc:Ignorable=' in x else 'none');print('zip',z.testzip())
for n in z.namelist():
 if n.endswith(('.xml','.rels')):E.fromstring(z.read(n))
print('all XML parses')
