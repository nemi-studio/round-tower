from pathlib import Path
import json
G=Path('work/visual-remediation/geometry');records=json.load(open(G/'scene.json'))
tower=next(r for r in records if r['id']=='tower')
assert tower.get('light') and 'aLightUV'in tower['attributes']
# Geometry was physically cut before UV preparation. Reuse that exact surface
# and atlas in both contexts; never cut or remap it again after the bake.
records=[r for r in records if r['id']not in ['departure','exit']]
records.append({**tower,'id':'departure','role':'departure'})
json.dump(records,open(G/'scene.json','w'),indent=2)
print('DEPARTURE_SHARED_WITH_CANONICAL_TOWER')
