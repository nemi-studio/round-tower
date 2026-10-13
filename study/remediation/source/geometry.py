from pathlib import Path
import json,math,hashlib,collections
import numpy as np
import shapely
from shapely import Polygon,union_all,constrained_delaunay_triangles,get_parts
W=Path('work/visual-remediation');B=W/'before';O=W/'geometry';source=json.load(open(B/'geometry.json'));byid={g['id']:g for g in source};audit=[]
def load(id):
 r=byid[id];a={k:np.fromfile(B/v['file'],np.float32).reshape(-1,v['size'])for k,v in r['attributes'].items()};return a

def box(w,h,d,c):
 x,y,z=c;v=np.array([[x+sx*w/2,y+sy*h/2,z+sz*d/2]for sx,sy,sz in[(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]],float);f=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];p=np.array([v[i]for q in f for i in[q[0],q[1],q[2],q[0],q[2],q[3]]]);n=np.cross(p.reshape(-1,3,3)[:,1]-p.reshape(-1,3,3)[:,0],p.reshape(-1,3,3)[:,2]-p.reshape(-1,3,3)[:,0]);n/=np.linalg.norm(n,axis=1)[:,None];return p,np.repeat(n,3,axis=0)

def ring(ri,ro,depth,M,segments=128):
 # One continuous shared soffit and chamfered annulus. Shallow radial joints
 # articulate voussoirs on the face without cutting the barrel into UV tiles.
 angles=sorted(set(np.linspace(0,math.pi,segments+1).tolist()+[k*math.pi/17+e for k in range(1,17)for e in[-.0015,0,.0015]]));bevel=.025
 profile=[(ri+bevel,-depth/2),(ro-bevel,-depth/2),(ro,-depth/2+bevel),(ro,depth/2-bevel),(ro-bevel,depth/2),(ri+bevel,depth/2),(ri,depth/2-bevel),(ri,-depth/2+bevel)]
 def pt(a,j):
  r,z=profile[j];groove=min(abs(a-k*math.pi/17)for k in range(1,17));g=max(0,1-groove/.0015)*.018 if j in[0,1,4,5]else 0;z+=g if z<0 else -g;return np.array([r*math.cos(a),r*math.sin(a),z])
 p=[];n=[]
 for a,b in zip(angles,angles[1:]):
  for j in range(8):
   k=(j+1)%8;v=[pt(a,j),pt(b,j),pt(b,k),pt(a,k)];dr=profile[k][0]-profile[j][0];dz=profile[k][1]-profile[j][1];nr=dz;nz=-dr;ln=math.hypot(nr,nz)
   normals=[np.array([nr*math.cos(t),nr*math.sin(t),nz])/ln for t in[a,b,b,a]]
   for ix in[0,1,2,0,2,3]:p.append(v[ix]);n.append(normals[ix])
 for a,sign in[(0,-1),(math.pi,1)]:
  verts=[pt(a,j)for j in range(8)];normal=np.array([-math.sin(a),math.cos(a),0])*sign
  for j in range(1,7):
   ids=[0,j,j+1]if sign>0 else[0,j+1,j]
   for ix in ids:p.append(verts[ix]);n.append(normal)
 p=np.array(p);n=np.array(n);M=np.array(M).reshape(4,4).T;p=p@M[:3,:3].T+M[:3,3];n=n@np.linalg.inv(M[:3,:3]);n/=np.linalg.norm(n,axis=1)[:,None];return p,n

def tower():
 a=load('owner0-mesh0');r=byid['owner0-mesh0']['records'];keep=np.ones(len(a['position']),bool);extra=[];families=collections.defaultdict(list)
 # These closed annular solids were authored inside-out. Correct winding and
 # physical normals without moving any vertex or altering the approved landing.
 for rec in r:
  if rec['part'].endswith('/curved-parapet') or rec['part'] in ['S0/helical-masonry-belly','B0/pier-gallery-extension']:
   sl=slice(rec['start'],rec['start']+rec['count']-12);pp=a['position'][sl].astype(float).reshape(-1,3,3);volume=np.einsum('ij,ij->i',pp[:,0],np.cross(pp[:,1],pp[:,2])).sum()/6
   if volume<0:
    for key in a:a[key][sl]=a[key][sl].reshape(-1,3,a[key].shape[1])[:,[0,2,1]].reshape(-1,a[key].shape[1])
    a['normal'][sl]*=-1;audit.append({'correction':'annular body outward normals; original end caps retained','part':rec['part'],'signedVolumeBefore':float(volume),'vertexPositionsUnchanged':True})
 for rec in r:
  if rec['part'].startswith('drum/')and rec['count']==84 and abs(rec['localBounds'][2]-5.2)<.001:families[(rec['part'],tuple(rec['matrix']))].append(rec)
  elif rec['count']==684 and any(s in rec['part']for s in['archivolt','reveal-ring','vault','head']):families[(rec['part'],tuple(rec['matrix']))].append(rec)
 for (part,M),records in families.items():
  ids=np.concatenate([np.arange(v['start'],v['start']+v['count'])for v in records]);keep[ids]=False;inv=np.linalg.inv(np.array(M).reshape(4,4).T);p=a['position'][ids]@inv[:3,:3].T+inv[:3,3];rad=np.linalg.norm(p[:,:2],axis=1);ri,ro=float(rad.min()),float(rad.max());depth=float(np.ptp(p[:,2]));pp,nn=ring(ri,ro,depth,M);extra.append((pp,nn,ids[0]));audit.append({'correction':'continuous arch family','part':part,'oldVertices':len(ids),'newVertices':len(pp),'radialSegments':128,'smoothNormals':True})
 # A single proper entrance in the existing bay 0 rear wall admits the rebuilt
 # radial passage. The main stairs and all gallery arrivals remain unchanged.
 for rec in r:
  if rec['part']=='drum/1/0' and abs(rec['localBounds'][2]-1.4)<.001 and rec['localBounds'][0]>18:
   keep[rec['start']:rec['start']+rec['count']]=False;w=rec['localBounds'][0];side=(w-7)/2
   for dims,c in[((side,19,1.4),(-(7+side)/2,19.5,55)),((side,19,1.4),((7+side)/2,19.5,55)),((7,7,1.4),(0,13.5,55)),((7,3.2,1.4),(0,27.4,55))]:
    pp,nn=box(*dims,c);extra.append((pp,nn,rec['start']))
   audit.append({'correction':'Tower return entrance','part':rec['part'],'opening':[[-3.5,17,54.3],[3.5,25.8,55.7]]})
 # Remove only the outer helical guard in the new arrival opening; keep tread
 # bodies and the inner guard continuous.
 p=a['position'];rad=np.linalg.norm(p[:,[0,2]],axis=1);ang=np.arctan2(p[:,0],p[:,2]);kind=a['aForm'][:,3]
 tris=p.reshape(-1,3,3);mid=tris.mean(1);rr=np.linalg.norm(mid[:,[0,2]],axis=1);aa=np.arctan2(mid[:,0],mid[:,2]);form=kind.reshape(-1,3)[:,0]
 hit=(rr>35.9)&(rr<36.65)&(aa>.045)&(aa<.26)&((form==3)|((np.max(tris[:,:,1],1)-np.min(tris[:,:,1],1))>.7))
 keep[np.repeat(hit,3)]=False;audit.append({'correction':'outer helical guard arrival gap','removedTriangles':int(hit.sum())})
 out={k:[v[keep]]for k,v in a.items()if k not in['aLightUV','aFineLight','aDepthPriority','aTowerCorner']}
 for pp,nn,ref in extra:
  for k in out:
   if k=='position':v=pp
   elif k=='normal':v=nn
   elif k=='aForm':v=np.tile([0,0,0,a[k][ref,3]],(len(pp),1))
   else:v=np.tile(a[k][ref],(len(pp),1))
   out[k].append(v)
 return{k:np.concatenate(v).astype(np.float32)for k,v in out.items()}

def clean(arr,label,tower=False):
 p=arr['position'].reshape(-1,3,3).astype(float);normal=arr['normal'].reshape(-1,3,3).astype(float);edge=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]);area=np.linalg.norm(edge,axis=1);valid=area>1e-9;face=edge/np.maximum(area[:,None],1e-30);flat=(np.max(np.linalg.norm(normal-normal[:,:1],axis=2),axis=1)<1e-5)&valid
 # Canonical authored normals keep almost-coplanar trim on one plane. Group
 # offsets by a bounded geometric tolerance instead of rounding-bin identity.
 groups=collections.defaultdict(list);normal_groups=collections.defaultdict(list);other=np.flatnonzero(~flat&valid);out={k:[v.reshape(-1,3,v.shape[1])[other].reshape(-1,v.shape[1])]for k,v in arr.items()};merged=0;removed=0
 authored=normal.mean(1);authored/=np.maximum(np.linalg.norm(authored,axis=1)[:,None],1e-30)
 for i in np.flatnonzero(flat):
  n=authored[i];h=np.dot(n,p[i].mean(0));axis=np.argmax(np.abs(n));sign=1 if n[axis]>0 else -1;canon=n*sign;hh=h*sign
  key=tuple(np.round(canon,4));normal_groups[key].append((hh,i,sign))
 for key,items in normal_groups.items():
  items.sort();cluster=[];start=None
  for hh,i,sign in items:
   if start is None or hh-start>.002:
    if cluster:groups[(key,start)]=cluster
    cluster=[];start=hh
   cluster.append((i,sign))
  if cluster:groups[(key,start)]=cluster
 for key,items in groups.items():
  if len(items)==1:
   i=items[0][0]
   for k,v in arr.items():out[k].append(v[i*3:i*3+3])
   continue
  reference,orientation=items[0];n=authored[reference]*orientation;h=np.dot(n,p[reference].mean(0));axis=np.argmax(np.abs(n));axes=[i for i in range(3)if i!=axis]
  both={}
  for sign in[-1,1]:
   ids=[i for i,s in items if s==sign];polys=[Polygon(p[i][:,axes])for i in ids];both[sign]=union_all(polys,grid_size=.00002)if polys else Polygon()
  for sign in[-1,1]:
   poly=shapely.simplify(shapely.difference(both[sign],both[-sign],grid_size=.00002),.0001,preserve_topology=True);ref=next((i for i,s in items if s==sign),None)
   if ref is None or poly.is_empty:continue
   tt=constrained_delaunay_triangles(poly);v=[]
   for tr in get_parts(tt):
    xy=np.array(tr.exterior.coords)[:3];xyz=np.zeros((3,3));xyz[:,axes]=xy;xyz[:,axis]=(h-xyz[:,axes]@n[axes])/n[axis]
    if np.dot(np.cross(xyz[1]-xyz[0],xyz[2]-xyz[0]),n*sign)<0:xyz=xyz[[0,2,1]]
    v.append(xyz)
   if not v:continue
   pp=np.concatenate(v);nn=np.tile(n*sign,(len(pp),1))
   for k in out:
    if k=='position':value=pp
    elif k=='normal':value=nn
    elif k=='aForm':value=np.tile([0,0,0,arr[k][ref*3,3]],(len(pp),1))
    else:value=np.tile(arr[k][ref*3],(len(pp),1))
    out[k].append(value)
  merged+=len(items)
 result={k:np.concatenate(v).astype(np.float32)for k,v in out.items()};rp=result['position'].reshape(-1,3,3).astype(float);ok=np.linalg.norm(np.cross(rp[:,1]-rp[:,0],rp[:,2]-rp[:,0]),axis=1)>2e-7;result={k:v[np.repeat(ok,3)]for k,v in result.items()};audit.append({'correction':'coplanar union and interior-face removal','id':label,'sourceTriangles':len(p),'resultTriangles':len(result['position'])//3,'coplanarInputTriangles':merged,'degeneratesRemoved':int((~valid).sum()),'planeTolerance':.002,'polygonGrid':.00002});print('CLEAN',label,len(p),len(result['position'])//3,flush=True);return result

def generated(id):return{k:np.fromfile(O/(id+'-'+k+'.f32'),np.float32).reshape(-1,3)for k in ['position','normal']}
def combine(ids,new=[]):
 arrays=[load(i)for i in ids]+[generated(i)for i in new];return{k:np.concatenate([a[k]for a in arrays])for k in['position','normal']}
def save(id,a,matrix,role):
 attrs={}
 for k,v in a.items():
  file=id+'-'+k+'.f32';v.astype(np.float32).tofile(O/file);attrs[k]={'size':v.shape[1],'file':file,'sha256':hashlib.sha256(v.astype(np.float32).tobytes()).hexdigest()}
 return{'id':id,'role':role,'matrix':matrix,'vertices':len(a['position']),'attributes':attrs}
# Preserve source IDs in separate evidence. Runtime receives cleaned geometry,
# with no legacy UVs, vertex colours or hidden instances for the halls.
T=clean(tower(),'canonical-tower',True);records=[save('tower',T,np.eye(4).T.ravel().tolist(),'tower')]
# Hall geometry is unioned across floor, deck, doorway and craft ownership.
H=clean(combine(['owner3-mesh0','owner4-mesh0','owner4-mesh2'],['owner5-mesh0','hall-side-relief','hall-connector']),'long-hall');records.append(save('hall',H,byid['owner4-mesh0']['matrix'],'hall'))
S=load('owner7-mesh0');p=S['position'];f=S['aForm'];sz=S['aSize'];center=p-f[:,:3];remove=np.zeros(len(p),bool)
for x in[-36,36]:remove|=(abs(center[:,0]-(220+x))<1e-4)&(abs(center[:,2]-16)<1e-4)&(abs(f[:,3]-2)<.001)&(abs(sz[:,1]-88)<.001)
# Clear the real gallery handrail opening where the crossing now arrives,
# instead of introducing a climb over a retained rail.
tri=p.reshape(-1,3,3);mid=tri.mean(1);a=mid-np.array([220,100,0]);small=np.max(sz.reshape(-1,3,3)[:,0],axis=1)<2
rail=(abs(a[:,0]+37.5)<.4)&(a[:,2]>12.5)&(a[:,2]<19.5)&(a[:,1]>44)&(a[:,1]<45.5)&small
remove|=np.repeat(rail,3);longrail=(abs(center[:,0]-182.5)<1e-4)&(abs(center[:,1]-145.1)<1e-4)&(abs(sz[:,2]-132)<1e-4);remove|=longrail;S={k:v[~remove]for k,v in S.items()};audit.append({'correction':'two Stepped Hall crossing columns and arrival-rail opening','removedVertices':int(remove.sum())})
C=load('owner7-mesh2');railparts=[]
for lo,hi in[(0,12.3),(19.7,132)]:
 for w,h,y in[(.14,.14,145.1),(.25,.1,145.15)]:railparts.append(box(w,h,hi-lo,(182.5,y,(lo+hi)/2)))
for z in[12.3,19.7]:
 for w,h,d,y in[(.14,1.1,.14,144.55),(.28,.12,.28,144.06),(.23,.09,.23,145.03)]:railparts.append(box(w,h,d,(182.5,y,z)))
keep=np.ones(len(C['position']),bool)
for member in byid['owner7-mesh2']['members']:
 b=member['box'];cx=(b['min']['x']+b['max']['x'])/2;cz=(b['min']['z']+b['max']['z'])/2
 if min(abs(cx-184),abs(cx-256))<1e-4 and abs(cz-16)<1e-4 and member['label']in['capital echinus','capital abacus','column plinth','column base']:keep[member['firstVertex']:member['firstVertex']+member['vertices']]=False
 if member['label']=='rail coping'and abs(cx-182.5)<.001 and b['max']['z']-b['min']['z']>131:keep[member['firstVertex']:member['firstVertex']+member['vertices']]=False
 if member['label']in['stanchion foot','stanchion collar','rail coping']and abs(cx-182.5)<.45 and 12.5<cz<19.5 and 143.9<b['min']['y']<145.4:keep[member['firstVertex']:member['firstVertex']+member['vertices']]=False
C={k:v[keep]for k,v in C.items()};F=generated('owner8-mesh0');F={k:np.concatenate([F[k],generated('stepped-side-relief')[k]])for k in F};S=clean({k:np.concatenate([S[k],C[k],F[k]]+[v[0 if k=='position'else 1]for v in railparts])for k in ['position','normal']},'stepped-hall');records.append(save('stepped',S,byid['owner7-mesh0']['matrix'],'stepped'))
exec(Path('work/visual-remediation/landing.py').read_text());R=clean(arrival,'return-gallery');records.append(save('return',R,byid['owner7-mesh0']['matrix'],'return'))
# Existing Tower exit jambs remain actual architecture in the outbound chart.
E=clean({k:v for k,v in load('owner2-mesh0').items()if k in['position','normal']},'tower-exit');records.append(save('exit',E,byid['owner2-mesh0']['matrix'],'exit'))
json.dump(records,open(O/'scene.json','w'),indent=2);json.dump(audit,open(W/'geometry-corrections.json','w'),indent=2);print('GEOMETRY COMPLETE',flush=True)
