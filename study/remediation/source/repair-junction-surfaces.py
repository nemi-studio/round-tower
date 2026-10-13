"""Restore doorway reveals and outward floor-edge normals found in final QA.
No route, massing, material, light source or existing chart placement changes.
"""
from pathlib import Path
import json,hashlib,shutil
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree
W=Path('work/visual-remediation');G=W/'geometry';L=W/'light';B=W/'pre-junction-repair'
assert not(W/'junction-surface-repair.json').exists(),'Already applied'
B.mkdir(exist_ok=True);records=json.load(open(G/'scene.json'));shutil.copyfile(G/'scene.json',B/'scene.json')
report=[]
def load(rec):return{k:np.fromfile(G/a['file'],np.float32).reshape(-1,a['size'])for k,a in rec['attributes'].items()}
def save(rec,data):
 for key,array in data.items():
  old=rec['attributes'][key];shutil.copyfile(G/old['file'],B/old['file']);raw=array.astype(np.float32).tobytes();(G/old['file']).write_bytes(raw);old['sha256']=hashlib.sha256(raw).hexdigest()
 rec['vertices']=len(data['position'])
 shutil.copyfile(G/rec['attributes']['aLightUV']['file'],L/(rec['id']+'-uv.f32'))
 for key in['light','lightHash','sampling','lighting']:rec.pop(key,None)
for group,doors in [('hall',[(-27,7,36,8.5),(27,7,36,8.5),(37.5,10,36,8.5)]),('stepped',[(-53.5,8,44,8),(43,7,44,9)])]:
 rec=next(r for r in records if r['id']==group);data=load(rec);size=8192
 # Reserve an eight-pixel halo around every old chart. New charts get their
 # own eight-pixel gutters and preserve every old UV coordinate verbatim.
 mask=Image.new('1',(size,size));draw=ImageDraw.Draw(mask)
 for tri in data['aLightUV'].reshape(-1,3,2):draw.polygon([tuple(p)for p in tri*size],fill=1)
 reserved=maximum_filter(np.array(mask,dtype=np.uint8),size=17)>0
 additions={k:[]for k in data};placements=[]
 for x,width,y,height in doors:
  rise=height-width/2
  for side in[-1,1]:
   # Left reveal faces into the opening (+X); right reveal faces -X.
   normal=np.array([-side,0,0],float);xx=220+x+side*width/2
   quad=np.array([[xx,100+y,-1.05],[xx,100+y,-.05],[xx,100+y+rise,-.05],[xx,100+y+rise,-1.05]],float)
   if np.dot(np.cross(quad[1]-quad[0],quad[2]-quad[0]),normal)<0:quad=quad[[1,0,3,2]]
   cw=5;ch=max(4,int(np.ceil(rise*4.8)));rw=cw+16;rh=ch+16
   integral=np.pad(reserved.astype(np.uint32).cumsum(0).cumsum(1),((1,0),(1,0)))
   found=None
   for yy in range(8,size-rh-8,4):
    xs=np.arange(8,size-rw-8,4);counts=integral[yy+rh,xs+rw]+integral[yy,xs]-integral[yy,xs+rw]-integral[yy+rh,xs]
    free=np.flatnonzero(counts==0)
    if len(free):found=(int(xs[free[0]]),yy);break
   assert found,'No safe free lightmap chart rectangle'
   ux,uy=found;reserved[uy:uy+rh,ux:ux+rw]=True
   uv=np.array([[ux+8,uy+8],[ux+8+cw,uy+8],[ux+8+cw,uy+8+ch],[ux+8,uy+8+ch]],float)/size
   indices=[0,1,2,0,2,3];additions['position'].append(quad[indices]);additions['normal'].append(np.tile(normal,(6,1)));additions['aLightUV'].append(uv[indices])
   placements.append({'doorCentre':x,'side':side,'chartPixels':[ux+8,uy+8,cw,ch],'texelsPerUnit':4.8,'padding':8})
 for key in data:data[key]=np.concatenate([data[key],*additions[key]]).astype(np.float32)
 save(rec,data);report.append({'group':group,'addedTriangles':len(doors)*4,'correction':'Restore the physical vertical door reveals lost when zero-width extruded arch legs cancelled adjoining wall faces in the planar union. Existing front/rear faces and all massing remain unchanged.','charts':placements})
rec=next(r for r in records if r['id']=='return');data=load(rec)
source=np.fromfile(G/'return-gallery-position.f32',np.float32).reshape(-1,3)
members=json.load(open(G/'return-gallery-members.json'))
centres=np.concatenate([source[m['start']:m['start']+m['count']].reshape(-1,3,3).mean(1)for m in members if m['label']=='floor edge bearing'])
p=data['position'].reshape(-1,3,3);n=data['normal'].reshape(-1,3,3);distance=cKDTree(centres).query(p.mean(1))[0]
hit=(distance<.6)&(n[:,:,1].mean(1)<-.45)&(n[:,:,1].mean(1)>-.9)
assert 200<int(hit.sum())<2000,hit.sum()
for key in data:
 a=data[key].reshape(-1,3,data[key].shape[1]);a[hit]=a[hit][:,[0,2,1]]
 if key=='normal':a[hit]*=-1
save(rec,data);report.append({'group':'return','reorientedTriangles':int(hit.sum()),'correction':'The flared floor-edge bevel was authored inward. Reverse its winding and normals, preserving every point and its UV correspondence. No positional or lighting change.'})
json.dump(records,open(G/'scene.json','w'),indent=2)
json.dump({'findings':report,'geometryPositionsMoved':False,'existingUVChartPlacementsChanged':False,'lightingChanged':False},open(W/'junction-surface-repair.json','w'),indent=2)
print(report,flush=True)
