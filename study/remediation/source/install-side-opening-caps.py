from pathlib import Path
import json,numpy as np,hashlib,shutil
from PIL import Image,ImageDraw
from scipy.ndimage import maximum_filter
W=Path('work/visual-remediation');G=W/'geometry';records=json.load(open(G/'scene.json'));r=next(x for x in records if x['id']=='return');data={k:np.fromfile(G/a['file'],np.float32).reshape(-1,a['size'])for k,a in r['attributes'].items()};size=4096
assert not(W/'side-opening-repair.json').exists(),'Already applied'
mask=Image.new('1',(size,size));draw=ImageDraw.Draw(mask)
for tri in data['aLightUV'].reshape(-1,3,2):draw.polygon([tuple(p)for p in tri*size],fill=1)
reserved=maximum_filter(np.array(mask,dtype=np.uint8),size=17)>0;added={k:[]for k in data};charts=[]
for item in json.load(open(W/'side-opening-caps.json')):
 q=np.array(item['quad']);n=np.array(item['normal'])
 if np.dot(np.cross(q[1]-q[0],q[2]-q[0]),n)<0:q=q[[1,0,3,2]]
 cw=int(np.ceil(item['width']*26.85));ch=int(np.ceil(item['height']*26.85));rw=cw+16;rh=ch+16;integral=np.pad(reserved.astype(np.uint32).cumsum(0).cumsum(1),((1,0),(1,0)));found=None
 for yy in range(8,size-rh-8,4):
  xs=np.arange(8,size-rw-8,4);counts=integral[yy+rh,xs+rw]+integral[yy,xs]-integral[yy,xs+rw]-integral[yy+rh,xs];free=np.flatnonzero(counts==0)
  if len(free):found=(int(xs[free[0]]),yy);break
 assert found,'No safe free chart rectangle'
 ux,uy=found;reserved[uy:uy+rh,ux:ux+rw]=True;uv=np.array([[ux+8,uy+8],[ux+8+cw,uy+8],[ux+8+cw,uy+8+ch],[ux+8,uy+8+ch]],float)/size;ix=[0,1,2,0,2,3];added['position'].append(q[ix]);added['normal'].append(np.tile(n,(6,1)));added['aLightUV'].append(uv[ix]);charts.append({'distance':item['d'],'side':item['side'],'chartPixels':[ux+8,uy+8,cw,ch],'padding':8})
for k,v in data.items():
 a=np.concatenate([v,*added[k]]).astype(np.float32);raw=a.tobytes();(G/r['attributes'][k]['file']).write_bytes(raw);r['attributes'][k]['sha256']=hashlib.sha256(raw).hexdigest()
r['vertices']=len(a);shutil.copyfile(G/r['attributes']['aLightUV']['file'],W/'light/return-uv.f32');json.dump(records,open(G/'scene.json','w'),indent=2);json.dump({'correction':'Close exposed inner/outer wall thickness at both side-hall openings; retain opening size and distant architecture.','addedTriangles':8,'charts':charts},open(W/'side-opening-repair.json','w'),indent=2);print(charts)
