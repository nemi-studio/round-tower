import bpy,bmesh,sys,os,json,math,time
import numpy as np
from mathutils import Vector,Matrix
W=os.path.abspath('work/visual-remediation');G=os.path.join(W,'geometry');src=json.load(open(os.path.join(G,'scene.json')));group=sys.argv[sys.argv.index('--')+1];out=os.path.join(W,'light');os.makedirs(out,exist_ok=True)
route=json.load(open(os.path.join(W,'new-path.json')));J=np.array(route['joinMatrix']).reshape(4,4).T;R=np.linalg.inv(J);byid={r['id']:r for r in src};M3=np.array(byid['stepped']['matrix']).reshape(4,4).T;off=np.eye(4);off[:3,3]=[220,100,0];room3=M3@off
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False);s=bpy.context.scene;s.render.engine='CYCLES';prefs=bpy.context.preferences.addons['cycles'].preferences;prefs.compute_device_type='METAL';prefs.get_devices()
for d in prefs.devices:d.use=d.type=='METAL'
s.cycles.device='GPU';s.cycles.samples=1024;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.001;s.cycles.use_denoising=False;s.cycles.max_bounces=8;s.cycles.diffuse_bounces=6;s.cycles.glossy_bounces=4;s.cycles.seed=3003
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=-.55
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.85,.85,.85,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.035
mat=bpy.data.materials.new('P1.5 pale matte stone');mat.use_nodes=True;p=mat.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.72,.72,.72,1);p.inputs['Roughness'].default_value=.88;p.inputs['Specular IOR Level'].default_value=.15
objects={};transforms={}
for rec in src:
 id=rec['id'];target=(id==group)
 include=target or group=='tower'and id=='return' or group=='return'and id=='tower'
 if not include:continue
 P=np.fromfile(os.path.join(G,rec['attributes']['position']['file']),np.float32).reshape(-1,3);N=np.fromfile(os.path.join(G,rec['attributes']['normal']['file']),np.float32).reshape(-1,3);M=np.array(rec['matrix']).reshape(4,4).T
 if group=='tower'and id=='return':M=J@np.linalg.inv(off)
 if group=='return'and id=='tower':M=room3@R
 P=(np.einsum('ij,kj->ik',P.astype(float),M[:3,:3])+M[:3,3]).astype(np.float32);N=np.einsum('ij,kj->ik',N.astype(float),M[:3,:3]).astype(np.float32);transforms[id]=M;n=len(P)
 mesh=bpy.data.meshes.new(id);mesh.vertices.add(n);mesh.vertices.foreach_set('co',P.ravel());mesh.loops.add(n);mesh.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32));mesh.polygons.add(n//3);mesh.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32));mesh.polygons.foreach_set('loop_total',np.full(n//3,3,dtype=np.int32));smooth=np.max(np.linalg.norm(N.reshape(-1,3,3)-N.reshape(-1,3,3)[:,:1],axis=2),axis=1)>1e-5;mesh.polygons.foreach_set('use_smooth',smooth);mesh.update();mesh.normals_split_custom_set_from_vertices(N.tolist());obj=bpy.data.objects.new(id,mesh);s.collection.objects.link(obj);mesh.materials.append(mat);objects[id]=obj;print('IMPORT',id,n,flush=True)
def light(name,pos,target,power,size):
 l=bpy.data.lights.new(name,'AREA');l.energy=power;l.shape='DISK';l.size=size;o=bpy.data.objects.new(name,l);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def local(id,name,a,b,power,size):
 M=Matrix(np.array(byid[id]['matrix']).reshape(4,4).T.tolist());light(name,M@Vector((220+a[0],100+a[1],a[2])),M@Vector((220+b[0],100+b[1],b[2])),power,size)
if group in['tower','return']:
 M=Matrix((np.eye(4)if group=='tower'else room3@R).tolist())
 for name,a,b,power,size in [('Tower high',(-18,61,-12),(0,-6,5),145000,36),('Tower gallery',(30,31,23),(-20,0,-30),33000,29),('Tower upper',(-4,68,12),(-10,32,-30),23000,26)]:light(name,M@Vector(a),M@Vector(b),power,size)
 # Fixed broad reflected sources inside the closed return. Side volumes carry
 # brighter architectural light; the tunnel itself stays quieter than the halls.
 points=route['points'];M=Matrix((J if group=='tower'else room3).tolist())
 for d,power in[(36,1000),(52,1500),(68,1100),(83,900),(96,650)]:
  pt=min(points,key=lambda p:abs(p['d']-d))['p'];a=Vector((pt[0],pt[1]+3.1,pt[2]));b=a-Vector((0,7,0));light('Return reflected '+str(d),M@a,M@b,power,4.5)
if group in['tower','return']:
 for d,side in[(61,1),(69,-1)]:
  i=min(range(len(points)),key=lambda i:abs(points[i]['d']-d));pt=np.array(points[i]['p']);v=np.array(points[min(i+1,len(points)-1)]['p'])-np.array(points[max(i-1,0)]['p']);v[1]=0;v/=np.linalg.norm(v);right=np.array([v[2],0,-v[0]]);a=pt+right*side*(6 if d==61 else 15)+np.array([0,5.6,0]);b=a-np.array([0,12,0]);light('Untravelled hall reflected '+str(d),M@Vector(a),M@Vector(b),3500,5)
if group=='hall':
 for name,a,b,power,size in [('Long Hall broad',(-13,66,32),(10,21,87),250000,34),('Long Hall far',(-10,67,153),(10,20,175),200000,35),('Long Hall fill',(15,45,0),(-25,28,48),35000,24),('Long Hall continuation',(-30,94,276),(16,30,333),430000,62),('Long Hall transept',(106,94,48),(149,26,86),390000,58),('Common threshold',(37,40.7,-6),(37,36,-6),1200,4),('Exit neck',(-27,43,-7),(-27,35,-17),6000,5)]:local('hall',name,a,b,power,size)
if group=='stepped':
 for name,a,b,power,size in [('Stepped upper',(20,81,24),(-19,29,61),340000,42),('Stepped rear',(17,80,107),(-16,31,98),220000,40),('Stepped bounce',(-20,58,8),(30,40,45),44000,28),('Stepped continuation',(-18,117,215),(20,34,287),510000,65),('Stepped adjacent',(-118,116,99),(-178,32,74),490000,68),('Threshold bounce',(43,51.5,-5),(43,44,-5),8500,7),('Return threshold',(-53.5,51,-1),(-53.5,44,6),1600,4)]:local('stepped',name,a,b,power,size)
targets=[objects[group]];atlas=8192 if group!='return'else 4096
image=bpy.data.images.new(group+' physical radiance',atlas,atlas,alpha=False,float_buffer=True);node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;mat.node_tree.nodes.active=node;records=[]
for obj in targets:
 mesh=obj.data;n=len(mesh.loops);original=np.empty(n*3,np.float32);mesh.vertices.foreach_get('co',original);sourceSmooth=np.empty(len(mesh.polygons),bool);mesh.polygons.foreach_get('use_smooth',sourceSmooth);normals=np.array([tuple(v.vector)for v in mesh.corner_normals],np.float32);mesh.attributes.new('SourceFace','INT','FACE').data.foreach_set('value',np.arange(n//3,dtype=np.int32));bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
 bm=bmesh.new();bm.from_mesh(mesh);canonical={};weld={}
 for v in bm.verts:
  key=tuple(v.co)
  if key in canonical:weld[v]=canonical[key]
  else:canonical[key]=v
 bmesh.ops.weld_verts(bm,targetmap=weld);bm.to_mesh(mesh);bm.free();mesh.update();inds=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',inds);verts=np.empty(len(mesh.vertices)*3,np.float32);mesh.vertices.foreach_get('co',verts);faces=np.empty(len(mesh.polygons),np.int32);mesh.attributes['SourceFace'].data.foreach_get('value',faces);before=original.reshape(-1,3,3)[faces];after=verts.reshape(-1,3)[inds].reshape(-1,3,3);distance=np.linalg.norm(after[:,:,None,:]-before[:,None,:,:],axis=3);assert distance.min(2).max()<.001;corr=(faces[:,None]*3+np.argmin(distance,axis=2)).ravel();mesh.normals_split_custom_set(normals[corr].tolist());mesh.polygons.foreach_set('use_smooth',sourceSmooth[faces])
 missing=np.setdiff1d(np.arange(n//3),faces);lookup={tuple(sorted(tuple(v)for v in original.reshape(-1,3,3)[i])):i for i in faces};duplicates=[]
 for fi in missing:
  old=original.reshape(-1,3,3)[fi];other=lookup.get(tuple(sorted(tuple(v)for v in old)));area=np.linalg.norm(np.cross(old[1]-old[0],old[2]-old[0]))
  if other is None:
   if area>5e-5:raise RuntimeError('UV preparation lost face '+str((obj.name,int(fi),float(area))))
  else:
   for j,pt in enumerate(old):duplicates.append((int(fi*3+j),int(other*3+np.flatnonzero(np.all(original.reshape(-1,3,3)[other]==pt,axis=1))[0])))
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.151917,island_margin=0,area_weight=0,correct_aspect=True,scale_to_bounds=True);bpy.ops.object.mode_set(mode='OBJECT');records.append((obj,n,corr,duplicates));print('UV',obj.name,flush=True)
bpy.ops.object.select_all(action='DESELECT')
for obj in targets:obj.select_set(True)
bpy.context.view_layer.objects.active=targets[0];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=8/atlas,udim_source='ACTIVE_UDIM',scale=True);bpy.ops.object.mode_set(mode='OBJECT')
exec(open(os.path.join(W,'uv-islands.py')).read())
footprints=minimum_footprints(targets,atlas)
json.dump(footprints,open(os.path.join(out,group+'-uv-footprints.json'),'w'),indent=2)
for obj,n,corr,duplicates in records:
 uv=np.empty(len(obj.data.loops)*2,np.float32);obj.data.uv_layers.active.data.foreach_get('uv',uv);ordered=np.zeros((n,2),np.float32);ordered[corr]=uv.reshape(-1,2)
 for to,frm in duplicates:ordered[to]=ordered[frm]
 ua=ordered.reshape(-1,3,2).astype(float);area=abs((ua[:,1,0]-ua[:,0,0])*(ua[:,2,1]-ua[:,0,1])-(ua[:,1,1]-ua[:,0,1])*(ua[:,2,0]-ua[:,0,0]));assert area.sum()>(.00001 if obj.name=='exit'else .05),('Collapsed UV atlas',obj.name,float(area.sum()));assert ordered.min()>-1e-5 and ordered.max()<1.00001,('UV out of bounds',obj.name,float(ordered.max()));print('UV_COVERAGE',obj.name,float(area.sum()/2),flush=True)
 ordered.tofile(os.path.join(out,obj.name+'-uv.f32'))
if os.environ.get('UV_ONLY')=='1':
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(W,group+'-prepared.blend'));print('UV_ONLY_COMPLETE',group,flush=True);sys.exit(0)
s.render.bake.margin=8;s.render.bake.margin_type='EXTEND';s.render.bake.use_clear=True
for k in['direct','indirect','color','diffuse','glossy']:setattr(s.render.bake,'use_pass_'+k,True)
s.render.bake.use_pass_transmission=False;s.render.bake.use_pass_emit=False
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(W,group+'-prepared.blend'));print('BAKE_START',group,flush=True);bpy.ops.object.bake(type='COMBINED');s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';s.render.image_settings.color_depth='16';image.save_render(os.path.join(out,group+'-light.png'),scene=s);pixels=np.empty(len(image.pixels),np.float32);image.pixels.foreach_get(pixels);assert pixels[::4].max()>.01,'Empty radiance atlas'
json.dump({'group':group,'geometryHashes':{o.name:byid[o.name]['attributes']['position']['sha256']for o in targets},'atlas':atlas,'samples':1024,'seed':3003,'padding':8,'mipmaps':False,'targets':[{'id':o.name,'vertices':n,'uvFile':o.name+'-uv.f32'}for o,n,c,d in records],'material':{'base':.72,'roughness':.88,'specular':.15,'noise':False,'bump':False,'hatch':False,'outline':False},'method':'Cycles physical direct + six diffuse bounces on corrected geometry; uniform per-group chart texel scale; 8 px chart margin'},open(os.path.join(out,group+'-light.json'),'w'),indent=2);print('BAKE_COMPLETE',group,flush=True)

exec(open(os.path.join(W,"bake-guides.py")).read())
