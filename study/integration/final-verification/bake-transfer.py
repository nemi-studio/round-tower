import bpy,os,json,numpy as np
ROOT=os.path.abspath('work/tower-integration');OUT=os.path.abspath('work/p15-final')
bpy.ops.wm.open_mainfile(filepath=OUT+'/tower-allocated.blend');s=bpy.context.scene
prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for device in prefs.devices:device.use=device.type=='METAL'
s.cycles.device='GPU'
obj=bpy.data.objects['Locked architecture 0'];mesh=obj.data
source=json.load(open(ROOT+'/scene.json'))['meshes'][0]
pos=np.fromfile(ROOT+'/'+source['positions']['file'],np.float32).reshape(-1,3);nor=np.fromfile(ROOT+'/'+source['normals']['file'],np.float32).reshape(-1,3);n=len(pos)
flip_faces=set()
for record in source['records']:
 if record['part'].endswith('/curved-parapet') or record['part']=='B0/pier-gallery-extension':flip_faces.update(range(record['start']//3,(record['start']+record['count'])//3))
for face in flip_faces:nor[face*3:face*3+3]*=-1
# The UV receiver must never shadow or bounce against its coincident source.
for role in ['shadow','diffuse','glossy','transmission','volume_scatter']:setattr(obj,'visible_'+role,False)
# Trace from a small external cage onto the exact approved source surfaces.
# This avoids same-surface ray-origin self-intersection at welded curved sectors.
sourcepos=pos.copy().reshape(-1,3,3);sourcenor=nor.copy().reshape(-1,3,3)
for f in flip_faces:sourcepos[f]=sourcepos[f,[0,2,1]];sourcenor[f]=sourcenor[f,[0,2,1]]
hi=bpy.data.meshes.new('Approved source, same surfaces with exterior bake orientation');hi.vertices.add(n);hi.vertices.foreach_set('co',sourcepos.ravel());hi.loops.add(n);hi.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32));hi.polygons.add(n//3);hi.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32));hi.polygons.foreach_set('loop_total',np.full(n//3,3,dtype=np.int32));hi.polygons.foreach_set('use_smooth',np.ones(n//3,dtype=bool));hi.update();hi.normals_split_custom_set_from_vertices(sourcenor.reshape(-1,3).tolist());high=bpy.data.objects.new('Exact source for radiance transfer',hi);s.collection.objects.link(high);hi.materials.append(mesh.materials[0]);high.select_set(True);obj.select_set(True);bpy.context.view_layer.objects.active=obj
s.render.bake.use_selected_to_active=True;s.render.bake.cage_extrusion=.025;s.render.bake.max_ray_distance=.10;s.render.bake.margin=2;s.render.bake.use_clear=True
s.cycles.samples=256
print('REBAKE_START',flush=True);bpy.ops.object.bake(type='COMBINED');image=next(n.image for n in mesh.materials[0].node_tree.nodes if n.type=='TEX_IMAGE');image.save_render(os.path.join(OUT,'tower-transfer.png'),scene=s);print('REBAKE_DONE',flush=True)
