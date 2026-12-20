import sys,glob
sys.path.insert(0,'tmp/reviewpdf')
import pymupdf as pdf
doc=pdf.open(glob.glob('*DOI_CHIEU*pdf')[0])
for i,p in enumerate(doc):
 t=p.get_text()
 if i<3 or 'Bảng 2.3.' in t or 'Hình 2.7.' in t or 'Hình 1.12.' in t:
  print(i+1,t[:30],t[-20:], [line[-16:] for line in t.splitlines() if 'Bảng 2.3.' in line or 'Hình 1.12.' in line])
 if i in [0,1]:p.get_pixmap(matrix=pdf.Matrix(.8,.8)).save('tmp/last%d.png'%i)
 if 'Error!' in t or 'chính sáchh' in t or 'chớp mắt theo thử thách' in t or 'Cát Tường' in t:print('CHECK',i+1)
