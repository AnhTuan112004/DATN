import pymupdf as fitz,glob,re
from PIL import Image,ImageDraw
d=fitz.open(glob.glob('231*RaSoat.pdf')[0]);print(len(d))
sheet=Image.new('RGB',(1200,180*((len(d)+9)//10)),'white')
for i,p in enumerate(d):
 s=p.get_text().strip();a=s.splitlines()
 if i>11 and (len(s)<70 or re.search('Error!|Bookmark|CHƯƠNG [1234]|^Hình |^Bảng |^3.4 |^4.3 |^MỞ ĐẦU|KẾT LUẬN',s)):print(i+1,len(s),s[:35].replace('\n',' '),s[-8:].replace('\n',' '))
 if i in [5,6,7,8,9,10,11,12]: print(i+1,' '.join(x for x in a if re.search('CHƯƠNG|Hình 3.5|Bảng 4|Hình 4.7',x))[:200])
 z=p.get_pixmap(matrix=fitz.Matrix(.19,.19));x=i%10*120;y=i//10*180;sheet.paste(Image.frombytes('RGB',(z.width,z.height),z.samples),(x,y+12));ImageDraw.Draw(sheet).text((x,y),str(i+1),fill='black')
sheet.save('tmp/overview20.jpg')

