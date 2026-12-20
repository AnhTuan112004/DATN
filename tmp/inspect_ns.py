import zipfile,re
f=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_KhoiPhuc.docx';z=zipfile.ZipFile(f)
for n in z.namelist():
 if n.endswith(('.xml','.rels')):
  s=z.read(n).decode('utf8',errors='ignore')
  if 'ns0:' in s:
   m=re.search(r'<([^ >]+)[^>]*>',s)
   ns=re.findall(r'xmlns:(ns\d+)="([^"]+)"',s[:8000])
   ign=re.findall(r'(?:ns\d+|mc):Ignorable="([^"]+)"',s)
   if ns or ign: print(n,ns[:12],ign)
