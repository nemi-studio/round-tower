import bpy,json,sys,time,hashlib,os
import numpy as np
from pathlib import Path
W=Path('work/visual-remediation');G=W/'geometry';L=W/'light'
group=sys.argv[sys.argv.index('--')+1]
records=json.load(open(G/'scene.json'));by={r['id']:r for r in records}
route=json.load(open(W/'new-path.json'))
assert all(not r['overlapsAbovePoint05Texel'] for r in json.load(open(W/'uv-overlap-audit.json'))['results'])
bpy.ops.wm.open_mainfile(filepath=str(W/(group+'-prepared.blend')))
s=bpy.context.scene;target=bpy.data.objects[group]
# Prepared charts are reused exactly; no geometry or UV regeneration during the
# selected bake. Check the mesh points against the corrected source buffers.
off=np.eye(4);off[:3,3]=[220,100,0]
J=np.array(route['joinMatrix']).reshape(4,4).T
room3=np.array(by['stepped']['matrix']).reshape(4,4).T@off
geometryHashes={}
for obj in [o for o in bpy.data.objects if o.type=='MESH']:
    rec=by[obj.name];M=np.array(rec['matrix']).reshape(4,4).T
    if group=='tower'and obj.name=='return':M=J@np.linalg.inv(off)
    if group=='return'and obj.name=='tower':M=room3@np.linalg.inv(J)
    p=np.fromfile(G/rec['attributes']['position']['file'],np.float32).reshape(-1,3)
    expected=(np.einsum('ij,kj->ik',p.astype(float),M[:3,:3])+M[:3,3]).astype(np.float32)
    actual=np.empty(len(obj.data.vertices)*3,np.float32);obj.data.vertices.foreach_get('co',actual)
    assert np.array_equal(np.unique(expected,axis=0),np.unique(actual.reshape(-1,3),axis=0)),('Stale prepared geometry',group,obj.name)
    geometryHashes[obj.name]=rec['attributes']['position']['sha256']
exec((W/'selected-lighting.py').read_text())
lighting=apply_selected_lighting(bpy,W,group,records,route)
s.render.engine='CYCLES';s.cycles.device='GPU';sample_limit=4096 if group=='return' else 1024;s.cycles.samples=sample_limit
s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.0005 if group=='return' else .001
s.cycles.use_denoising=False;s.cycles.max_bounces=8;s.cycles.diffuse_bounces=6
s.cycles.glossy_bounces=4;s.cycles.seed=3003
prefs=bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type='METAL';prefs.get_devices()
for device in prefs.devices:device.use=device.type=='METAL'
atlas=4096 if group=='return'else 8192
material=target.data.materials[0];node=material.node_tree.nodes.get('Image Texture')
assert node and node.image and tuple(node.image.size)==(atlas,atlas)
image=node.image;material.node_tree.nodes.active=node
bpy.ops.object.select_all(action='DESELECT');target.select_set(True)
bpy.context.view_layer.objects.active=target
s.render.bake.margin=8;s.render.bake.margin_type='EXTEND';s.render.bake.use_clear=True
for key in ['direct','indirect','color','diffuse','glossy']:setattr(s.render.bake,'use_pass_'+key,True)
s.render.bake.use_pass_transmission=False;s.render.bake.use_pass_emit=False
bpy.ops.wm.save_as_mainfile(filepath=str(W/(group+'-final.blend')))
if os.environ.get('GUIDE_ONLY')=='1':
    prior=json.load(open(L/(group+'-light.json')))
    assert prior['geometryHashes']==geometryHashes and prior['lighting']['presetsSha256']==lighting['presetsSha256']
    out=str(L);exec((W/'bake-guides.py').read_text());sys.exit(0)
started=time.time();print('FINAL_BAKE_START',group,lighting['selection'],flush=True)
bpy.ops.object.bake(type='COMBINED')
s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB'
s.render.image_settings.color_depth='16';image.save_render(str(L/(group+'-light.png')),scene=s)
pixels=np.empty(len(image.pixels),np.float32);image.pixels.foreach_get(pixels)
assert np.isfinite(pixels).all()and pixels[::4].max()>.01,'Invalid radiance atlas'
report={'group':group,'geometryHashes':geometryHashes,'atlas':atlas,'samples':sample_limit,
        'seed':3003,'padding':8,'mipmaps':True,'safeMaximumMipLevel':2,
        'uvSha256':hashlib.sha256((L/(group+'-uv.f32')).read_bytes()).hexdigest(),
        'lighting':lighting,'seconds':time.time()-started,
        'material':{'base':.72,'roughness':.88,'specular':.15,'noise':False,'bump':False,'hatch':False,'outline':False},
        'method':'Selected Dramatic Directional; static Cycles direct + six diffuse bounces; corrected UVs reused exactly.'}
json.dump(report,open(L/(group+'-light.json'),'w'),indent=2)
print('FINAL_BAKE_COMPLETE',group,report['seconds'],flush=True)
out=str(L)
exec((W/'bake-guides.py').read_text())
