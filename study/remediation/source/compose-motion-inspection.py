from pathlib import Path
import subprocess,json
from PIL import Image,ImageDraw,ImageFont
W=Path('work/visual-remediation');O=W/'motion-inspection';O.mkdir(exist_ok=True);font='/System/Library/Fonts/Helvetica.ttc';F=lambda s:ImageFont.truetype(font,s)
rows=[]
for name in['tower-arches','tower-stair','hall-threshold','return-threshold','join-threshold','return','landing','overlap']:
 for q in['1','0.8']:
  source=W/'motion'/f'{name}-{q}.webm';d=O/(name+'-'+q);d.mkdir(exist_ok=True)
  subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-i',str(source),'-vf','fps=4','-frames:v','40',str(d/'frame-%03d.png')],check=True)
  frames=sorted(d.glob('frame-*.png'));sheet=Image.new('RGB',(1648,52+len(frames)//4*250+(250 if len(frames)%4 else 0)),(247,245,239));draw=ImageDraw.Draw(sheet);draw.text((12,13),name+' / quality '+q+' / four frames per second',font=F(22),fill=(39,40,36))
  for i,file in enumerate(frames):
   im=Image.open(file).convert('RGB');im.thumbnail((400,225));x=12+(i%4)*410;y=52+(i//4)*250;sheet.paste(im,(x,y));draw.text((x,y+229),f'+{i/4:.2f}s',font=F(15),fill=(39,40,36))
  out=O/(name+'-'+q+'.jpg');sheet.save(out,quality=95,subsampling=0);rows.append({'motion':str(source),'inspectionSheet':str(out),'samples':len(frames),'frequency':4})
json.dump(rows,open(O/'index.json','w'),indent=2);print('Motion inspection sheets',len(rows))
