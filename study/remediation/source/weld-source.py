from pathlib import Path
import numpy as np,json,hashlib,sys
from scipy.spatial import cKDTree
G=Path('work/visual-remediation/geometry');records=json.load(open(G/'scene.json'));audit=[]
for m in records:
 if m['id']not in sys.argv[1:]:continue
 p=np.fromfile(G/m['attributes']['position']['file'],np.float32).reshape(-1,3);n=np.fromfile(G/m['attributes']['normal']['file'],np.float32).reshape(-1,3);u,inv=np.unique(p,axis=0,return_inverse=True);parent=np.arange(len(u));lower=u.copy();upper=u.copy();pairs=cKDTree(u).query_pairs(.0003,output_type='ndarray')
 def root(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
  return i
 for a,b in pairs:
  a=root(a);b=root(b)
  if a!=b:
   lo=np.minimum(lower[a],lower[b]);hi=np.maximum(upper[a],upper[b]);
   if np.max(hi-lo)<.000301:
    r=min(a,b);parent[max(a,b)]=r;lower[r]=lo;upper[r]=hi
 ids=np.array([root(i)for i in range(len(u))]);new=u[ids[inv]];delta=np.linalg.norm(new-p,axis=1);assert delta.max()<.00053
 p=new.reshape(-1,3,3);n=n.reshape(-1,3,3);e=np.cross(p[:,1].astype(float)-p[:,0],p[:,2].astype(float)-p[:,0]);ok=np.linalg.norm(e,axis=1)>2e-7;p=p[ok];n=n[ok];order=np.lexsort((p[:,:,2],p[:,:,1],p[:,:,0]),axis=1);key=np.take_along_axis(p,order[:,:,None],axis=1).reshape(-1,9);_,keep=np.unique(key,axis=0,return_index=True);keep.sort();p=p[keep];n=n[keep];edge=np.cross(p[:,1].astype(float)-p[:,0],p[:,2].astype(float)-p[:,0]);bad=np.einsum('ij,ij->i',edge,n.mean(1))< -1e-8;p[bad]=p[bad][:,[0,2,1]];n[bad]=n[bad][:,[0,2,1]]
 m['attributes']={}
 for k,v in [('position',p),('normal',n)]:
  file=m['id']+'-'+k+'.f32';v.tofile(G/file);m['attributes'][k]={'size':3,'file':file,'sha256':hashlib.sha256(v.tobytes()).hexdigest()}
 audit.append({'id':m['id'],'before':m['vertices']//3,'after':len(p),'maximumWeld':float(delta.max()),'tolerance':.0003,'windingCorrections':int(bad.sum())});m['vertices']=len(p)*3;m.pop('light',None);m.pop('lightHash',None);print(audit[-1],flush=True)
json.dump(records,open(G/'scene.json','w'),indent=2);json.dump(audit,open(G/'weld-audit.json','w'),indent=2)
