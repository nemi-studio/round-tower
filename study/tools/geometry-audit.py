import json,numpy as np,math
from pathlib import Path
R=Path(__file__).resolve().parents[3];W=R/'work/tower-reality-round2';r1=json.load(open(R/'work/tower-reality/REFINED-scene.json'));r2=json.load(open(W/'REFINED-scene.json'))
for f0,f1 in zip(r1['flights'],r2['flights']):
 def angles(f):
  d=np.array(f['to'])-f['from'];return [math.degrees(math.atan2(d[0],d[2])),math.degrees(math.atan2(d[1],np.linalg.norm(d[[0,2]])))]
 print(f1['id'],f1['from'],f1['to'],'plan/pitch',angles(f0),angles(f1))
 # Horizontal footprint, including guard, swept past locked column footprints.
 A=np.array(f1['from']);B=np.array(f1['to']);d=B-A;u=d[[0,2]]/np.linalg.norm(d[[0,2]]);v=np.array([u[1],-u[0]]);half=f1['width']/2+.38
 hits=[];margin=1e9
 for x,z in [(-24,-28),(24,-28),(-24,8)]:
  poly=np.array([[x-2.35,z-2.85],[x+2.35,z-2.85],[x+2.35,z+2.85],[x-2.35,z+2.85]])
  # Separating axis check, 2D OBB against the maximum column pedestal bounds.
  flight=np.array([A[[0,2]]-v*half,A[[0,2]]+v*half,B[[0,2]]+v*half,B[[0,2]]-v*half])
  overlaps=True
  for ax in [np.array([1,0]),np.array([0,1]),u,v]:
   fp=flight@ax;cp=poly@ax
   if fp.max()<cp.min() or cp.max()<fp.min():overlaps=False;break
  if overlaps:hits.append([x,z])
 print('COLUMN INTERSECTIONS',hits)
 assert not hits
