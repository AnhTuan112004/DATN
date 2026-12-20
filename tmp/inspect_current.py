import glob,zipfile,xml.etree.ElementTree as E,sys,re,pathlib
sys.path.insert(0,'tmp/reviewlibs')
files=[glob.glob('*BAN_NOP.docx')[0],glob.glob('C:/Users/nguye/Downloads/PL05*1).docx')[0]]
w='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def read(f):
 z=zipfile.ZipFile(f)
 d=E.fromstring(z.read('word/document.xml'))
 return z,d,d.find(w+'body').findall(w+'p')
def txt(p):return ''.join(i.text or '' for i in p.iter(w+'t'))
from PIL import Image,ImageDraw
import io,docx
for j,f in enumerate(files):
 z,d,p=read(f)
 imgs=[i for i in z.namelist() if i.startswith('word/media/')]
 board=Image.new('RGB',(1080,145*((len(imgs)+3)//4)),'white')
 for k,i in enumerate(imgs):
  try:
   a=Image.open(io.BytesIO(z.read(i)));a.thumbnail((264,125));x=k%4*270;y=k//4*145;board.paste(a,(x,y));ImageDraw.Draw(board).text((x,y+125),i.split('/')[-1],fill='black')
  except:print(i)
 board.save('tmp/board%d.jpg'%j)
 for i,a in enumerate(p):
  if re.search('chớp|thử thách|40 lượt|10 người|kinh nghiệm|giả mạo|AI ATS|chấm điểm|bảo mật tuyệt|chính sáchh|nhận diện khuôn|chống ảnh|FAR|FRR',txt(a),re.I) and not j:print(i,txt(a)[:105])
 for k,t in enumerate(d.iter(w+'tbl')):
  if not j:
   for a in t.iter(w+'p'):
    if re.search('chớp|thử thách|40 lượt|kinh nghiệm|giả mạo|MediaPipe|ATS|chấm điểm|200/200|liveness|100%',txt(a),re.I):print('T',k,txt(a)[:105])
 for i,a in enumerate(p):
  if txt(a).startswith(('Hình ','Bảng ')) and i>180:print(i,txt(a)[:8],a.find('.//'+w+'pStyle').get(w+'val') if a.find('.//'+w+'pStyle')!=None else '-',end=' ')
 print()
