import os,sys,json
import numpy as np
from PIL import Image,ImageDraw
ROOT=os.path.dirname(os.path.abspath(__file__))
key=sys.argv[1]
metadata=json.load(open(os.path.join(ROOT,key+'-light.json')))
N=metadata['atlasSize']
mask=Image.new('L',(N,N));draw=ImageDraw.Draw(mask)
for target in metadata['targets']:
 uv=np.fromfile(os.path.join(ROOT,target['uvFile']),dtype=np.float32).reshape(-1,3,2)
 uv[:,:,0]=uv[:,:,0]*N-.5;uv[:,:,1]=(1-uv[:,:,1])*N-.5
 for tri in uv:draw.polygon([tuple(v) for v in tri],fill=255)
mask=np.asarray(mask)>0
source=np.asarray(Image.open(os.path.join(ROOT,key+'-light.png')).convert('L'))
# Extend only unused gutters. No valid light texel is blurred or brightened.
# This prevents black atlas background from entering edge/mipmap samples.
radius=12
horizontal=source.copy()
for shift in range(1,radius+1):
 np.maximum(horizontal[:,shift:],source[:,:-shift],out=horizontal[:,shift:])
 np.maximum(horizontal[:,:-shift],source[:,shift:],out=horizontal[:,:-shift])
extended=horizontal.copy()
for shift in range(1,radius+1):
 np.maximum(extended[shift:,:],horizontal[:-shift,:],out=extended[shift:,:])
 np.maximum(extended[:-shift,:],horizontal[shift:,:],out=extended[:-shift,:])
extended[mask]=source[mask]
Image.fromarray(extended).convert('RGB').save(os.path.join(ROOT,key+'-padded.png'))
print('PADDED',key,flush=True)
