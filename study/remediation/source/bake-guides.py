# Execute after the physical bake. A normal guide prevents denoising across
# differently oriented surfaces. This removes sampling noise, not geometry.
normal=bpy.data.images.new(group+' world-normal guide',atlas,atlas,alpha=False,float_buffer=True);node.image=normal;s.render.bake.normal_space='OBJECT';s.render.bake.use_clear=True;bpy.ops.object.bake(type='NORMAL');guide=np.empty(atlas*atlas*4,np.float32);normal.pixels.foreach_get(guide);guide.reshape(atlas,atlas,4)[:,:,:3].copy().tofile(os.path.join(out,group+'-normal.f32'));print('GUIDE_COMPLETE',group,flush=True)
