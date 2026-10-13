# Continue the existing helical tread rhythm through the radial arrival.
# This makes a physical stepped joint instead of intersecting two floor skins.
route=json.load(open(W/'new-path.json'));J=np.array(route['joinMatrix']).reshape(4,4).T;inv=np.linalg.inv(J);points=route['points'];d0=route['nodes'][9]['distance']-2;d1=route['nodes'][10]['distance']+2.4
pathpoints=[np.array(v['p'])for v in points if d0<=v['d']<=d1];left=[];right=[]
for i,p in enumerate(pathpoints):
 v=pathpoints[min(i+1,len(pathpoints)-1)]-pathpoints[max(0,i-1)];v[1]=0;v/=np.linalg.norm(v);r=np.array([v[2],0,-v[0]])
 left.append((J@np.r_[p-r*3.0,1])[[0,2]]);right.append((J@np.r_[p+r*3.0,1])[[0,2]])
footprint=Polygon(left+right[::-1]).buffer(0);extraP=[];extraN=[]
def tri(v,n):extraP.extend(v);extraN.extend([n]*3)
for k in range(205):
 a=-.45+k*.018;y=16-(a-.43)*9.5-1.9+.15
 angles=np.linspace(a-.009,a+.009,4);outer=[(42.001*math.sin(v),42.001*math.cos(v))for v in angles];inner=[(36.29*math.sin(v),36.29*math.cos(v))for v in angles[::-1]];poly=Polygon(outer+inner).intersection(footprint)
 if poly.is_empty:continue
 for part in get_parts(poly):
  from shapely.geometry.polygon import orient
  part=orient(part,sign=1.0)
  if part.area<1e-5:continue
  for piece in get_parts(constrained_delaunay_triangles(part)):
   xy=np.array(piece.exterior.coords)[:3];top=np.c_[xy[:,0],np.full(3,y),xy[:,1]]
   if np.cross(top[1]-top[0],top[2]-top[0])[1]<0:top=top[[0,2,1]]
   tri(top,[0,1,0]);bottom=top.copy();bottom[:,1]=12.5;tri(bottom[[0,2,1]],[0,-1,0])
  pts=list(part.exterior.coords)
  for u,v in zip(pts,pts[1:]):
   q=np.array([[u[0],y,u[1]],[v[0],y,v[1]],[v[0],12.5,v[1]],[u[0],12.5,u[1]]]);n=np.cross(q[1]-q[0],q[2]-q[0]);n/=np.linalg.norm(n);tri(q[[0,1,2]],n);tri(q[[0,2,3]],n)
p=np.array(extraP)@inv[:3,:3].T+inv[:3,3]+[220,100,0];n=np.array(extraN)@inv[:3,:3].T;base=generated('return-gallery');arrival={'position':np.concatenate([base['position'],p]).astype(np.float32),'normal':np.concatenate([base['normal'],n]).astype(np.float32)}
print('JOINED_TREADS',len(p)//3,flush=True)
