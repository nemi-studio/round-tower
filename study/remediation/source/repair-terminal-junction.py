"""Close physical exit thickness; remove an obsolete floor cap at the landing.
Preserve existing vertex placement/UVs; append individually padded reveal charts.
"""
from pathlib import Path
import json,hashlib,shutil
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import maximum_filter
from shapely import Polygon,constrained_delaunay_triangles,get_parts,union_all
W=Path('work/visual-remediation');G=W/'geometry';L=W/'light';B=W/'pre-terminal-repair'
assert not(W/'terminal-junction-repair.json').exists(),'Already applied'
B.mkdir(exist_ok=True);records=json.load(open(G/'scene.json'));shutil.copyfile(G/'scene.json',B/'scene.json');report=[]
def load(rec):return{k:np.fromfile(G/a['file'],np.float32).reshape(-1,a['size'])for k,a in rec['attributes'].items()}
def save(rec,data):
 for key,array in data.items():
  old=rec['attributes'][key];shutil.copyfile(G/old['file'],B/old['file']);raw=array.astype(np.float32).tobytes();(G/old['file']).write_bytes(raw);old['sha256']=hashlib.sha256(raw).hexdigest()
 rec['vertices']=len(data['position']);shutil.copyfile(G/rec['attributes']['aLightUV']['file'],L/(rec['id']+'-uv.f32'))
 for key in['light','lightHash','sampling','lighting']:rec.pop(key,None)
rec=next(r for r in records if r['id']=='return');data=load(rec);source=np.fromfile(G/'return-gallery-position.f32',np.float32).reshape(-1,3);members=json.load(open(G/'return-gallery-members.json'));member=next(m for m in members if m['label']=='closed floor terminal');target=source[member['start']:member['start']+member['count']].astype(float).reshape(-1,3,3)
n=np.cross(target[0,1]-target[0,0],target[0,2]-target[0,0]);n/=np.linalg.norm(n);h=target[0]@n;assert np.ptp(h)<1e-5
axes=np.delete(np.arange(3),np.argmax(abs(n)));mask=union_all([Polygon(t[:,axes])for t in target]);p=data['position'].reshape(-1,3,3).astype(float);candidate=np.max(abs(p@n-h.mean()),axis=1)<.00025
out={k:[v.reshape(-1,3,v.shape[1])[~candidate]]for k,v in data.items()};changed=0;removedarea=0
for i in np.flatnonzero(candidate):
 poly=Polygon(p[i][:,axes]);cut=poly.intersection(mask)
 if cut.area<1e-8:
  for k,v in data.items():out[k].append(v[i*3:i*3+3][None])
  continue
 changed+=1;removedarea+=cut.area;remain=poly.difference(mask);triangles=[]
 for tr in get_parts(constrained_delaunay_triangles(remain)):
  xy=np.array(tr.exterior.coords)[:3];A=np.c_[p[i][:,axes],np.ones(3)];bary=np.c_[xy,np.ones(3)]@np.linalg.inv(A);a={k:bary@v[i*3:i*3+3]for k,v in data.items()}
  if np.dot(np.cross(a['position'][1]-a['position'][0],a['position'][2]-a['position'][0]),data['normal'][i*3:i*3+3].mean(0))<0:a={k:v[[0,2,1]]for k,v in a.items()}
  for k,v in a.items():out[k].append(v[None])
assert 1<=changed<12,(changed,removedarea)
data={k:np.concatenate(v).reshape(-1,rec['attributes'][k]['size']).astype(np.float32)for k,v in out.items()};save(rec,data);report.append({'group':'return','affectedTriangles':changed,'removedProjectedArea':removedarea,'correction':'Remove the obsolete closed floor terminal after the gallery floor was shortened to the physical winding landing. The old terminal crossed beneath the retained Tower treads; the landing already supplies the complete structural floor.'})
rec=next(r for r in records if r['id']=='tower');data=load(rec);size=8192;mask=Image.new('1',(size,size));draw=ImageDraw.Draw(mask)
for tri in data['aLightUV'].reshape(-1,3,2):draw.polygon([tuple(p)for p in tri*size],fill=1)
reserved=maximum_filter(np.array(mask,dtype=np.uint8),size=17)>0
u=np.array([np.cos(np.deg2rad(100)),0,-np.sin(np.deg2rad(100))]);v=np.array([np.sin(np.deg2rad(100)),0,np.cos(np.deg2rad(100))]);Y=np.array([0,1,0]);lo=-9.143;hi=9.143;near=54.298;far=55.702;bottom=-9.002;top=10.002
quads=[]
for side in[-1,1]:
 xx=lo if side<0 else hi;quads.append((np.array([xx*u+near*v+bottom*Y,xx*u+far*v+bottom*Y,xx*u+far*v+top*Y,xx*u+near*v+top*Y]),-side*u,1.404,top-bottom,'jamb'))
for yy,normal in[(bottom,Y),(top,-Y)]:quads.append((np.array([lo*u+near*v+yy*Y,hi*u+near*v+yy*Y,hi*u+far*v+yy*Y,lo*u+far*v+yy*Y]),normal,hi-lo,1.404,'sill'if yy==bottom else'lintel'))
additions={k:[]for k in data};charts=[]
for q,n,width,height,label in quads:
 if np.dot(np.cross(q[1]-q[0],q[2]-q[0]),n)<0:q=q[[1,0,3,2]]
 cw=max(5,int(np.ceil(width*4.8)));ch=max(5,int(np.ceil(height*4.8)));rw=cw+16;rh=ch+16
 integral=np.pad(reserved.astype(np.uint32).cumsum(0).cumsum(1),((1,0),(1,0)));found=None
 for yy in range(8,size-rh-8,4):
  xs=np.arange(8,size-rw-8,4);counts=integral[yy+rh,xs+rw]+integral[yy,xs]-integral[yy,xs+rw]-integral[yy+rh,xs];free=np.flatnonzero(counts==0)
  if len(free):found=(int(xs[free[0]]),yy);break
 assert found,'No safe free lightmap chart rectangle'
 ux,uy=found;reserved[uy:uy+rh,ux:ux+rw]=True;uv=np.array([[ux+8,uy+8],[ux+8+cw,uy+8],[ux+8+cw,uy+8+ch],[ux+8,uy+8+ch]],float)/size;ix=[0,1,2,0,2,3]
 additions['position'].append(q[ix]);additions['normal'].append(np.tile(n,(6,1)));additions['aLightUV'].append(uv[ix]);charts.append({'surface':label,'chartPixels':[ux+8,uy+8,cw,ch],'padding':8})
for key in data:data[key]=np.concatenate([data[key],*additions[key]]).astype(np.float32)
save(rec,data);report.append({'group':'tower','addedTriangles':8,'correction':'Close the four physical reveal faces around the existing cut through the exit wall. Retain the approved opening bounds and all existing wall surfaces.','charts':charts})
records=[r for r in records if r['id']!='departure']+[{**rec,'id':'departure','role':'departure'}];json.dump(records,open(G/'scene.json','w'),indent=2);json.dump({'findings':report,'routeChanged':False,'lightingChanged':False,'existingUVChartPlacementsChanged':False},open(W/'terminal-junction-repair.json','w'),indent=2);print(report,flush=True)
