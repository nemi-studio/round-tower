from pathlib import Path
import json,hashlib,numpy as np,shutil
G=Path('work/visual-remediation/geometry');records=json.load(open(G/'scene.json'));r=next(x for x in records if x['id']=='return')
a={k:np.fromfile(G/v['file'],np.float32).reshape(-1,3,v['size'])for k,v in r['attributes'].items()};p=a['position'].astype(float);area=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1);keep=area>=1e-8;v=np.round(p*10000).astype(np.int64);order=np.lexsort((v[:,:,2],v[:,:,1],v[:,:,0]),axis=1);keys=np.take_along_axis(v,order[:,:,None],axis=1).reshape(-1,9);_,ix=np.unique(keys,axis=0,return_index=True);unique=np.zeros(len(p),bool);unique[ix]=True;keep&=unique
for k,v in a.items():
 raw=v[keep].astype(np.float32).tobytes();(G/r['attributes'][k]['file']).write_bytes(raw);r['attributes'][k]['sha256']=hashlib.sha256(raw).hexdigest()
r['vertices']=int(keep.sum())*3;shutil.copyfile(G/r['attributes']['aLightUV']['file'],G.parent/'light/return-uv.f32');json.dump(records,open(G/'scene.json','w'),indent=2);print('REMOVED_BOOLEAN_ZERO_AREA_FRAGMENTS',int((~keep).sum()))
