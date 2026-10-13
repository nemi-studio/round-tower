"""Local candidate QA queue. Never deploy or mark visual approval automatically."""
from pathlib import Path
import subprocess,os,time,json,hashlib
W=Path('work/visual-remediation');R=Path('tower-architecture-study');python='/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3';started=time.time();completed=[]
while True:
 p=W/'post-bake-preflight.json'
 if p.exists()and (os.environ.get('USE_COMPLETED_BAKE')=='1' or p.stat().st_mtime>started) and json.load(open(W/'final-bake-progress.json'))['completed']==['tower','hall','stepped','return']:break
 time.sleep(10)
def run(command,name,cwd=None,env=None):
 json.dump({'completed':completed,'running':name,'started':started},open(W/'final-review-progress.json','w'),indent=2)
 with open(W/(name+'.log'),'w')as log:subprocess.run(command,cwd=cwd,env={**os.environ,**(env or{})},stdout=log,stderr=subprocess.STDOUT,check=True)
 completed.append(name);print('COMPLETE',name,flush=True)
def stamp(file):
 p=W/file;data=json.load(open(p));data['_build']={'lockSha256':hashlib.sha256((R/'study/remediation/REMEDIATION-LOCK.json').read_bytes()).hexdigest(),'lighting':'DRAMATIC DIRECTIONAL'};json.dump(data,open(p,'w'),indent=2)
for job in['qa.cjs','switch-check.cjs','motion-metrics.cjs','capture.cjs','backface-check.cjs']:
 run(['node',str(W/'run-qa.cjs'),job],job.replace('.cjs','')+'-final')
run(['node',str(W/'motion.cjs')],'motion-final')
run(['node',str(W/'uninterrupted.cjs'),'1','.8'],'uninterrupted-final')
for q in['1','0.8']:stamp('uninterrupted/'+q+'/run.json')
run(['node',str(W/'fallback-film.cjs')],'fallback-film-final')
run([python,str(W/'update-candidate-media.py')],'candidate-media-final')
run(['npm','run','build:candidate'],'candidate-media-build',cwd=str(R),env={'NEMI_AMBIENT_REVIEW':'1'})
run(['node',str(W/'run-qa.cjs'),'identity.cjs'],'identity-final')
run(['node',str(W/'main-clock-qa.cjs')],'main-clock-final')
run(['node','tools/candidate-ui-qa.cjs','--url','http://127.0.0.1:4319','--out','../outputs/visual-remediation/ui-local'],'ui-local-final',cwd=str(R))
run(['node',str(W/'run-qa.cjs'),'ambient-qa.cjs'],'ambient-local-final')
run(['node',str(W/'run-qa.cjs'),'performance.cjs'],'performance-final')
json.dump({'completed':completed,'running':None,'status':'Local runs complete; human/model visual inspection and deployed QA still required','elapsedSeconds':time.time()-started},open(W/'final-review-progress.json','w'),indent=2)
