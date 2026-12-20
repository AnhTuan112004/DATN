import sys,glob,re
sys.path[:0]=['tmp/reviewlibs','tmp/reviewpdf']
import pymupdf as pdf
from PIL import Image
for i,path in enumerate([glob.glob('*DOI_CHIEU*.pdf')[0],glob.glob('docs/HUONG_DAN_HE_THONG_PEOPLEINSIGHT_AI.pdf')[0]]):
 d=pdf.open(path)
 sheet=Image.new('RGB',(1000,145*((len(d)+9)//10)),'#aaaaaa')
 for j,page in enumerate(d):
  text=page.get_text()
  if len(text.strip())<20 or re.search('Error!|Reference source not found|Bookmark not defined|chính sáchh',text):print('check',i,j+1,text[:30])
  if re.search('Hình 2.7|Bảng 2.3',text):print(j+1,[x[:80] for x in text.splitlines() if re.search('Hình 2.7|Bảng 2.3',x)])
  pix=page.get_pixmap(matrix=pdf.Matrix(.163,.163))
  sheet.paste(Image.frombytes('RGB',(pix.width,pix.height),pix.samples),(100*(j%10),145*(j//10)))
  if j==0:page.get_pixmap(matrix=pdf.Matrix(.75,.75)).save('tmp/cover%d.png'%i)
 sheet.save('tmp/sheet%d.jpg'%i)
