import bpy,bmesh,os,json,math,numpy as np
ROOT=os.path.abspath('work/tower-integration');OUT=os.path.abspath('work/p15-final');bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'tower-prepared.blend'));s=bpy.context.scene
prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU'
obj=bpy.data.objects['Locked architecture 0'];mesh=obj.data
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=2/8192);bpy.ops.object.mode_set(mode='OBJECT')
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
# Keep a minimum four-texel short axis on every UV chart. Thin construction
# members must receive real samples instead of borrowing adjacent-chart tone.
uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
keys=np.column_stack((indices,uv.view(np.uint32).astype(np.int64)))
_,uid=np.unique(keys,axis=0,return_inverse=True)
parent=np.arange(len(mesh.polygons));edges={}
def root(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
for fi,tri in enumerate(uid.reshape(-1,3)):
 for j in range(3):
  edge=tuple(sorted((int(tri[j]),int(tri[(j+1)%3]))))
  if edge in edges:
   a=root(fi);b=root(edges[edge]);parent[a]=b
  else:edges[edge]=fi
roots=np.array([root(i) for i in range(len(parent))]);groups={}
for fi,r in enumerate(roots):groups.setdefault(int(r),[]).extend((fi*3,fi*3+1,fi*3+2))
groups=[np.array(g) for g in groups.values()]
for iteration in range(5):
 mesh.uv_layers.active.data.foreach_get('uv',uv.ravel())
 adjusted=0
 for g in groups:
  points=uv[g];span=np.ptp(points,axis=0);short=min(span)
  if short>1e-12 and short*8192<4:
   centre=(points.max(0)+points.min(0))*.5;uv[g]=centre+(points-centre)*(4.25/(short*8192));adjusted+=1
 mesh.uv_layers.active.data.foreach_set('uv',uv.ravel())
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=2/8192);bpy.ops.object.mode_set(mode='OBJECT')
 print('UV_MINIMUM',iteration,adjusted,len(groups),flush=True)
 if not adjusted:break

uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv);ordered=np.zeros((n,2),np.float32);ordered[correspondence]=uv.reshape(-1,2);ordered.tofile(os.path.join(OUT,'tower-uv.f32'))

# Bake the single corrected surface directly. No coincident transfer mesh or cage.
s.render.bake.use_selected_to_active=False
s.render.bake.margin=2
s.render.bake.margin_type='EXTEND'
s.render.bake.use_clear=True
s.cycles.samples=256
s.cycles.adaptive_threshold=.004
s.cycles.seed=3003
s.cycles.use_denoising=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'tower-allocated.blend'))
print('DIRECT_BAKE_START',flush=True)
bpy.ops.object.bake(type='COMBINED')
image=next(n.image for n in mesh.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='16'
image.save_render(os.path.join(OUT,'tower-allocated.png'),scene=s)
meta=json.load(open(os.path.join(ROOT,'tower-light.json')))
meta.update(samples=256,transfer={'method':'single-surface direct radiance bake; no cage or coincident source','atlasGutterPixels':2,'bakeMarginPixels':2,'marginType':'EXTEND','minimumChartShortAxis':4,'adaptiveThreshold':.004,'geometry':'source positions and normals unchanged in renderer; exterior orientation on bake copy only'})
json.dump(meta,open(os.path.join(OUT,'tower-light.json'),'w'),indent=2)
print('DIRECT_BAKE_DONE',flush=True)
