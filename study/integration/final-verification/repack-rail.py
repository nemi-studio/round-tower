from pathlib import Path
from PIL import Image
import numpy as np,json,math
W=Path(__file__).resolve().parent;s=json.load(open(W/'scene.json'))['meshes'][0];old=np.fromfile(W/'before/tower-uv.f32',np.float32).reshape(-1,2);ids=np.concatenate([np.arange(r['start'],r['start']+r['count'])for r in s['records']if r['part']=='spiral-rail']);uv=old[ids];_,key=np.unique(uv,axis=0,return_inverse=True);parent=list(range(len(ids)//3));seen={}
def root(i):
 while parent[i]!=i:parent[i]=parent[parent[i]];i=parent[i]
 return i
for i,tri in enumerate(key.reshape(-1,3)):
 for k in tri:
  if k in seen:parent[root(i)]=root(seen[k])
  else:seen[k]=i
groups={}
for i in range(len(parent)):groups.setdefault(root(i),[]).extend([i*3,i*3+1,i*3+2])
N=8192;source=Image.open(W/'before/tower-filtered.png').convert('RGB');tiles=[]
for g in groups.values():
 g=np.array(g);p=uv[g]*[N,-N]+[0,N];lo=np.maximum(np.floor(p.min(0)).astype(int)-32,0);hi=np.minimum(np.ceil(p.max(0)).astype(int)+32,N);tiles.append((g,p,lo,hi))
size=256
while True:
 x=y=row=0;packed=[];ok=True
 for tile in sorted(tiles,key=lambda t:-(t[3][1]-t[2][1])):
  g,p,lo,hi=tile;w,h=hi-lo
  if w>size:ok=False;break
  if x+w>size:x=0;y+=row;row=0
  if y+h>size:ok=False;break
  packed.append((tile,x,y));x+=w;row=max(row,h)
 if ok:break
 size*=2
result=Image.new('RGB',(size,size));mapped=np.zeros_like(uv)
for (g,p,lo,hi),x,y in packed:
 result.paste(source.crop((*lo,*hi)),(x,y));q=(p-lo+[x,y])/size;mapped[g]=np.column_stack([q[:,0],1-q[:,1]])
result.save(W/'retained-rail-light.png');np.column_stack([ids,mapped]).astype(np.float32).tofile(W/'retained-rail-uv.f32');json.dump({'atlasSize':size,'charts':len(tiles),'padding':32,'method':'Exact pixel copies and UV translations from the approved rail atlas; original sampling footprint retained'},open(W/'retained-rail.json','w'),indent=2);print('Retained rail',len(tiles),'charts',size,'pixels',len(ids),'corners')
