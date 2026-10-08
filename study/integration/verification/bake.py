import bpy,bmesh,sys,os,json,math,hashlib
import numpy as np
from mathutils import Vector,Matrix
ROOT=os.path.dirname(os.path.abspath(__file__));key=sys.argv[sys.argv.index('--')+1];source=json.load(open(os.path.join(ROOT,'scene.json')))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='CYCLES';prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
scene.cycles.device='GPU';scene.cycles.samples=96;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.012;scene.cycles.use_denoising=False;scene.cycles.max_bounces=8;scene.cycles.diffuse_bounces=6;scene.cycles.glossy_bounces=4;scene.cycles.seed=3003
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=-.55
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.85,.85,.85,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.035
mat=bpy.data.materials.new('Locked P1.5 pale matte stone');mat.use_nodes=True;p=mat.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.72,.72,.72,1);p.inputs['Roughness'].default_value=.88;p.inputs['Specular IOR Level'].default_value=.15
selected=[m for m in source['meshes']if m['id']=='canonical-tower' or(key=='connectors'and m['id']in['exit','approach','threshold'])];objects=[]
for index,m in enumerate(selected):
 pos=np.fromfile(os.path.join(ROOT,m['positions']['file']),np.float32).reshape(-1,3);nor=np.fromfile(os.path.join(ROOT,m['normals']['file']),np.float32).reshape(-1,3);transform=np.array(m['matrix']).reshape(4,4).T
 pos=(pos@transform[:3,:3].T+transform[:3,3]).astype(np.float32);nor=(nor@transform[:3,:3].T).astype(np.float32);n=len(pos);mesh=bpy.data.meshes.new(m['id']);mesh.vertices.add(n);mesh.vertices.foreach_set('co',pos.ravel());mesh.loops.add(n);mesh.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32));mesh.polygons.add(n//3);mesh.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32));mesh.polygons.foreach_set('loop_total',np.full(n//3,3,dtype=np.int32));mesh.polygons.foreach_set('use_smooth',np.ones(n//3,dtype=bool));mesh.update();mesh.normals_split_custom_set_from_vertices(nor.tolist());obj=bpy.data.objects.new('Locked architecture '+str(index),mesh);scene.collection.objects.link(obj);mesh.materials.append(mat);obj['source_id']=m['id'];objects.append(obj)
for name,pos,target,power,size in [('Broad high diffuse source',(-18,61,-12),(0,-6,5),145000,36),('Restrained gallery bounce',(30,31,23),(-20,0,-30),33000,29),('Upper reflected fill',(-4,68,12),(-10,32,-30),23000,26)]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='DISK';light.size=size;o=bpy.data.objects.new(name,light);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
targets=objects if key=='tower'else objects[1:];atlas_size=8192 if key=='tower'else 4096
image=bpy.data.images.new(key+' fixed physical illumination',atlas_size,atlas_size,alpha=False,float_buffer=True);texture=mat.node_tree.nodes.new('ShaderNodeTexImage');texture.image=image;mat.node_tree.nodes.active=texture
OUT=ROOT;treatment='P1';uv_records=[]
# Reuse the proved exact-coordinate UV preparation from the earlier P1.5 lab.
base=open(os.path.join(os.path.dirname(ROOT),'p15-motion','bake.py')).read();start=base.index('for obj in targets:\n mesh=obj.data');end=base.index('\nbpy.ops.object.select_all(action=\'DESELECT\')\nfor obj in targets:obj.select_set(True)',start)
exec(compile(base[start:end],'<exact UV preparation>','exec'))
bpy.ops.object.select_all(action='DESELECT')
for obj in targets:obj.select_set(True)
bpy.context.view_layer.objects.active=targets[0]
scene.render.bake.margin=4;scene.render.bake.use_clear=True
for k in['direct','indirect','color','diffuse','glossy']:setattr(scene.render.bake,'use_pass_'+k,True)
scene.render.bake.use_pass_transmission=False;scene.render.bake.use_pass_emit=False
print('BAKE_START',key,atlas_size,flush=True);bpy.ops.object.bake(type='COMBINED')
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8';image.save_render(os.path.join(ROOT,key+'-light.png'),scene=scene)
records=[]
for obj,file,count,ids in uv_records:
 newfile='tower-uv.f32'if key=='tower'else obj['source_id']+'-uv.f32';os.replace(file,os.path.join(ROOT,newfile));records.append({'id':obj['source_id'],'uvFile':newfile,'vertices':count})
json.dump({'atlasSize':atlas_size,'samples':96,'targets':records,'material':{'base':.72,'roughness':.88,'specular':.15,'noise':False,'bump':False,'hatch':False,'outline':False},'lights':'locked P1.5 three-source setup','diffuseBounces':6,'exposure':-.55,'geometry':'exact source corners; only temporary UV welding','method':'Fixed physical illumination in surface UVs, not view-dependent GI'},open(os.path.join(ROOT,key+'-light.json'),'w'),indent=2)
print('BAKE_COMPLETE',key,flush=True)
