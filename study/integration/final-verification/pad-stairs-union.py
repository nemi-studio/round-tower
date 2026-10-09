from pathlib import Path
from PIL import Image
from scipy.ndimage import distance_transform_edt
import numpy as np
W=Path(__file__).resolve().parent;a=np.asarray(Image.open(W/'stairs-union-light.png').convert('RGBA'));valid=a[:,:,3]>127
assert .1<valid.mean()<.99,valid.mean()
v=np.rint(a[:,:,0]*.2126+a[:,:,1]*.7152+a[:,:,2]*.0722).astype(np.uint8);idx=distance_transform_edt(~valid,return_distances=False,return_indices=True);Image.fromarray(v[idx[0],idx[1]]).save(W/'stairs-union-padded.png');print('Stair coverage',valid.mean())
