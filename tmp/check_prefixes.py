import zipfile,re
z=zipfile.ZipFile('tmp/report-PL05-matched.docx')
for n in z.namelist():
 if n.endswith(('.xml','.rels')):
  s=z.read(n).decode('utf8',errors='ignore')
  if 'ns0:' in s:print(n,re.findall(r'xmlns:ns\d+="[^"]+"',s[:2000])[:10],re.search(r'ns\d+:Ignorable="([^"]*)"',s).group(1) if re.search(r'ns\d+:Ignorable="([^"]*)"',s) else '')
