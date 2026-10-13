from pathlib import Path
import json,numpy as np
W=Path('work/visual-remediation');G=W/'geometry';rows=[]
for r in json.load(open(G/'scene.json')):
 if r['id']=='exit':continue
 p=np.fromfile(G/r['attributes']['position']['file'],np.float32).reshape(-1,3,3);v=np.round(p.astype(float)*10000).astype(np.int64);e=np.concatenate([v[:,[0,1]],v[:,[1,2]],v[:,[2,0]]]);ix=np.lexsort((e[:,:,2],e[:,:,1],e[:,:,0]),axis=1);e=np.take_along_axis(e,ix[:,:,None],axis=1).reshape(-1,6);u,c=np.unique(e,axis=0,return_counts=True);length=np.linalg.norm((u[:,3:]-u[:,:3])/10000,axis=1);rows.append({'id':r['id'],'unmatchedTriangleEdges':int(sum(c==1)),'edgesWithMoreThanTwoTriangles':int(sum(c>2)),'longestUnmatchedEdge':float(length[c==1].max())if any(c==1)else 0,'note':'Triangle-soup architectural assembly: unmatched edges include valid T-junctions at coplanar unions and doorway chart cuts. Not claimed watertight. Native front-face-only comparisons and near-camera clearance provide the visible-hole checks.'});print(rows[-1],flush=True)
json.dump({'method':'Unoriented geometric edges after rounding positions to 0.0001 scene unit; identifies topology requiring visual inspection, not an unconditional watertightness pass.','surfaces':rows},open(W/'open-edges.json','w'),indent=2)
