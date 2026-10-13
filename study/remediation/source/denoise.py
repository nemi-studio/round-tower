import ctypes as C,numpy as np,sys
from PIL import Image
from pathlib import Path
lib=C.CDLL('/Volumes/Blender/Blender.app/Contents/Resources/lib/libOpenImageDenoise.dylib')
# CPU inference on the existing Monte Carlo radiance; no added surface data.
lib.oidnNewDevice.argtypes=[C.c_int];lib.oidnNewDevice.restype=C.c_void_p
lib.oidnCommitDevice.argtypes=[C.c_void_p];lib.oidnNewFilter.argtypes=[C.c_void_p,C.c_char_p];lib.oidnNewFilter.restype=C.c_void_p
lib.oidnSetSharedFilterImage.argtypes=[C.c_void_p,C.c_char_p,C.c_void_p,C.c_int,C.c_size_t,C.c_size_t,C.c_size_t,C.c_size_t,C.c_size_t]
lib.oidnSetFilterBool.argtypes=[C.c_void_p,C.c_char_p,C.c_bool];lib.oidnSetFilterInt.argtypes=[C.c_void_p,C.c_char_p,C.c_int];lib.oidnCommitFilter.argtypes=[C.c_void_p];lib.oidnExecuteFilter.argtypes=[C.c_void_p]
lib.oidnGetDeviceError.argtypes=[C.c_void_p,C.POINTER(C.c_char_p)];lib.oidnGetDeviceError.restype=C.c_int
lib.oidnReleaseFilter.argtypes=[C.c_void_p];lib.oidnReleaseDevice.argtypes=[C.c_void_p]
group=sys.argv[1];a=np.array(Image.open('work/visual-remediation/light/'+group+'-light.png').convert('RGB'),np.float32)/255;guide=np.fromfile('work/visual-remediation/light/'+group+'-normal.f32',np.float32).reshape(a.shape)[::-1].copy()*2-1;guide/=np.maximum(np.linalg.norm(guide,axis=2,keepdims=True),1e-8);h,w=a.shape[:2];out=np.empty_like(a);d=lib.oidnNewDevice(1);lib.oidnCommitDevice(d)
# Process padded tiles to keep peak working memory bounded.
for y in range(0,h,1024):
 for x in range(0,w,1024):
  x0=max(0,x-64);y0=max(0,y-64);x1=min(w,x+1088);y1=min(h,y+1088);v=np.ascontiguousarray(a[y0:y1,x0:x1]);o=np.empty_like(v);normal=np.ascontiguousarray(guide[y0:y1,x0:x1]);albedo=np.ones_like(v)*.72;hh,ww=v.shape[:2];f=lib.oidnNewFilter(d,b'RT');lib.oidnSetSharedFilterImage(f,b'color',v.ctypes.data,3,ww,hh,0,0,0);lib.oidnSetSharedFilterImage(f,b'normal',normal.ctypes.data,3,ww,hh,0,0,0);lib.oidnSetSharedFilterImage(f,b'albedo',albedo.ctypes.data,3,ww,hh,0,0,0);lib.oidnSetFilterBool(f,b'cleanAux',True);lib.oidnSetFilterBool(f,b'srgb',True);lib.oidnSetSharedFilterImage(f,b'output',o.ctypes.data,3,ww,hh,0,0,0);lib.oidnSetFilterBool(f,b'hdr',False);lib.oidnSetFilterInt(f,b'quality',6);lib.oidnCommitFilter(f);lib.oidnExecuteFilter(f);err=C.c_char_p();code=lib.oidnGetDeviceError(d,C.byref(err));assert not code,(code,err.value);out[y:min(y+1024,h),x:min(x+1024,w)]=o[y-y0:min(y+1024,h)-y0,x-x0:min(x+1024,w)-x0];lib.oidnReleaseFilter(f)
 print('ROW',y,flush=True)
lib.oidnReleaseDevice(d);Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).save('work/visual-remediation/light/'+group+'-denoised.png')
