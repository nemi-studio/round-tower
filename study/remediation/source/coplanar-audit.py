from pathlib import Path
import numpy as np,json,collections
from shapely import Polygon,union_all
W=Path('work/visual-remediation');G=W/'geometry';out=[]
for rec in json.load(open(G/'scene.json')):
 if rec['id'] in ['departure','stepped-return']:continue
 p=np.fromfile(G/rec['attributes']['position']['file'],np.float32).reshape(-1,3,3).astype(float);n=np.fromfile(G/rec['attributes']['normal']['file'],np.float32).reshape(-1,3,3).astype(float);flat=np.max(np.linalg.norm(n-n[:,:1],axis=2),axis=1)<1e-5;groups=collections.defaultdict(list);nn=n.mean(1);nn/=np.maximum(np.linalg.norm(nn,axis=1)[:,None],1e-30)
 for i in np.flatnonzero(flat):
  normal=nn[i];h=np.dot(normal,p[i].mean(0));groups[tuple(np.round(normal,4))].append((h,i))
 patches=[];areaTotal=0;tested=0
 for normal,items in groups.items():
  items.sort();sets=[];cluster=[];start=None
  for h,i in items:
   if start is None or h-start>.002:
    if cluster:sets.append(cluster)
    cluster=[];start=h
   cluster.append(i)
  if cluster:sets.append(cluster)
  axes=[i for i in range(3)if i!=int(np.argmax(abs(np.array(normal))))]
  for ids in sets:
   if len(ids)<2:continue
   polys=[Polygon(p[i][:,axes])for i in ids];summed=sum(x.area for x in polys);union=union_all(polys);excess=max(0,summed-union.area);tested+=len(ids);areaTotal+=summed
   if excess>.002:patches.append({'triangles':len(ids),'firstTriangle':int(ids[0]),'projectedOverlapArea':excess,'projectedSurfaceArea':summed})
 result={'id':rec['id'],'flatTriangles':int(sum(flat)),'trianglesTested':tested,'totalProjectedArea':areaTotal,'overlapPatchesAbovePoint002':sorted(patches,key=lambda x:-x['projectedOverlapArea']),'method':'Same-facing flat planes grouped within 0.002 scene units; projected polygon-union area compared with triangle-area sum. Excludes curved faces and independent room charts.'};out.append(result);print(rec['id'],tested,len(patches),sum(p['projectedOverlapArea']for p in patches),flush=True)
json.dump(out,open(W/'coplanar-audit.json','w'),indent=2)
