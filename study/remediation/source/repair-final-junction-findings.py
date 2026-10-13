from pathlib import Path
import json,hashlib,shutil,numpy as np
W=Path('work/visual-remediation');G=W/'geometry';L=W/'light';B=W/'pre-final-junction-findings';B.mkdir(exist_ok=True)
assert not(W/'final-junction-findings-repair.json').exists()
records=json.load(open(G/'scene.json'));shutil.copyfile(G/'scene.json',B/'scene.json');report=[]
def data(r):return{k:np.fromfile(G/v['file'],np.float32).reshape(-1,v['size'])for k,v in r['attributes'].items()}
def save(r,a):
 for k,v in a.items():
  old=r['attributes'][k];shutil.copyfile(G/old['file'],B/old['file']);raw=v.astype(np.float32).tobytes();(G/old['file']).write_bytes(raw);old['sha256']=hashlib.sha256(raw).hexdigest()
 r['vertices']=len(a['position']);shutil.copyfile(G/r['attributes']['aLightUV']['file'],L/(r['id']+'-uv.f32'))
rec=next(r for r in records if r['id']=='stepped');a=data(rec);P=a['position'];N=a['normal'];U=a['aLightUV'];floor=(abs(P[:,1]-144)<1e-4)&(N[:,1]>.9);fp=P[floor];fu=U[floor];holes=[h for h in json.load(open(W/'floor-hole-audit.json'))[0]['holes']if abs(h['area']-.0144)<.0001];assert len(holes)==4
extra={k:[]for k in a}
for h in holes:
 q=np.array([[x,144,z]for x,z in h['coords'][:-1]],float);uv=[]
 for v in q:
  d=np.linalg.norm(fp-v,axis=1);ix=np.flatnonzero(d<5e-5);assert len(ix),v;assert np.ptp(fu[ix],axis=0).max()<2e-6,(v,fu[ix]);uv.append(fu[ix].mean(0))
 if np.cross(q[1]-q[0],q[2]-q[0])[1]<0:q=q[[0,3,2,1]];uv=np.array(uv)[[0,3,2,1]]
 ix=[0,1,2,0,2,3];extra['position'].append(q[ix]);extra['normal'].append(np.tile([0,1,0],(6,1)));extra['aLightUV'].append(np.array(uv)[ix]);report.append({'group':'stepped','finding':'Uncovered floor footprint left after rail-post removal','bounds':h['bounds'],'area':h['area'],'repair':'Close with the same floor elevation and UV interpolation; no offset, new material, or added structure.'})
a={k:np.concatenate([v,*extra[k]]).astype(np.float32)for k,v in a.items()};save(rec,a)
rec=next(r for r in records if r['id']=='return');a=data(rec);P=a['position'].reshape(-1,3,3);U=a['aLightUV'].reshape(-1,3,2);source=74242;target=74243;p=P[source].astype(float);q=P[target].astype(float);basis=np.stack([p[1]-p[0],p[2]-p[0]],axis=1);weights=np.linalg.lstsq(basis,(q-p[0]).T,rcond=None)[0].T;assert np.linalg.norm(np.einsum('ij,kj->ik',weights,basis)+p[0]-q,axis=1).max()<.00005
prior=U[target].copy();new=U[source,0]+np.einsum('ij,jk->ik',weights,U[source,1:]-U[source,0]);U[target]=new;save(rec,a);report.append({'group':'return','finding':'One isolated wall triangle was stretched by a chart repair, making a false vertical mark at the wall base','face':target,'adjacentFace':source,'uvBefore':prior.tolist(),'uvAfter':new.tolist(),'repair':'Continue the adjacent physical wall chart across their shared diagonal; preserve world coordinates and material.'})
json.dump(records,open(G/'scene.json','w'),indent=2);json.dump({'findings':report,'geometryChanged':'Eight floor cap triangles only','cameraChanged':False,'lightingChanged':False},open(W/'final-junction-findings-repair.json','w'),indent=2);print(report)
