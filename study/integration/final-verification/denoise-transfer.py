import bpy,sys,os
ROOT=os.path.dirname(os.path.abspath(__file__))
name=sys.argv[sys.argv.index('--')+1]
source=os.path.join(ROOT,'tower-transfer-padded.png')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
cam_data=bpy.data.cameras.new('Denoise');cam=bpy.data.objects.new('Denoise',cam_data);scene.collection.objects.link(cam);scene.camera=cam
scene.render.engine='BLENDER_EEVEE_NEXT';import json
size=json.load(open(os.path.join(ROOT,name+'-light.json')))['atlasSize']
scene.render.resolution_x=size;scene.render.resolution_y=size;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.image_settings.color_depth='8'
scene.view_settings.view_transform='Raw';scene.view_settings.look='None';scene.view_settings.exposure=0;scene.view_settings.gamma=1
scene.use_nodes=True;tree=scene.node_tree;tree.nodes.clear()
image=tree.nodes.new('CompositorNodeImage');image.image=bpy.data.images.load(source);image.image.colorspace_settings.name='Non-Color'
denoise=tree.nodes.new('CompositorNodeDenoise');denoise.prefilter='ACCURATE';denoise.quality='HIGH'
tree.links.new(image.outputs['Image'],denoise.inputs['Image'])
out=tree.nodes.new('CompositorNodeComposite');tree.links.new(denoise.outputs['Image'],out.inputs['Image'])
scene.render.filepath=os.path.join(ROOT,'tower-transfer-clean.png')
bpy.ops.render.render(write_still=True)
print('DENOISED',scene.render.filepath,flush=True)
