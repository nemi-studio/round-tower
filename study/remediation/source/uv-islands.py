import numpy as np

def islands(mesh):
 n=len(mesh.loops);nf=len(mesh.polygons);uv=np.empty(n*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);vertices=np.empty(n,np.int32);mesh.loops.foreach_get('vertex_index',vertices);parent=list(range(nf));keys={}
 def root(a):
  while parent[a]!=a:parent[a]=parent[parent[a]];a=parent[a]
  return a
 for i,(v,xy)in enumerate(zip(vertices,uv)):
  key=(int(v),round(float(xy[0]),6),round(float(xy[1]),6));f=i//3
  if key in keys:parent[root(f)]=root(keys[key])
  else:keys[key]=f
 groups={}
 for i in range(nf):groups.setdefault(root(i),[]).append(i)
 out=[]
 for ids in groups.values():
  ids=np.array(ids);u=uv.reshape(-1,3,2)[ids].astype(float);area=abs((u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0])).sum()/2
  edges={}
  for fi in ids:
   for a,b in[(0,1),(1,2),(2,0)]:
    key=tuple(sorted((int(vertices[fi*3+a]),int(vertices[fi*3+b]))));edges[key]=edges.get(key,[0,float(np.linalg.norm(uv[fi*3+a]-uv[fi*3+b]))]);edges[key][0]+=1
  perimeter=sum(l for count,l in edges.values()if count==1);width=2*area/max(perimeter,1e-20);out.append({'faces':ids,'width':width,'area':area})
 return uv,out

def minimum_footprints(objects,atlas,target=4):
 import bpy
 # Smart projection can collapse a very small face inside an otherwise valid
 # island. Give that face its own physical projection before the minimum-span
 # and padding pass; enlarging the whole island would not repair a zero area.
 detached=[]
 for obj in objects:
  mesh=obj.data;uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2)
  vi=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',vi);xyz=np.empty(len(mesh.vertices)*3,np.float32);mesh.vertices.foreach_get('co',xyz);xyz=xyz.reshape(-1,3)[vi].reshape(-1,3,3).astype(float)
  u=uv.astype(float);area=abs((u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0]));repaired=[]
  for fi in np.flatnonzero(area<1e-14):
   p=xyz[fi];e=p[1]-p[0];length=np.linalg.norm(e);normal=np.cross(e,p[2]-p[0]);nn=np.linalg.norm(normal)
   if length<1e-12 or nn<1e-12:continue
   along=e/length;across=np.cross(normal/nn,along);local=np.array([[0.,0.],[length,0.],[np.dot(p[2]-p[0],along),np.dot(p[2]-p[0],across)]])
   span=np.ptp(local,axis=0);local/=np.maximum(span,1e-14);uv[fi]=local*(target/atlas)+[2+len(repaired)*.01,2];repaired.append(int(fi))
  mesh.uv_layers.active.data.foreach_set('uv',uv.ravel());detached.append({'object':obj.name,'collapsedFacesReprojected':repaired})
 def dimensions(points):
  centre=points.mean(0);q=points-centre;_,basis=np.linalg.eigh(np.einsum('ij,ik->jk',q,q));local=np.einsum('ij,jk->ik',q,basis);return centre,basis,local,np.ptp(local,axis=0)
 stats=[]
 for iteration in range(3):
  for obj in objects:
   uv,groups=islands(obj.data);before=[]
   xyz=np.empty(len(obj.data.vertices)*3,np.float32);obj.data.vertices.foreach_get('co',xyz);vi=np.empty(len(obj.data.loops),np.int32);obj.data.loops.foreach_get('vertex_index',vi);xyz=xyz.reshape(-1,3)[vi].astype(float)
   for g in groups:
    ids=(g['faces'][:,None]*3+np.arange(3)).ravel();centre,basis,local,extent=dimensions(uv[ids].astype(float));before.append(float(extent.min()*atlas))
    if extent.min()<1e-9:
     physical=xyz[ids]-xyz[ids].mean(0);_,_,axes=np.linalg.svd(physical,full_matrices=False);projected=np.einsum('ij,kj->ik',physical,axes[:2]);span=np.ptp(projected,axis=0)
     if span.min()>1e-14:
      uv[ids]=centre+projected/np.maximum(span,1e-14)*np.array([max(extent.max(),target/atlas),target/atlas]);centre,basis,local,extent=dimensions(uv[ids].astype(float))
    # Narrow charts need a real raster footprint; stretch the lighting chart
    # across its narrow axis without magnifying its long dimension.
    factor=np.maximum(1,target/np.maximum(extent*atlas,1e-10));uv[ids]=centre+np.einsum('ij,kj->ik',local*factor,basis)
   obj.data.uv_layers.active.data.foreach_set('uv',uv.ravel());stats.append({'object':obj.name,'iteration':iteration,'islands':len(groups),'minimumBefore':min(before),'belowTarget':int(sum(x<target for x in before))})
  bpy.ops.object.select_all(action='DESELECT')
  for obj in objects:obj.select_set(True)
  bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=8/atlas,udim_source='ACTIVE_UDIM',scale=True);bpy.ops.object.mode_set(mode='OBJECT')
 final=[]
 for obj in objects:
  uv,groups=islands(obj.data);widths=np.array([dimensions(uv[(g['faces'][:,None]*3+np.arange(3)).ravel()].astype(float))[3].min()*atlas for g in groups]);final.append({'object':obj.name,'islands':len(groups),'widthQuantiles':np.percentile(widths,[0,1,5,50,95,100]).tolist(),'belowOnePixel':int(sum(widths<1)),'belowTwoPixels':int(sum(widths<2))})
 print('MINIMUM_UV_FOOTPRINT',final,flush=True)
 return {'targetMinimumChartSpanPixels':target,'marginPixels':8,'detachedCollapsedFaces':detached,'iterations':stats,'final':final}
