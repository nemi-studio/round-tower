"""Prepare local review only after all selected maps finish. Never deploy."""
from pathlib import Path
import json,time,subprocess,os
W=Path('work/visual-remediation');python='/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'
while True:
    progress=json.load(open(W/'final-bake-progress.json'))
    if progress['completed']==['tower','hall','stepped','return']:break
    time.sleep(10)
def run(args,name,cwd=None,extra=None):
    with open(W/(name+'.log'),'w')as log:
        subprocess.run(args,cwd=cwd,env={**os.environ,**(extra or{})},stdout=log,stderr=subprocess.STDOUT,check=True)
    print('LOCAL_PREFLIGHT_COMPLETE',name,flush=True)
run([python,str(W/'lightmap-audit.py')],'lightmap-final-audit')
run([python,str(W/'package-assets.py')],'package-final-assets')
run(['node',str(W/'lock.mjs')],'lock-final-assets')
run(['npm','run','build:candidate'],'build-final-candidate',cwd='tower-architecture-study',extra={'NEMI_AMBIENT_REVIEW':'1'})
run(['node',str(W/'quick-check.cjs')],'quick-final-candidate')
json.dump({'status':'local radiance ready for visual inspection','productionChanged':False,'WebflowChanged':False},open(W/'post-bake-preflight.json','w'),indent=2)
