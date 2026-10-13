from pathlib import Path
import json,numpy as np,heapq,time
W=Path('work/visual-remediation');G=W/'geometry';src=json.load(open(G/'scene.json'));path=json.load(open(W/'clearance-path.json'));route=json.load(open(W/'new-path.json'));old=json.load(open(W/'before/geometry.json'))
code=Path('work/tower-integration/clearance.py').read_text();exec(code[code.index('def distance2'):code.index('models={}')])
meshes={};transforms={}
for m in src:
 p=np.fromfile(G/m['attributes']['position']['file'],np.float32).reshape(-1,3,3).astype(float);M=np.array(m['matrix']).reshape(4,4).T;transforms[m['id']]=M;meshes[m['id']]={'local':p,'world':np.einsum('...j,ij->...i',p,M[:3,:3])+M[:3,3]}
off=np.array([220,100,0]);models={k:BVH(meshes[k]['world'])for k in['hall','stepped']};models['tower']=BVH(meshes['tower']['local']);models['return']=BVH(meshes['return']['local']-off)
M=np.array(next(m['matrix']for m in old if m['id']=='owner1-mesh0')).reshape(4,4).T
models['departure']=BVH(np.einsum('...j,ij->...i',meshes['departure']['local'],M[:3,:3])+M[:3,3])
results={k:{'minimum':4.,'time':None,'samples':0,'near':[]}for k in models};source_off=route['nodes'][6]['time'];destination_on=source_off-4
print('BVHS READY',flush=True)
for i,s in enumerate(path['samples']):
 t=s['t'];phase=s['phase'];tests=[]
 if phase<=60:tests=[('tower',s['world']),('return',s['initialReturn'])]
 else:
  if phase<source_off:
   if phase<125:tests += [('departure',s['world'])]
   if phase<260:tests.append(('hall',s['world']))
   tests.append(('stepped',s['world']))
  if phase>=260:
   tests.append(('return',s['source']))
   if phase>=destination_on:tests.append(('tower',s['destination']))
 for key,point in tests:
  r=results[key];r['samples']+=1;dist,tri=models[key].nearest(np.array(point),max(.25,r['minimum']))
  if dist<r['minimum']:r.update(minimum=dist,time=t,triangle=tri)
  if dist<.23:r['near'].append({'t':t,'d':dist,'triangle':tri})
 if i%5000==0:print('CLEARANCE',i,flush=True)
for r in results.values():r['continuousLowerBound']=r['minimum']-path['speed']/240
json.dump({'rate':120,'method':'Exact point-to-triangle distance on traversed room charts and their physical approaches; remote rooms visible only through doorway apertures are excluded; conservative between-sample bound subtracts speed/240. 0.23-unit sphere encloses the 16:9 near clipping rectangle in any look orientation.','envelope':.23,'results':results,'pass':all(r['continuousLowerBound']>.23 for r in results.values())},open(W/'clearance.json','w'),indent=2);print('DONE',[(k,r['minimum'],r['time'],len(r['near']))for k,r in results.items()],flush=True)
