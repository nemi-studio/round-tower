from pathlib import Path
import gzip,json,hashlib,shutil
G=Path('work/visual-remediation/geometry');A=Path('tower-architecture-study/study/integration/assets/remediation');A.mkdir(exist_ok=True);src=[r for r in json.load(open(G/'scene.json')) if r['id']!='exit'];before=after=0;keep={'scene.json'}
for rec in src:
 assert rec.get('light'),rec['id']+' missing approved radiance'
 rec['attributes']={k:v for k,v in rec['attributes'].items()if k in['position','normal','aLightUV']}
 assert len(rec['attributes'])==3
 for k,a in rec['attributes'].items():
  raw=(G/a['file']).read_bytes();assert len(raw)==rec['vertices']*a['size']*4;assert hashlib.sha256(raw).hexdigest()==a['sha256'];compressed=gzip.compress(raw,compresslevel=9,mtime=0);a['file']+='.gz';a['encoding']='gzip';a['rawBytes']=len(raw);(A/a['file']).write_bytes(compressed);keep.add(a['file']);before+=len(raw);after+=len(compressed)
 shutil.copyfile(G/rec['light'],A/rec['light']);keep.add(rec['light'])
(A/'scene.json').write_text(json.dumps(src,indent=2))
for p in A.iterdir():
 if p.name not in keep:p.unlink()
print('GEOMETRY_COMPRESSION',before,after,'TOTAL',sum(p.stat().st_size for p in A.iterdir()))
