import zipfile,re,os
for f in [r'C:\Users\nguye\Downloads\PL05 5.Mẫu_ĐATN_v2.0 (1).docx',r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN.K23.docx']:
 print('\n',os.path.basename(f))
 with zipfile.ZipFile(f) as z:
  for n in z.namelist():
   if re.match(r'word/(header|footer)\d+\.xml',n):
    s=z.read(n).decode('utf8'); print(n,'text',re.findall(r'<w:t[^>]*>(.*?)</w:t>',s),'instr',re.findall(r'<w:instrText[^>]*>(.*?)</w:instrText>',s))
