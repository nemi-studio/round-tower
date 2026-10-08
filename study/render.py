import bpy,sys,os,json,math
import numpy as np
from mathutils import Quaternion,Vector
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W=os.path.join(ROOT,'work','tower-reality-round2')
a=sys.argv[sys.argv.index('--')+1:];mode=a[0];time=int(a[1]);preview='--preview' in a
source=json.load(open(os.path.join(W,mode+'-scene.json')))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene;s.render.engine='CYCLES';prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU';s.cycles.samples=40 if preview else 160;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.035 if preview else .012;s.cycles.use_denoising=True;s.cycles.max_bounces=8;s.cycles.diffuse_bounces=6;s.cycles.glossy_bounces=4;s.cycles.seed=3003
s.render.resolution_x=960 if preview else 1920;s.render.resolution_y=540 if preview else 1080;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='16';s.render.film_transparent=False;s.render.filter_size=1.2
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.55
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.85,.85,.85,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.035
mat=bpy.data.materials.new('P1.5 — pale matte stone');mat.use_nodes=True;p=mat.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.72,.72,.72,1);p.inputs['Roughness'].default_value=.88;p.inputs['Specular IOR Level'].default_value=.15
positions=np.fromfile(os.path.join(W,source['geometry']['positions']['file']),dtype=np.float32).reshape(-1,3);normals=np.fromfile(os.path.join(W,source['geometry']['normals']['file']),dtype=np.float32).reshape(-1,3);count=len(positions)
mesh=bpy.data.meshes.new('Tower study exact exported geometry');mesh.vertices.add(count);mesh.vertices.foreach_set('co',positions.ravel());mesh.loops.add(count);mesh.loops.foreach_set('vertex_index',np.arange(count,dtype=np.int32));mesh.polygons.add(count//3);mesh.polygons.foreach_set('loop_start',np.arange(0,count,3,dtype=np.int32));mesh.polygons.foreach_set('loop_total',np.full(count//3,3,dtype=np.int32));mesh.polygons.foreach_set('use_smooth',np.ones(count//3,dtype=bool));mesh.update();mesh.normals_split_custom_set_from_vertices(normals.tolist());obj=bpy.data.objects.new('Tower '+mode,mesh);s.collection.objects.link(obj);mesh.materials.append(mat)
state=source['cameras'][str(time)];c=bpy.data.cameras.new('Locked camera');cam=bpy.data.objects.new('Locked camera',c);s.collection.objects.link(cam);s.camera=cam;cam.location=state['position'];q=state['quaternion'];cam.rotation_mode='QUATERNION';cam.rotation_quaternion=Quaternion((q[3],q[0],q[1],q[2]));c.type='PERSP';c.sensor_fit='VERTICAL';c.sensor_height=24;c.lens=24/(2*math.tan(math.radians(state['fov'])/2));c.clip_start=state['near'];c.clip_end=state['far'];c.dof.use_dof=False
for name,pos,target,power,size in [('Broad high diffuse source',(-18,61,-12),(0,-6,5),145000,36),('Restrained gallery bounce',(30,31,23),(-20,0,-30),33000,29),('Upper reflected fill',(-4,68,12),(-10,32,-30),23000,26)]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.shape='DISK';light.size=size;o=bpy.data.objects.new(name,light);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
bpy.context.view_layer.update();projection=cam.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(),x=1920,y=1080,scale_x=1,scale_y=1);reference=np.array(state['projection']).reshape(4,4).T
for r in [0,1]:
 for col in range(4):assert abs(projection[r][col]-reference[r,col])<2e-6
out=os.path.join(W,f'{mode}-{time}'+('-preview' if preview else '-physical')+'.png');s.render.filepath=out;bpy.ops.render.render(write_still=True)
json.dump({'mode':mode,'time':time,'triangles':count//3,'camera':state,'projectionMatches':True,'material':{'base':.72,'roughness':.88,'specular':.15,'noise':False,'normalBevel':False,'outlines':False},'lighting':'Same three P1.5 area lights, powers, positions, exposure and six diffuse bounces. Architectural occlusion is recomputed for this plate.'},open(out.replace('.png','.json'),'w'),indent=2)
print('RENDERED',out,flush=True)
