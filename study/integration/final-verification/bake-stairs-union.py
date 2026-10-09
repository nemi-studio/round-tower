import bpy,bmesh,os,json,numpy as np
W=os.path.abspath('work/p15-final');bpy.ops.wm.open_mainfile(filepath=W+'/tower-allocated.blend');s=bpy.context.scene
prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU';s.cycles.samples=256;s.cycles.adaptive_threshold=.004
high=bpy.data.objects['Locked architecture 0'];src=json.load(open(W+'/scene.json'))['meshes'][0];pos=np.fromfile(W+'/canonical-tower-positions.f32',np.float32).reshape(-1,3);nor=np.fromfile(W+'/canonical-tower-normals.f32',np.float32).reshape(-1,3)
ids=np.concatenate([np.arange(r['start'],r['start']+r['count'])for r in src['records']if r['part'].startswith('flight/') or any(r['part'].startswith('S'+str(i)+'/') and ('masonry-parapet' in r['part'] or 'single-gallery-guard' in r['part']) for i in [1,2,3,4])]);p=pos[ids];n=nor[ids];count=len(p)
mesh=bpy.data.meshes.new('Exact approved stair faces');mesh.vertices.add(count);mesh.vertices.foreach_set('co',p.ravel());mesh.loops.add(count);mesh.loops.foreach_set('vertex_index',np.arange(count));mesh.polygons.add(count//3);mesh.polygons.foreach_set('loop_start',np.arange(0,count,3));mesh.polygons.foreach_set('loop_total',np.full(count//3,3));mesh.polygons.foreach_set('use_smooth',np.ones(count//3,dtype=bool));mesh.update();mesh.normals_split_custom_set_from_vertices(n.tolist());mesh.attributes.new('SourceFace','INT','FACE').data.foreach_set('value',np.arange(count//3,dtype=np.int32))
obj=bpy.data.objects.new('Fine stair light receiver',mesh);s.collection.objects.link(obj);mat=high.data.materials[0].copy();mesh.materials.append(mat)
for node in list(mat.node_tree.nodes):
 if node.type=='TEX_IMAGE':mat.node_tree.nodes.remove(node)
image=bpy.data.images.new('Fine stair irradiance',4096,4096,alpha=True,float_buffer=True);node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;mat.node_tree.nodes.active=node
for role in ['shadow','diffuse','glossy','transmission','volume_scatter']:setattr(obj,'visible_'+role,False)
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
bm=bmesh.new();bm.from_mesh(mesh);canonical={};weld={}
for v in bm.verts:
 key=tuple(v.co)
 if key in canonical:weld[v]=canonical[key]
 else:canonical[key]=v
bmesh.ops.weld_verts(bm,targetmap=weld);bm.to_mesh(mesh);bm.free();mesh.update()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.151917,island_margin=0.);bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=6/4096);bpy.ops.object.mode_set(mode='OBJECT')
faces=np.empty(len(mesh.polygons),np.int32);mesh.attributes['SourceFace'].data.foreach_get('value',faces);vi=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',vi);vertices=np.empty(len(mesh.vertices)*3,np.float32);mesh.vertices.foreach_get('co',vertices);after=vertices.reshape(-1,3)[vi].reshape(-1,3,3);before=p.reshape(-1,3,3)[faces];match=np.all(after[:,:,None,:]==before[:,None,:,:],axis=3);assert np.all(match.any(2));order=(faces[:,None]*3+match.argmax(2)).ravel();mesh.normals_split_custom_set(n[order].tolist());uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv);ordered=np.zeros((count,2),np.float32);ordered[order]=uv.reshape(-1,2);np.column_stack([ids,ordered]).astype(np.float32).tofile(W+'/stairs-uv.f32')
high.select_set(True);obj.select_set(True);s.render.bake.use_selected_to_active=True;s.render.bake.cage_extrusion=.025;s.render.bake.max_ray_distance=.10;s.render.bake.margin=4;s.render.bake.margin_type='EXTEND';s.render.bake.use_clear=True
# Light-transport copy only: union each flight's overlapping tread/body solids.
# The live mesh remains byte-for-byte unchanged. This removes internal and
# coincident shadow casters without moving the exterior architectural boundary.
flight_faces=set();union_sources=[]
for part in ['flight/1','flight/2','flight/3','flight/4']:
 records=[r for r in src['records']if r['part']==part]
 for r in records:flight_faces.update(range(r['start']//3,(r['start']+r['count'])//3))
 operands=bpy.data.collections.new(part+' bake union operands');s.collection.children.link(operands);blocks=[]
 for j,r in enumerate(records):
  points=pos[r['start']:r['start']+r['count']];verts,inv=np.unique(points,axis=0,return_inverse=True);m=bpy.data.meshes.new(part+' exact block');m.from_pydata(verts.tolist(),[],inv.reshape(-1,3).tolist());m.update();o=bpy.data.objects.new(part+' block '+str(j),m);operands.objects.link(o);blocks.append(o)
 base=blocks.pop();operands.objects.unlink(base);s.collection.objects.link(base);base.data.materials.append(high.data.materials[0]);bpy.context.view_layer.objects.active=base;base.select_set(True)
 modifier=base.modifiers.new('Exact construction union for light transport','BOOLEAN');modifier.operation='UNION';modifier.solver='EXACT';modifier.operand_type='COLLECTION';modifier.collection=operands
 bpy.ops.object.modifier_apply(modifier=modifier.name)
 for o in blocks:bpy.data.objects.remove(o,do_unlink=True)
 bpy.data.collections.remove(operands);union_sources.append(base);print('UNION',part,len(base.data.polygons),flush=True)
bm=bmesh.new();bm.from_mesh(high.data);layer=bm.faces.layers.int['SourceFace'];bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[layer]in flight_faces],context='FACES');bm.to_mesh(high.data);bm.free();high.data.update()
bpy.ops.object.select_all(action='DESELECT');high.select_set(True)
for o in union_sources:o.select_set(True)
obj.select_set(True);bpy.context.view_layer.objects.active=obj

print('STAIR_BAKE_START',count,flush=True);bpy.ops.object.bake(type='COMBINED');s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='16';image.save_render(W+'/stairs-union-light.png',scene=s);print('STAIR_BAKE_DONE',flush=True)
json.dump({'atlasSize':4096,'samples':256,'corners':count,'method':'Exact stair surfaces; uniform chart texel scale; isolated receiver; same lights, material, bounce and exposure as Tower','paddingPixels':6},open(W+'/stairs-light.json','w'),indent=2)
