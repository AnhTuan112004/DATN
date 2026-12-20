import zipfile
x=zipfile.ZipFile('tmp/report-PL05-matched.docx').read('word/document.xml').decode('utf8')
print(x[:800])
