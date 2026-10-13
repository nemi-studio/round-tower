"""Refresh corrected source faces in prepared scenes without unwrapping again."""
import bpy,json,numpy as np
from pathlib import Path
W=Path('work/visual-remediation');G=W/'geometry';records={r['id']:r for r in json.load(open(G/'scene.json'))};route=json.load(open(W/'new-path.json'))
off=np.eye(4);off[:3,3]=[220,100,0];J=np.array(route['joinMatrix']).reshape(4,4).T;room3=np.array(records['stepped']['matrix']).reshape(4,4).T@off
for group in['tower','hall','stepped','return']:
 bpy.ops.wm.open_mainfile(filepath=str(W/(group+'-prepared.blend')))
 for obj in list(bpy.data.objects):
  if obj.type!='MESH':continue
  rec=records[obj.name];M=np.array(rec['matrix']).reshape(4,4).T
  if group=='tower'and obj.name=='return':M=J@np.linalg.inv(off)
  if group=='return'and obj.name=='tower':M=room3@np.linalg.inv(J)
  attrs={k:np.fromfile(G/a['file'],np.float32).reshape(-1,a['size'])for k,a in rec['attributes'].items()}
  p=(np.einsum('ij,kj->ik',attrs['position'].astype(float),M[:3,:3])+M[:3,3]).astype(np.float32);n=np.einsum('ij,kj->ik',attrs['normal'].astype(float),M[:3,:3]).astype(np.float32);count=len(p);assert np.isfinite(p).all()and np.isfinite(n).all(),(group,obj.name,'Non-finite prepared source')
  old=obj.data;mesh=bpy.data.meshes.new(obj.name+' corrected reveals');mesh.vertices.add(count);mesh.vertices.foreach_set('co',p.ravel());mesh.loops.add(count);mesh.loops.foreach_set('vertex_index',np.arange(count,dtype=np.int32));mesh.polygons.add(count//3);mesh.polygons.foreach_set('loop_start',np.arange(0,count,3,dtype=np.int32));mesh.polygons.foreach_set('loop_total',np.full(count//3,3,dtype=np.int32));mesh.polygons.foreach_set('use_smooth',np.max(np.linalg.norm(n.reshape(-1,3,3)-n.reshape(-1,3,3)[:,:1],axis=2),axis=1)>1e-5);mesh.update();mesh.normals_split_custom_set_from_vertices(n.tolist());uv=mesh.uv_layers.new(name='Lightmap');uv.data.foreach_set('uv',attrs['aLightUV'].ravel());uv.active_render=True
  for material in old.materials:mesh.materials.append(material)
  obj.data=mesh
  if old.users==0:bpy.data.meshes.remove(old)
 bpy.ops.wm.save_as_mainfile(filepath=str(W/(group+'-prepared.blend')))
 print('PREPARED_SOURCE_REFRESHED',group,flush=True)
