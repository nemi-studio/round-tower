from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,hashlib
W=Path('work/visual-remediation');S=W/'lighting-study';O=Path('outputs/visual-remediation');O.mkdir(exist_ok=True);paper=(247,245,239);ink=(40,40,36);quiet=(110,109,101);font='/System/Library/Fonts/Helvetica.ttc';F=lambda size:ImageFont.truetype(font,size)
canvas=Image.new('RGB',(2016,1872),paper);d=ImageDraw.Draw(canvas);d.text((32,27),'NEMI  /  RESEARCH 003',fill=ink,font=F(20));d.text((32,62),'Round Tower · Directional lighting',fill=ink,font=F(38));d.text((1660,33),'CONTROLLED STUDY',fill=quiet,font=F(18))
cols=['CURRENT','BALANCED DIRECTIONAL','DRAMATIC DIRECTIONAL'];views=json.load(open(W/'lighting-cameras.json'));labels=['Round Tower — dense crossing','Long Hall','Stepped Hall','Return — final threshold']
for col,label in enumerate(cols):d.text((32+col*656,133),label,fill=ink,font=F(20))
records=[]
for row,(view,label)in enumerate(zip(views,labels)):
 y=176+row*406;d.text((32,y),label,fill=ink,font=F(21));time=f"t = {view['time']:.2f} s";box=d.textbbox((0,0),time,font=F(17));d.text((1984-(box[2]-box[0]),y+2),time,fill=quiet,font=F(17))
 for col in range(3):
  path=S/(view['group']+'-'+str(col)+'.png');im=Image.open(path).convert('RGB');assert im.size==(1280,720);canvas.paste(im.resize((640,360),Image.Resampling.LANCZOS),(32+col*656,y+31));records.append({'view':view['group'],'column':cols[col],'source':str(path),'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
d.text((32,1815),'Identical geometry, framing, material and exposure. Static physical lighting; 1280 × 720 source plates.',fill=quiet,font=F(17));d.text((32,1841),'CURRENT uses the existing light setup on corrected geometry. The final full-scene bake awaits selection.',fill=quiet,font=F(17))
canvas.save(O/'lighting-comparison.png');canvas.resize((1008,936),Image.Resampling.LANCZOS).save(S/'sheet-review.png');json.dump(records,open(S/'sheet-sources.json','w'),indent=2);print(str(O/'lighting-comparison.png'))
