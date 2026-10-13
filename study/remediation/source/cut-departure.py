from pathlib import Path
import json,hashlib,numpy as np
W=Path('work/visual-remediation');G=W/'geometry';src=json.load(open(G/'scene.json'));m=next(x for x in src if x['id']=='tower');attrs=m['attributes'];arrays={k:np.fromfile(G/a['file'],np.float32).reshape(-1,a['size'])for k,a in attrs.items()};data=np.concatenate(list(arrays.values()),axis=1).reshape(-1,3,sum(a['size']for a in attrs.values()));ca=np.cos(np.deg2rad(100));sa=np.sin(np.deg2rad(100));axes=[np.array([ca,0,-sa]),np.array([sa,0,ca]),np.array([0,1,0])];limits=[(-9.143,9.143),(54.298,55.702),(-9.002,10.002)];p=data[:,:,:3];candidate=np.ones(len(data),bool)
for ax,(lo,hi)in zip(axes,limits):
 v=np.einsum('...j,j->...',p,ax);candidate&=(v.max(1)>=lo)&(v.min(1)<=hi)
def split(poly,ax,limit):
 inside=[];outside=[]
 for a,b in zip(poly,np.roll(poly,-1,axis=0)):
  da=np.dot(a[:3],ax)-limit;db=np.dot(b[:3],ax)-limit
  (inside if da<=0 else outside).append(a)
  if (da<=0)!=(db<=0):
   q=a+(b-a)*(da/(da-db));inside.append(q);outside.append(q)
 return np.array(inside),np.array(outside)
def triangles(poly):return[np.array([poly[0],poly[i],poly[i+1]])for i in range(1,len(poly)-1)]
result=[data[~candidate]];removed=0;fragments=[]
for tri in data[candidate]:
 poly=tri.astype(float)
 for ax,(lo,hi)in zip(axes,limits):
  for n,lim in[(ax,hi),(-ax,-lo)]:
   if len(poly)<3:break
   poly,outer=split(poly,n,lim);fragments+=triangles(outer)
 if len(poly)>=3:removed+=1
result.append(np.array(fragments,dtype=np.float32));out=np.concatenate(result).reshape(-1,data.shape[-1]);rec={**m,'id':'departure','role':'departure','attributes':{}};offset=0
for k,a in attrs.items():
 values=out[:,offset:offset+a['size']].copy();offset+=a['size'];name='departure-'+k+'.f32';raw=values.tobytes();(G/name).write_bytes(raw);rec['attributes'][k]={'file':name,'size':a['size'],'sha256':hashlib.sha256(raw).hexdigest()}
rec['vertices']=len(out);src=[({**rec,'id':'tower','role':'tower'}if x['id']=='tower'else x)for x in src if x['id']not in['departure','exit']]+[rec];(G/'scene.json').write_text(json.dumps(src,indent=2));report={'boundsInExitCoordinates':limits,'originalTriangles':len(data),'testedTriangles':int(candidate.sum()),'intersectedTriangles':removed,'resultTriangles':len(out)//3,'method':'Physical polygon subtraction; retained normals and radiance UVs interpolated at cut edges. No fragment discard, mask or movement of retained faces.'};(W/'departure-cut.json').write_text(json.dumps(report,indent=2));print(report)
