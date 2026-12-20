import zipfile,re
p=r'C:\Users\nguye\Downloads\2310900113_K23CNT1_NguyenAnhTuan_BaoCaoDATN_MucLucTuDong.docx';x=zipfile.ZipFile(p).read('word/document.xml').decode('utf8');print('TC markers',x.count('TC '));print(re.findall(r'<w:instrText[^>]*>(.*?)</w:instrText>',x)[:8]);print('updateFields',b'updateFields' in zipfile.ZipFile(p).read('word/settings.xml'))
