import bpy,json,numpy as np,math,os,sys,hashlib
from pathlib import Path
from mathutils import Matrix,Vector
W=Path('work/visual-remediation');O=W/'lighting-study';O.mkdir(exist_ok=True);views=json.load(open(W/'lighting-cameras.json'));presets=json.load(open(W/'lighting-presets.json'));route=json.load(open(W/'new-path.json'));records=json.load(open(W/'geometry/scene.json'));groups=sys.argv[sys.argv.index('--')+1:]if '--'in sys.argv else[r['group']for r in views]
for view in views:
 group=view['group']
 if group not in groups:continue
 for index,(name,preset)in enumerate(presets.items()):
  if os.environ.get('LIGHTING_SKIP_CURRENT')=='1'and index==0 and group!='return':continue
  bpy.ops.wm.open_mainfile(filepath=str(W/(group+'-prepared.blend')));s=bpy.context.scene;s.cycles.samples=192;s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.005;s.cycles.seed=3003;s.cycles.device='GPU'
  prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
  for d in prefs.devices:d.use=d.type=='METAL'
  # Use the exact current source buffers; secondary overlap geometry may have
  # changed since a primary room's UV preparation. UVs are not sampled by these
  # physical study plates, but geometry and supplied normals must match.
  off=np.eye(4);off[:3,3]=[220,100,0];J=np.array(route['joinMatrix']).reshape(4,4).T;room3=np.array(next(r for r in records if r['id']=='stepped')['matrix']).reshape(4,4).T@off
  for rec in records:
   key=rec['id'];old=bpy.data.objects.get(key)
   if old is None or old.type!='MESH':continue
   P=np.fromfile(W/'geometry'/rec['attributes']['position']['file'],np.float32).reshape(-1,3);N=np.fromfile(W/'geometry'/rec['attributes']['normal']['file'],np.float32).reshape(-1,3);M=np.array(rec['matrix']).reshape(4,4).T
   if group=='tower'and key=='return':M=J@np.linalg.inv(off)
   if group=='return'and key=='tower':M=room3@np.linalg.inv(J)
   P=(np.einsum('ij,kj->ik',P.astype(float),M[:3,:3])+M[:3,3]).astype(np.float32);N=np.einsum('ij,kj->ik',N.astype(float),M[:3,:3]).astype(np.float32);assert np.isfinite(P).all()and np.isfinite(N).all(),('Non-finite study buffers',group,key);count=len(P);mesh=bpy.data.meshes.new(key+' current');mesh.vertices.add(count);mesh.vertices.foreach_set('co',P.ravel());mesh.loops.add(count);mesh.loops.foreach_set('vertex_index',np.arange(count,dtype=np.int32));mesh.polygons.add(count//3);mesh.polygons.foreach_set('loop_start',np.arange(0,count,3,dtype=np.int32));mesh.polygons.foreach_set('loop_total',np.full(count//3,3,dtype=np.int32));mesh.polygons.foreach_set('use_smooth',np.max(np.linalg.norm(N.reshape(-1,3,3)-N.reshape(-1,3,3)[:,:1],axis=2),axis=1)>1e-5);mesh.update();mesh.normals_split_custom_set_from_vertices(N.tolist());mesh.materials.append(old.data.materials[0]);old.data=mesh
  # All comparisons use the corrected emitter clearance. These are invisible
  # architectural area sources, fully within the vault, not emissive surfaces.
  if group in['tower','return']:
   off=np.eye(4);off[:3,3]=[220,100,0];M=np.array(route['joinMatrix']).reshape(4,4).T if group=='tower'else np.array(next(r for r in records if r['id']=='stepped')['matrix']).reshape(4,4).T@off
   for o in bpy.data.objects:
    if o.type=='LIGHT'and o.name.startswith('Return reflected '):
     d=float(o.name.rsplit(' ',1)[1]);p=min(route['points'],key=lambda p:abs(p['d']-d))['p'];a=Vector((p[0],p[1]+3.1,p[2]));b=a-Vector((0,7,0));o.location=Matrix(M.tolist())@a;o.rotation_euler=(Matrix(M.tolist())@b-o.location).to_track_quat('-Z','Y').to_euler()
  s.world.node_tree.nodes['Background'].inputs[1].default_value=preset['world']
  for key,values in preset['lights'].items():
   o=bpy.data.objects.get(key)
   if o is None:continue
   for k,v in values.items():
    if k in ['energy','size']:setattr(o.data,k,v)
   if 'position'in values:
    if key.startswith('Tower '):LM=np.eye(4)if group=='tower'else room3@np.linalg.inv(J);a=Vector(values['position']);b=Vector(values['target'])
    else:LM=np.array(next(r for r in records if r['id']==group)['matrix']).reshape(4,4).T;a=Vector(np.array(values['position'])+[220,100,0]);b=Vector(np.array(values['target'])+[220,100,0])
    o.location=Matrix(LM.tolist())@a;o.rotation_euler=(Matrix(LM.tolist())@b-o.location).to_track_quat('-Z','Y').to_euler()
  c=bpy.data.cameras.new('Locked study view');o=bpy.data.objects.new('Locked study view',c);s.collection.objects.link(o);o.matrix_world=Matrix(np.array(view['world']).reshape(4,4).T.tolist());c.sensor_fit='VERTICAL';c.sensor_height=36;c.lens=36/(2*math.tan(math.radians(view['fov'])/2));c.clip_start=.14;c.clip_end=900;s.camera=o
  s.render.resolution_x=1280;s.render.resolution_y=720;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='8';s.render.filepath=str(O/(group+'-'+str(index)+'.png'));print('STUDY_START',group,name,flush=True);bpy.ops.render.render(write_still=True);print('STUDY_COMPLETE',group,name,flush=True)
json.dump({'method':'Direct static Cycles physical-lighting plates on the corrected geometry. Same camera, material, exposure, sampling and output size in all columns. CURRENT is the current lighting setup recomputed on the same corrected scene; its known lightmap artefacts are not reproduced. No runtime or production changes. The final lightmap bake awaits selection.','views':views,'presets':presets,'geometry':{r['id']:{k:v['sha256']for k,v in r['attributes'].items()if k in ['position','normal']}for r in records if r['id']!='exit'},'presetFileSha256':hashlib.sha256((W/'lighting-presets.json').read_bytes()).hexdigest(),'samples':192,'seed':3003,'material':{'base':.72,'roughness':.88,'specular':.15},'exposure':-.55,'viewTransform':'AgX / Medium High Contrast'},open(O/'study-record.json','w'),indent=2)
