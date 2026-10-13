import numpy as np,json
from pathlib import Path
from shapely import LineString,union_all,polygonize,get_parts,constrained_delaunay_triangles
G=Path('work/visual-remediation/geometry');lines=[LineString(np.round(np.array(a)[:,:2],5))for a in json.load(open(G/'return-entry-edges.json'))];network=union_all(lines,grid_size=.0001);polys=list(get_parts(polygonize(list(get_parts(network)))));caps=[]
for poly in polys:
 if not poly.interiors and poly.area>25:continue
 for p in get_parts(constrained_delaunay_triangles(poly)):
  xy=np.array(p.exterior.coords)[:3];v=np.c_[xy,np.full(3,-1.05)]+[220,100,0]
  if np.cross(v[1]-v[0],v[2]-v[0])[2]<0:v=v[[0,2,1]]
  caps.append(v)
assert caps,[(p.area,len(p.interiors))for p in polys]
for k,v in [('position',np.array(caps)),('normal',np.tile([0,0,1],(len(caps),3,1)))]:
 f=G/('return-gallery-'+k+'.f32');a=np.fromfile(f,np.float32).reshape(-1,3);np.concatenate([a,v.reshape(-1,3)]).astype(np.float32).tofile(f)
print('CAPS',len(caps),'polygons',[(p.area,len(p.interiors))for p in polys])
