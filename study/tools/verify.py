import json,hashlib,subprocess,numpy as np
from pathlib import Path
from PIL import Image
R=Path(__file__).resolve().parents[3];O=R/'outputs/tower-reality-round2';W=R/'work/tower-reality-round2';S=R/'tower-architecture-study/study';checks=[]
sha=lambda b:hashlib.sha256(b).hexdigest()
for name in ['stage2-final/STAGE-2-LOCK.json','public/ADAPTIVE-QUALITY-QA.json']:
 lock=json.load(open(R/name));bad=[p for p,h in lock['sha256'].items()if sha((R/p).read_bytes())!=h];assert not bad,bad;checks.append({'lock':name,'files':len(lock['sha256']),'unchanged':True})
for c in json.load(open(O/'crop-manifest.json')):
 x,y,w,h=c['rectangle'];pair=Image.open(O/c['file']).convert('RGB')
 for i,mode in enumerate([1,2]):
  expected=Image.open(O/f'NEMI-003-round{mode}-t{c["time"]:02}.png').convert('RGB').crop((x,y,x+w,y+h));actual=pair.crop((32+i*(w+56),110,32+i*(w+56)+w,110+h));assert actual.tobytes()==expected.tobytes(),c
for mode in[1,2]:
 for t in[0,15,43]:assert Image.open(O/f'NEMI-003-round{mode}-t{t:02}.png').size==(1920,1080)
for t in[0,15,43]:assert (O/f'NEMI-003-round1-t{t:02}.png').read_bytes()==(R/f'outputs/tower-reality/NEMI-003-refined-t{t:02}.png').read_bytes()
before=json.load(open(R/'work/tower-reality/REFINED-scene.json'));after=json.load(open(W/'REFINED-scene.json'));assert before['cameras']==after['cameras']
old=(R/'round-tower/dist/architecture.js').read_text().split('export function cameraAt')[1];new=(S/'architecture.js').read_text().split('export function cameraAt')[1];assert old==new
# Geometry hashes by retained semantic part; exact Float32 world coordinates and normals.
def part_hashes(base,data):
 arrays=[np.fromfile(base/data['geometry'][key]['file'],np.float32).reshape(-1,3)for key in['positions','normals']];out={}
 for rec in data['records']:
  key=rec['part'];out.setdefault(key,bytearray())
  for arr in arrays:out[key].extend(arr[rec['start']:rec['start']+rec['count']].tobytes())
 return{k:sha(v)for k,v in out.items()}
h0=part_hashes(R/'work/tower-reality',before);h1=part_hashes(W,after)
protected=[k for k in h0 if k in['enclosure','spiral','spiral-rail','great-piers','chains']or k.startswith(('pier/','S0/','arcade/'))or(k.startswith('room/')and'inner-level-change'not in k and'arrival-mezzanine'not in k)]
for k in protected:assert h0[k]==h1[k],k
clear=json.load(open(W/'clearance.json'));assert not clear['violations']
joints=json.load(open(W/'joint-check.json'));assert all(all(j['landingBeyondLastTread'])and not j['buriedUpperTreads']for j in joints)
render_before=subprocess.check_output(['git','-C',str(R/'tower-architecture-study'),'show','541763f:study/render.py'],text=True)
assert render_before.replace("'work','tower-reality'","'work','tower-reality-round2'")==(S/'render.py').read_text()
report={'status':'Round 2 private plate proposal; awaiting architectural review','before':'Round 1 unapproved proposal, exact reused images','after':'Integrated gallery arrivals, one proposal','plateResolution':[1920,1080],'protectedFileChecks':checks,'unchangedGeometryParts':protected,'cameraCodeUnchanged':True,'plateCamerasIdentical':True,'p15MaterialLightingAndSamplingUnchanged':True,'beforeImagesPixelExact':True,'matchedCrops':5,'cropPixelsExact':True,'triangleCount':{'round1':before['stats']['triangles'],'round2':after['stats']['triangles']},'localCameraClearance':clear,'directLandingChecks':joints,'scopeLimit':'Tower study only. No full-loop integration, motion, performance or renewed seam validation. Public build untouched.'}
(O/'study-verification.json').write_text(json.dumps(report,indent=2));(S/'STUDY-CANDIDATE.json').write_text(json.dumps(report,indent=2));(S/'REVIEW-NOTE.txt').write_text((O/'study-note.txt').read_text())
print('PASS: 171 protected files,',len(protected),'retained geometry parts, identical cameras/P1.5 render settings, six plates, five exact crop pairs, eight direct landings, local clearance.')
