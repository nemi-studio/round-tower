import bpy,json,sys,collections
import numpy as np
from pathlib import Path
W=Path('work/visual-remediation');G=W/'geometry'
group=sys.argv[sys.argv.index('--')+1];atlas=4096 if group=='return'else 8192
report=next(r for r in json.load(open(W/'uv-overlap-audit.json'))['results']if r['group']==group)
edges={tuple(r['faces'])for r in report['overlapsAbovePoint05Texel']};detach=set()
# A deterministic vertex cover detaches only the charts actually involved in
# projected overlap. No geometry, physical normal or camera is changed.
while edges:
    counts=collections.Counter(i for edge in edges for i in edge)
    chosen=min(counts,key=lambda k:(-counts[k],k));detach.add(chosen)
    edges={edge for edge in edges if chosen not in edge}
bpy.ops.wm.open_mainfile(filepath=str(W/(group+'-prepared.blend')))
obj=bpy.data.objects[group];mesh=obj.data
faceIds=np.empty(len(mesh.polygons),np.int32)
mesh.attributes['SourceFace'].data.foreach_get('value',faceIds)
vi=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',vi)
xyz=np.empty(len(mesh.vertices)*3,np.float32);mesh.vertices.foreach_get('co',xyz)
triangles=xyz.reshape(-1,3)[vi].reshape(-1,3,3).astype(float)
uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv)
uv=uv.reshape(-1,3,2);count=0
for fi,source in enumerate(faceIds):
    if int(source)not in detach:continue
    p=triangles[fi];a=p[1]-p[0];normal=np.cross(a,p[2]-p[0])
    length=np.linalg.norm(a);nn=np.linalg.norm(normal)
    assert length>1e-12 and nn>1e-12,('Degenerate overlap',source)
    along=a/length;across=np.cross(normal/nn,along)
    q=np.array([[0,0],[length,0],[np.dot(p[2]-p[0],along),np.dot(p[2]-p[0],across)]])
    q-=q.min(0);extent=np.ptp(q,axis=0);q/=extent
    uv[fi]=q*.05+[2+(count%100)*.1,2+(count//100)*.1];count+=1
mesh.uv_layers.active.data.foreach_set('uv',uv.ravel())
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True)
bpy.context.view_layer.objects.active=obj;bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(rotate=True,margin_method='FRACTION',margin=8/atlas,udim_source='ACTIVE_UDIM',scale=True)
bpy.ops.object.mode_set(mode='OBJECT')
exec((W/'uv-islands.py').read_text());footprints=minimum_footprints([obj],atlas)
records=json.load(open(G/'scene.json'));rec=next(r for r in records if r['id']==group)
p=np.fromfile(G/rec['attributes']['position']['file'],np.float32).reshape(-1,3,3)
M=np.array(rec['matrix']).reshape(4,4).T
expected=(np.einsum('...j,ij->...i',p.astype(float),M[:3,:3])+M[:3,3]).astype(np.float32)
uv=np.empty(len(mesh.loops)*2,np.float32);mesh.uv_layers.active.data.foreach_get('uv',uv)
distance=np.linalg.norm(triangles[:,:,None,:]-expected[faceIds][:,None,:,:],axis=3)
assert distance.min(2).max()<.001
corr=(faceIds[:,None]*3+np.argmin(distance,axis=2)).ravel()
ordered=np.fromfile(W/'light'/(group+'-uv.f32'),np.float32).reshape(-1,2)
ordered[corr]=uv.reshape(-1,2);ordered.tofile(W/'light'/(group+'-uv.f32'))
json.dump(footprints,open(W/'light'/(group+'-uv-footprints.json'),'w'),indent=2)
bpy.ops.wm.save_as_mainfile(filepath=str(W/(group+'-prepared.blend')))
json.dump({'group':group,'separatedFaces':sorted(detach),'count':count,
           'method':'Separate overlapping projected faces; average physical texel scale; repack with 8-pixel margins and minimum narrow-chart footprint.'},
          open(W/(group+'-uv-overlap-repair.json'),'w'),indent=2)
print('UV_OVERLAP_REPAIR_COMPLETE',group,count,flush=True)
