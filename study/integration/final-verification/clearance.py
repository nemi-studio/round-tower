from pathlib import Path
import json,numpy as np,heapq,time
W=Path(__file__).resolve().parent;source=json.load(open(W/'scene.json'));paths=json.load(open(W/'clearance-path.json'))
# Exact triangle distances after a conservative BVH broad phase. No ray-only clearance claims.
def distance2(p,tri):
 a=tri[:,0];ab=tri[:,1]-a;ac=tri[:,2]-a;ap=p-a
 n=np.cross(ab,ac);nn=np.einsum('ij,ij->i',n,n);signed=np.einsum('ij,ij->i',ap,n);q=p-n*(signed/np.where(nn>1e-18,nn,1))[:,None]
 def dot(x,y):return np.einsum('ij,ij->i',x,y)
 aa=dot(ab,ab);bb=dot(ab,ac);cc=dot(ac,ac);d=q-a;da=dot(d,ab);dc=dot(d,ac);den=aa*cc-bb*bb
 v=(cc*da-bb*dc)/np.where(abs(den)>1e-18,den,1);w=(aa*dc-bb*da)/np.where(abs(den)>1e-18,den,1)
 inside=(v>=0)&(w>=0)&(v+w<=1)&(nn>1e-18);best=np.where(inside,signed*signed/np.where(nn>1e-18,nn,1),np.inf)
 for i,j in[(0,1),(1,2),(2,0)]:
  a=tri[:,i];v=tri[:,j]-a;vv=dot(v,v);t=np.clip(dot(p-a,v)/np.where(vv>1e-18,vv,1),0,1);delta=p-a-v*t[:,None];best=np.minimum(best,dot(delta,delta))
 return best
class BVH:
 def __init__(self,p):
  self.p=p;lo=p.min(1);hi=p.max(1);centres=(lo+hi)*.5;self.nodes=[]
  def build(ids):
   index=len(self.nodes);mn=lo[ids].min(0);mx=hi[ids].max(0);self.nodes.append([mn,mx,None,None,None])
   if len(ids)<=48:self.nodes[index][4]=ids
   else:
    axis=np.argmax(np.ptp(centres[ids],axis=0));order=np.argsort(centres[ids,axis]);mid=len(ids)//2
    self.nodes[index][2]=build(ids[order[:mid]]);self.nodes[index][3]=build(ids[order[mid:]])
   return index
  build(np.arange(len(p)))
 def nearest(self,p,limit=4):
  best=limit*limit;hit=-1;queue=[(0.,0)]
  while queue:
   bound,index=heapq.heappop(queue)
   if bound>best:break
   mn,mx,left,right,ids=self.nodes[index]
   if ids is not None:
    distances=distance2(p,self.p[ids]);i=distances.argmin()
    if distances[i]<best:best=float(distances[i]);hit=int(ids[i])
   else:
    for child in[left,right]:
     lo,hi,*_=self.nodes[child];delta=np.maximum(np.maximum(lo-p,p-hi),0);d=float(delta@delta)
     if d<=best:heapq.heappush(queue,(d,child))
  return best**.5,hit
models={}
for m in source['meshes']:
 if m['id']not in['canonical-tower','tower','exit','approach','threshold','shared-stair','return','walk','early','collar']:continue
 tri=np.fromfile(W/m['positions']['file'],np.float32).reshape(-1,3,3).astype(np.float64);models[m['id']]={'bvh':BVH(tri),'inverse':np.linalg.inv(np.array(m['matrix']).reshape(4,4).T),'records':m.get('records') or[]}
print('BVHs ready',flush=True);report={'method':'Exact point-to-triangle Euclidean distance after BVH broad phase, camera samples at <=1/120 s, .65-unit envelope. Conservative between-sample bound subtracts half the maximum adjacent camera displacement.','groups':{},'violations':[]}
for name,samples in paths['groups'].items():
 owners={'tower':['canonical-tower'],'exit':['tower','exit','approach'],'recognition':['threshold','shared-stair','return','walk','early','collar'],'overlap':['canonical-tower','threshold']}[name]
 group={'samples':len(samples),'range':[samples[0]['t'],samples[-1]['t']],'owners':{}}
 for owner in owners:
  model=models[owner];canonical=owner in['canonical-tower','shared-stair','threshold'];coords=np.array([s['tower'if canonical else'world']for s in samples]);inv=model['inverse']
  # shared stair vertices are already in the canonical destination chart.
  if owner!='shared-stair':coords=coords@inv[:3,:3].T+inv[:3,3]
  minimum={'distance':4.,'time':None,'triangle':None};hits=[]
  for s,p in zip(samples,coords):
   distance,triangle=model['bvh'].nearest(p,4.)
   if distance<minimum['distance']:minimum={'distance':distance,'time':s['t'],'triangle':triangle}
   if distance<.65:hits.append({'owner':owner,'time':s['t'],'distance':distance,'triangle':triangle})
  maxstep=float(np.linalg.norm(np.diff(coords,axis=0),axis=1).max());minimum['continuousLowerBound']=minimum['distance']-maxstep/2;minimum['maxSampleDisplacement']=maxstep
  if minimum['triangle']is not None:
   index=minimum['triangle']*3;minimum['part']=next((r['part']for r in model['records']if r['start']<=index<r['start']+r['count']),None)
  group['owners'][owner]=minimum;report['violations']+=hits;print(name,owner,minimum,'hits',len(hits),flush=True)
 report['groups'][name]=group;(W/'clearance.json').write_text(json.dumps(report,indent=2))
report['pass']=not report['violations'] and all(o['continuousLowerBound']>.65 for g in report['groups'].values()for o in g['owners'].values());(W/'clearance.json').write_text(json.dumps(report,indent=2));print('CLEARANCE',report['pass'],flush=True)
