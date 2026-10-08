from pathlib import Path
import hashlib,json
R=Path(__file__).resolve().parents[1].parent;W=R/'work/tower-integration';before=json.load(open(W/'before-file-hashes.json'));bad=[]
for name,sha in before.items():
 p=R/name
 if not p.exists() or hashlib.sha256(p.read_bytes()).hexdigest()!=sha:bad.append(name)
(W/'protected-files.json').write_text(json.dumps({'checked':len(before),'changed':bad,'pass':not bad},indent=2));print('PROTECTED',len(before),bad)
