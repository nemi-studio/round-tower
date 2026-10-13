from pathlib import Path
import json,numpy as np,hashlib
W=Path('work/visual-remediation');G=W/'geometry';results=[]
for m in json.load(open(G/'scene.json')):
 p=np.fromfile(G/m['attributes']['position']['file'],np.float32).reshape(-1,3,3);n=np.fromfile(G/m['attributes']['normal']['file'],np.float32).reshape(-1,3,3);e=np.cross(p[:,1].astype(float)-p[:,0],p[:,2].astype(float)-p[:,0]);area=np.linalg.norm(e,axis=1);alignment=np.einsum('ij,ij->i',e/np.maximum(area[:,None],1e-20),n.mean(1));v=np.round(p.astype(float)*10000).astype(np.int64);order=np.lexsort((v[:,:,2],v[:,:,1],v[:,:,0]),axis=1);key=np.take_along_axis(v,order[:,:,None],axis=1).reshape(-1,9);_,counts=np.unique(key,axis=0,return_counts=True)
 results.append({'id':m['id'],'triangles':len(p),'finite':bool(np.isfinite(p).all()and np.isfinite(n).all()),'normalLengthRange':[float(np.linalg.norm(n,axis=2).min()),float(np.linalg.norm(n,axis=2).max())],'degenerates':int((area<1e-8).sum()),'duplicateTrianglesAtPoint0001':int((counts-1).sum()),'opposingNormalTriangles':int((alignment<-.5).sum()),'attributes':list(m['attributes']),'positionHash':m['attributes']['position']['sha256']})
 print(results[-1],flush=True)
json.dump(results,open(W/'geometry-audit.json','w'),indent=2)
