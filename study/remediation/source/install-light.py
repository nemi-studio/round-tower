from pathlib import Path
import json,shutil,hashlib,sys
import numpy as np
from PIL import Image
W=Path('work/visual-remediation');L=W/'light';G=W/'geometry';records=json.load(open(G/'scene.json'))
for group in sys.argv[1:]:
 audit=json.load(open(L/(group+'-light.json')));current=next(r for r in records if r['id']==group);assert audit.get('geometryHashes',{}).get(group)==current['attributes']['position']['sha256'],'Lightmap is stale for '+group;assert audit.get('lighting',{}).get('selection')=='DRAMATIC DIRECTIONAL','Wrong lighting selection';assert audit['uvSha256']==hashlib.sha256((L/(group+'-uv.f32')).read_bytes()).hexdigest(),'Lightmap UVs changed after baking';assert json.load(open(L/(group+'-padding.json')))['ownedTexelsUnchanged'];source=L/(group+'-padded.png');image=Image.open(source).convert('L');a=np.array(image);assert a.max()>10;image.save(G/(group+'-radiance.webp'),lossless=True,method=6)
 assert np.array_equal(a,np.array(Image.open(G/(group+'-radiance.webp')).convert('L')))
 targets=[group]
 for r in records:
  if r['id']not in targets:continue
  f=r['id']+'-uv.f32';shutil.copyfile(L/f,G/f);b=(G/f).read_bytes();assert len(b)==r['vertices']*8;r['attributes']['aLightUV']={'size':2,'file':f,'sha256':hashlib.sha256(b).hexdigest()};r['light']=group+'-radiance.webp';r['lightHash']=hashlib.sha256((G/r['light']).read_bytes()).hexdigest();r['sampling']={'wrap':'clamp-to-edge','mipmaps':True,'min':'trilinear','maxLevel':2,'paddingPixels':8,'gutterDilation':True};r['lighting']='DRAMATIC DIRECTIONAL'
 print(group,'nonzero',float((a>0).mean()),'percentiles',np.percentile(a,[0,25,50,75,90,99,100]).tolist())
json.dump(records,open(G/'scene.json','w'),indent=2)
