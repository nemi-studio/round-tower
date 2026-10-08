import json,numpy as np
from pathlib import Path
R=Path(__file__).resolve().parents[3];W=R/'work/tower-reality-round2';d=json.load(open(W/'REFINED-scene.json'));p=np.fromfile(W/'REFINED-positions.f32',dtype=np.float32).reshape(-1,3);results=[]
for f in d['flights']:
 A=np.array(f['from']);B=np.array(f['to']);delta=B-A;u=delta[[0,2]]/np.linalg.norm(delta[[0,2]]);v=np.array([u[1],-u[0]])
 for end in ['from','to']:
  E=A if end=='from'else B;sign=-1 if end=='from'else 1
  tri=np.concatenate([p[r['start']:r['start']+r['count']]for r in d['records']if r['part']==f'S{f["id"]}/{end}/gallery/concentric-slab']).reshape(-1,3,3)
  tri=tri[np.all(abs(tri[:,:,1]-E[1])<1e-4,axis=1)][:,:,[0,2]]
  def contains(Q):
   e=tri[:,1]-tri[:,0];v2=tri[:,2]-tri[:,0];r=Q-tri[:,0];det=e[:,0]*v2[:,1]-e[:,1]*v2[:,0];valid=abs(det)>1e-8
   x=(r[:,0]*v2[:,1]-r[:,1]*v2[:,0])/np.where(valid,det,1);y=(e[:,0]*r[:,1]-e[:,1]*r[:,0])/np.where(valid,det,1)
   return bool(np.any(valid&(x>=-1e-6)&(y>=-1e-6)&(x+y<=1.000001)))
  exits=[contains(E[[0,2]]+u*sign*.1+v*offset)for offset in [-f['width']*.49,0,f['width']*.49]]
  buried=[]
  if end=='to':
   for retreat in [.1,.3,.6,1,2,3]:
    for offset in [-f['width']*.45,0,f['width']*.45]:
     if contains(E[[0,2]]-u*retreat+v*offset):buried.append([retreat,offset])
  results.append({'flight':f['id'],'end':end,'landingBeyondLastTread':exits,'buriedUpperTreads':buried})
print(json.dumps(results,indent=2));(W/'joint-check.json').write_text(json.dumps(results,indent=2))
