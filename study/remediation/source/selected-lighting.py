"""The selected static light setup, shared by every final room bake."""
import json, hashlib
import numpy as np
from mathutils import Matrix, Vector

def apply_selected_lighting(bpy, work, group, records, route):
    choice=json.load(open(work/'lighting-choice.json'))
    assert choice['name']=='DRAMATIC DIRECTIONAL'
    raw=(work/'lighting-presets.json').read_bytes()
    assert hashlib.sha256(raw).hexdigest()==choice['presetsSha256']
    preset=json.loads(raw)[choice['name']]
    by={r['id']:r for r in records}
    off=np.eye(4);off[:3,3]=[220,100,0]
    join=np.array(route['joinMatrix']).reshape(4,4).T
    room3=np.array(by['stepped']['matrix']).reshape(4,4).T@off
    scene=bpy.context.scene
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=preset['world']
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=-.55
    for key, values in preset['lights'].items():
        obj=bpy.data.objects.get(key)
        if obj is None:continue
        for prop in ['energy','size']:
            if prop in values:setattr(obj.data,prop,values[prop])
        if 'position' in values:
            if key.startswith('Tower '):
                matrix=np.eye(4) if group=='tower' else room3@np.linalg.inv(join)
                a=Vector(values['position']);b=Vector(values['target'])
            else:
                matrix=np.array(by[group]['matrix']).reshape(4,4).T
                a=Vector(np.array(values['position'])+[220,100,0])
                b=Vector(np.array(values['target'])+[220,100,0])
            obj.location=Matrix(matrix.tolist())@a
            obj.rotation_euler=(Matrix(matrix.tolist())@b-obj.location).to_track_quat('-Z','Y').to_euler()
    # These are the same cleared source locations used in the selected sheet.
    if group in ['tower','return']:
        matrix=Matrix((join if group=='tower' else room3).tolist())
        for obj in bpy.data.objects:
            if obj.type=='LIGHT' and obj.name.startswith('Return reflected '):
                distance=float(obj.name.rsplit(' ',1)[1])
                p=min(route['points'],key=lambda p:abs(p['d']-distance))['p']
                a=Vector((p[0],p[1]+3.1,p[2]));b=a-Vector((0,7,0))
                obj.location=matrix@a
                obj.rotation_euler=(matrix@b-obj.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.view_layer.update()
    lights=[{'name':o.name,'energy':o.data.energy,'size':o.data.size,
             'matrix':np.array(o.matrix_world).ravel().tolist()}
            for o in bpy.data.objects if o.type=='LIGHT']
    return {'selection':choice['name'],'presetsSha256':choice['presetsSha256'],
            'exposure':-.55,'world':preset['world'],'lights':lights}
