import bpy,bmesh,os,json,math,numpy as np
ROOT=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'tower-prepared.blend'));s=bpy.context.scene
prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU'
obj=bpy.data.objects['Locked architecture 0'];mesh=obj.data
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=8/8192);bpy.ops.object.mode_set(mode='OBJECT')
source=json.load(open(os.path.join(ROOT,'scene.json')))['meshes'][0];pos=np.fromfile(os.path.join(ROOT,source['positions']['file']),np.float32).reshape(-1,3);nor=np.fromfile(os.path.join(ROOT,source['normals']['file']),np.float32).reshape(-1,3);n=len(pos)
flip_faces=set()
for record in source['records']:
 if record['part'].endswith('/curved-parapet') or record['part']=='B0/pier-gallery-extension':flip_faces.update(range(record['start']//3,(record['start']+record['count'])//3))
# The approved double-sided renderer views these inward-wound sectors from
# their back side. The bake copy must sample their physical exterior too.
bm=bmesh.new();bm.from_mesh(mesh);layer=bm.faces.layers.int['SourceFace'];bmesh.ops.reverse_faces(bm,faces=[f for f in bm.faces if f[layer] in flip_faces]);bm.to_mesh(mesh);bm.free();mesh.update()
for face in flip_faces:nor[face*3:face*3+3]*=-1
print('BAKE_EXTERIOR_FACES',len(flip_faces),flush=True)
faces=np.empty(len(mesh.polygons),np.int32);mesh.attributes['SourceFace'].data.foreach_get('value',faces);indices=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',indices);v=np.empty(len(mesh.vertices)*3,np.float32);mesh.vertices.foreach_get('co',v);after=v.reshape(-1,3)[indices].reshape(-1,3,3);before=pos.reshape(-1,3,3)[faces];match=np.all(after[:,:,None,:]==before[:,None,:,:],axis=3);assert np.all(match.any(2));correspondence=(faces[:,None]*3+np.argmax(match,axis=2)).ravel();mesh.normals_split_custom_set(nor[correspondence].tolist())
uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv);ordered=np.zeros((n,2),np.float32);ordered[correspondence]=uv.reshape(-1,2);ordered.tofile(os.path.join(ROOT,'tower-uv.f32'))
# Trace from a small external cage onto the exact approved source surfaces.
# This avoids same-surface ray-origin self-intersection at welded curved sectors.
sourcepos=pos.copy().reshape(-1,3,3);sourcenor=nor.copy().reshape(-1,3,3)
for f in flip_faces:sourcepos[f]=sourcepos[f,[0,2,1]];sourcenor[f]=sourcenor[f,[0,2,1]]
hi=bpy.data.meshes.new('Approved source, same surfaces with exterior bake orientation');hi.vertices.add(n);hi.vertices.foreach_set('co',sourcepos.ravel());hi.loops.add(n);hi.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32));hi.polygons.add(n//3);hi.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32));hi.polygons.foreach_set('loop_total',np.full(n//3,3,dtype=np.int32));hi.polygons.foreach_set('use_smooth',np.ones(n//3,dtype=bool));hi.update();hi.normals_split_custom_set_from_vertices(sourcenor.reshape(-1,3).tolist());high=bpy.data.objects.new('Exact source for radiance transfer',hi);s.collection.objects.link(high);hi.materials.append(mesh.materials[0]);high.select_set(True);obj.select_set(True);bpy.context.view_layer.objects.active=obj
s.render.bake.use_selected_to_active=True;s.render.bake.cage_extrusion=.025;s.render.bake.max_ray_distance=.10;s.render.bake.margin=2;s.render.bake.use_clear=True
s.cycles.samples=96
print('REBAKE_START',flush=True);bpy.ops.object.bake(type='COMBINED');image=next(n.image for n in mesh.materials[0].node_tree.nodes if n.type=='TEX_IMAGE');image.save_render(os.path.join(ROOT,'tower-light.png'),scene=s);print('REBAKE_DONE',flush=True)
