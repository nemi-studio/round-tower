from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,shutil,math
W=Path('work/visual-remediation');O=Path('outputs/visual-remediation');O.mkdir(exist_ok=True);A=W/'after/1';B=W/'before';r=json.load(open(W/'new-path.json'));T=r['duration'];paper=(247,245,239);ink=(39,40,36);font='/System/Library/Fonts/Helvetica.ttc';F=lambda s:ImageFont.truetype(font,s)
def frame(root,t):
 p=root/f'native-{t}.png'
 if not p.exists():p=root/f't{round(t):04d}.jpg'
 if not p.exists():p=root/f'native-{float(t)}.png'
 return Image.open(p).convert('RGB')
def pair(name,title,old,new,note='Same camera framing; native 1920 × 1080 source.'):
 out=Image.new('RGB',(1968,1220),paper);d=ImageDraw.Draw(out);d.text((24,18),'NEMI  /  RESEARCH 003',font=F(18),fill=ink);d.text((24,52),title,font=F(30),fill=ink)
 for i,(root,t,label)in enumerate([(B,old,'BEFORE'),(A,new,'CORRECTED')]):
  x=24+i*972;im=frame(root,t);im.thumbnail((948,534));out.paste(im,(x,144));d.text((x,111),f'{label}  /  t={t:.3f} s',font=F(21),fill=ink)
  crop=frame(root,t).crop((480,320,1440,800));out.paste(crop,(x,708));
 d.text((24,684),'1:1 centre crop, identical pixel rectangle',font=F(16),fill=ink);d.text((24,1197),note,font=F(15),fill=ink);out.save(O/(name+'.jpg'),quality=94,subsampling=0)
 return {'image':name+'.jpg','title':title,'before':old,'after':new,'note':note}
rows=[]
for a in[('D01','Tower arch resolution',15,15),('D02','Long Hall floor / base / parapet cleanup',143.5772,143.5772),('D03','Long Hall feature wall',194,194),('D04','Room 2 → Room 3 threshold',230,230),('D05','Stepped Hall feature wall',365.9904,365.9904),('D06','Stepped Hall floor / module cleanup',310,310),('D07','Obstructing crossing columns removed',278,278),('D08','Stair removal and open gallery arrival',390,396),('D09','Rebuilt radial approach',495,523),('D10','Surface and edge integrity',43,43)]:
 args=list(a);note='Same camera framing; native 1920 × 1080 source.' if a[2]<380.471 else'Return route rebuilt: labelled equivalent spatial beats, not identical framing.';rows.append(pair(*args,note=note))
# Native arch crop shows the actual raster resolution without rescaling.
out=Image.new('RGB',(1680,1200),paper);d=ImageDraw.Draw(out);d.text((24,24),'TOWER ARCHES  /  NATIVE 1:1 CROPS',font=F(27),fill=ink)
for i,(root,label)in enumerate([(B,'REJECTED CANDIDATE'),(A,'CORRECTED · 1.00'),(W/'after/.85','CORRECTED · 0.85')]):
 if not root.exists():root=W/'after/0.85'
 d.text((24+552*i,84),label,font=F(19),fill=ink);out.paste(frame(root,15).crop((0,120,540,660)),(24+552*i,120));out.paste(frame(root,43).crop((690,110,1230,590)),(24+552*i,696))
out.save(O/'arch-resolution-native.png')
# Quality comparison at fixed display size.
out=Image.new('RGB',(1872,1410),paper);d=ImageDraw.Draw(out);d.text((24,24),'NATIVE DETAIL AT FIXED 1920 × 1080 PRESENTATION',font=F(27),fill=ink)
for i,(q,root)in enumerate([(1,A),(.85,W/'after/0.85'),(.8,W/'after/0.8')]):
 d.text((24+616*i,83),f'LIVE TIER {q:.2f}',font=F(22),fill=ink)
 for j,(t,crop)in enumerate([(15,(0,170,600,570)),(43,(640,400,1240,800)),(310,(640,540,1240,940))]):out.paste(frame(root,t).crop(crop),(24+616*i,120+j*424))
out.save(O/'quality-native-crops.png')
# One full-loop equal-size contact sheet, plus complete old/new seam beats.
times=[0,15,30,43,60,76,90,99,110,130,144,164,184,194,207,220,230,240,250,255,260,278,295,310,330,350,366,380,396,408,420,429,440,447,460,470,480,490,498,509,518,528,535,543,552,T-5,T-1/60,T]
out=Image.new('RGB',(2520,2232),paper);d=ImageDraw.Draw(out);d.text((24,22),f'NEMI  /  RESEARCH 003   ·   DRAMATIC DIRECTIONAL   ·   {int(T//60)}:{T%60:05.2f}',font=F(28),fill=ink)
for i,t in enumerate(times):
 x=24+i%6*416;y=80+i//6*264;im=frame(A,t);im.thumbnail((400,225));out.paste(im,(x,y));d.text((x,y+232),f'{int(t//60):02d}:{t%60:05.2f}   /   {t:.2f} s',font=F(18),fill=ink)
out.save(O/'full-loop-contact.jpg',quality=95,subsampling=0)
pairs=[(380,380,'Stepped Hall departure'),(390,396,'Open gallery arrival'),(420,457,'Untravelled architecture'),(450,480,'Descending gallery'),(480,509,'Radial threshold'),(495,528,'Tower reveal'),(511,543,'Shared overlap'),(518.4,T-1/60,'Immediately before J')]
out=Image.new('RGB',(1968,80+len(pairs)*598),paper);d=ImageDraw.Draw(out);d.text((24,20),'OLD / NEW RETURN   ·   Spatial beats, camera path differs',font=F(28),fill=ink)
for i,(old,new,label)in enumerate(pairs):
 y=80+i*598
 for j,(root,t,prefix)in enumerate([(B,old,'BEFORE'),(A,new,'CORRECTED')]):
  x=24+j*972;d.text((x,y),f'{prefix} · {t:.2f} s · {label}',font=F(20),fill=ink);im=frame(root,t);im.thumbnail((948,534));out.paste(im,(x,y+36))
out.save(O/'complete-seam-comparison.jpg',quality=94,subsampling=0)
for t in[0,15,43,143.5772,365.9904,450,523]:frame(A,t).save(O/f'plate-{t}.png')
json.dump(rows,open(O/'comparisons.json','w'),indent=2);shutil.copyfile(W/'defect-map-final.json',O/'defect-map.json');shutil.copyfile(W/'regression-manifest-final.json',O/'regression-capture-manifest.json')
print('COMPOSED',len(rows),'defects; contact and complete seam comparison')
