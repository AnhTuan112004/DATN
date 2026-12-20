for p in d.paragraphs:
 if p.style.style_id not in ('Caption','Bng') or not re.match(r'^(Hình|Bảng) \d+\.\d+',p.text):continue
 value=p.text.strip();k='B' if value.startswith('Bảng') else 'H'
 p.clear();font(p.add_run(value),13,False,True)
 def field(typ):
  e=E('w:fldChar');e.set(qn('w:fldCharType'),typ);p.add_run()._r.append(e)
 field('begin')
 e=E('w:instrText');e.set(qn('xml:space'),'preserve');e.text=' TC "'+value.replace('"',"'")+'" \\f '+k+' \\l 1 ';p.add_run()._r.append(e)
 field('end')
print('TC',len([s for s in d._element.xpath('//w:instrText/text()') if ' TC ' in s]))

