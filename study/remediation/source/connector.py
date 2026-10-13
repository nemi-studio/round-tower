from pathlib import Path
import json,numpy as np
from shapely import LineString,box,constrained_delaunay_triangles,get_parts
from shapely.geometry.polygon import orient
W=Path('work/visual-remediation');G=W/'geometry';H=np.linalg.inv(np.array(next(r['matrix']for r in json.load(open(G/'scene.json'))if r['id']=='hall')).reshape(4,4).T);samples=json.load(open(W/'clearance-path.json'))['samples'];P=np.array([(H@np.r_[s['world'],1])[:3]-[220,100,0]for s in samples if 218<=s['t']<=258][::24]);line=LineString(P[:,[0,2]]);clip=box(-100,-10.95,100,-1.05);inside=line.buffer(3.4,cap_style='flat',join_style='round',quad_segs=32).intersection(clip);outside=line.buffer(4.0,cap_style='flat',join_style='round',quad_segs=32).intersection(clip);walls=outside.difference(inside);p=[];n=[]
def tri(v,normal=None):
 v=np.array(v);normal=np.cross(v[1]-v[0],v[2]-v[0])if normal is None else np.array(normal,dtype=float);length=np.linalg.norm(normal)
 if length<1e-10:return
 normal/=length
 if np.dot(np.cross(v[1]-v[0],v[2]-v[0]),normal)<0:v=v[[0,2,1]]
 p.extend(v+[220,100,0]);n.extend([normal]*3)
def solid(poly,low,high):
 for part in get_parts(poly):
  part=orient(part,sign=1)
  for t in get_parts(constrained_delaunay_triangles(part)):
   a=np.array(t.exterior.coords)[:3];tri(np.c_[a[:,0],np.full(3,high),a[:,1]],[0,1,0]);tri(np.c_[a[:,0],np.full(3,low),a[:,1]],[0,-1,0])
  for ring in[part.exterior,*part.interiors]:
   a=list(ring.coords)
   for u,v in zip(a,a[1:]):
    q=[[u[0],high,u[1]],[v[0],high,v[1]],[v[0],low,v[1]],[u[0],low,u[1]]];tri([q[i]for i in[0,1,2]]);tri([q[i]for i in[0,2,3]])
solid(outside,35.3,36);solid(walls,35.3,45.7);solid(outside,45.5,46.2)
for k,v in [('position',p),('normal',n)]:np.array(v,np.float32).tofile(G/('hall-connector-'+k+'.f32'))
print('CONTINUOUS CONNECTOR',len(p)//3,'triangles')
