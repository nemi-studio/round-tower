from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import distance_transform_edt
W=Path(__file__).resolve().parent;N=8192
valid=np.asarray(Image.open(W/'tower-calibration.png').convert('L'))>100
source=np.asarray(Image.open(W/'tower-transfer.png').convert('RGB'))
# Preserve monochrome radiance, not the per-channel Monte Carlo fluctuation.
source=np.rint(source[:,:,0]*.2126+source[:,:,1]*.7152+source[:,:,2]*.0722).astype(np.uint8)
print('Nearest extension valid samples',int(valid.sum()),flush=True)
idx=distance_transform_edt(~valid,return_distances=False,return_indices=True)
filled=source[idx[0],idx[1]]
Image.fromarray(filled).save(W/'tower-transfer-padded.png')
print('NEAREST_PAD_COMPLETE',flush=True)
