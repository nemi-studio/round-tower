from pathlib import Path
import json,numpy as np,shapely,time
from shapely import STRtree
W=Path('work/visual-remediation');results=[]
for group in ['tower','hall','stepped','return']:
    started=time.time();atlas=4096 if group=='return' else 8192
    uv=np.fromfile(W/'light'/(group+'-uv.f32'),np.float32).reshape(-1,3,2).astype(float)
    polygons=shapely.polygons(uv);areas=shapely.area(polygons)
    indices=np.flatnonzero(areas>1e-15);polygons=polygons[indices]
    tree=STRtree(polygons);significant=[];maximum=0.;total=0.
    for start in range(0,len(polygons),4096):
        pairs=tree.query(polygons[start:start+4096]);a=pairs[0]+start;b=pairs[1]
        keep=a<b;a=a[keep];b=b[keep]
        overlap=shapely.area(shapely.intersection(polygons[a],polygons[b]))*atlas*atlas
        if len(overlap):maximum=max(maximum,float(overlap.max()));total+=float(overlap.sum())
        for k in np.flatnonzero(overlap>.05):
            significant.append({'faces':[int(indices[a[k]]),int(indices[b[k]])],
                                'overlapTexels':float(overlap[k])})
    result={'group':group,'atlas':atlas,'triangles':len(uv),
            'maximumIntersectionTexels':maximum,'totalIntersectionTexels':total,
            'overlapsAbovePoint05Texel':significant,'seconds':time.time()-started}
    results.append(result);print(group,'significant overlaps',len(significant),'max texels',maximum,flush=True)
    json.dump({'method':'Exact UV triangle polygon intersections; shared edges have zero area. Numerical tolerance 0.05 square texel.','results':results},open(W/'uv-overlap-audit.json','w'),indent=2)
assert all(not r['overlapsAbovePoint05Texel']for r in results),'UV charts overlap; stop before baking.'
