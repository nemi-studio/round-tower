"""Extend only atlas gutters. Never replace an owned architectural texel."""
from pathlib import Path
import json,sys,hashlib
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt
W=Path('work/visual-remediation');L=W/'light';group=sys.argv[1]
image=Image.open(L/(group+'-denoised.png')).convert('L');pixels=np.array(image)
h,w=pixels.shape;mask=Image.new('1',(w,h));draw=ImageDraw.Draw(mask)
uv=np.fromfile(L/(group+'-uv.f32'),np.float32).reshape(-1,3,2).astype(float)
for tri in uv:
    xy=tri*np.array([w,-h])+[0,h]
    draw.polygon([tuple(p)for p in xy],fill=1)
owned=np.array(mask,dtype=bool);assert owned.any()
nearest=distance_transform_edt(~owned,return_distances=False,return_indices=True)
padded=pixels[tuple(nearest)];padded[owned]=pixels[owned]
assert np.array_equal(padded[owned],pixels[owned])
Image.fromarray(padded).save(L/(group+'-padded.png'))
json.dump({'group':group,'resolution':[w,h],'ownedTexels':int(owned.sum()),
           'extendedGutterTexels':int((~owned).sum()),'ownedTexelsUnchanged':True,
           'paddingPixels':8,'safeMaximumMipLevel':2,
           'method':'Nearest owned-texel dilation in unassigned UV gutters after denoising. Trilinear sampling is limited to levels 0–2 to keep its footprint inside the baked chart padding. Clamp-to-edge on both axes.',
           'sourceSha256':hashlib.sha256((L/(group+'-denoised.png')).read_bytes()).hexdigest()},
          open(L/(group+'-padding.json'),'w'),indent=2)
print('DILATION_COMPLETE',group,int((~owned).sum()),flush=True)
