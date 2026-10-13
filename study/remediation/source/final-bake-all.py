from pathlib import Path
import subprocess,os,time,json,hashlib
W=Path('work/visual-remediation')
blender='/Volumes/Blender/Blender.app/Contents/MacOS/Blender'
python='/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'
environment={**os.environ,'PYTHONPATH':'work/p15-final/pydeps'}
started=time.time();completed=[]
for group in ['tower','hall','stepped','return']:
    meta=W/'light'/(group+'-light.json');logpath=W/('final-bake-'+group+'.log');choice=json.load(open(W/'lighting-choice.json'));records={r['id']:r for r in json.load(open(W/'geometry/scene.json'))};prior=json.load(open(meta))if meta.exists()else{}
    all_geometry_current=bool(prior.get('geometryHashes')) and all(key in records and value==records[key]['attributes']['position']['sha256'] for key,value in prior.get('geometryHashes',{}).items())
    reusable=prior.get('samples')==(4096 if group=='return' else 1024) and all_geometry_current and prior.get('lighting',{}).get('presetsSha256')==choice['presetsSha256'] and prior.get('geometryHashes',{}).get(group)==records[group]['attributes']['position']['sha256'] and prior.get('uvSha256')==hashlib.sha256((W/'light'/(group+'-uv.f32')).read_bytes()).hexdigest() and logpath.exists() and 'FINAL_BAKE_COMPLETE '+group in logpath.read_text()
    if not reusable:
        with open(logpath,'w')as log:
            subprocess.run([blender,'-b','-t','10','--python-exit-code','1','--python',str(W/'final-bake.py'),'--',group],stdout=log,stderr=subprocess.STDOUT,check=True)
    else:print('REUSE_COMPLETED_SELECTED_BAKE',group,flush=True)
    if 'GUIDE_COMPLETE '+group not in logpath.read_text():
        with open(logpath,'a')as log:
            subprocess.run([blender,'-b','-t','10','--python-exit-code','1','--python',str(W/'final-bake.py'),'--',group],env={**environment,'GUIDE_ONLY':'1'},stdout=log,stderr=subprocess.STDOUT,check=True)
    assert 'GUIDE_COMPLETE '+group in logpath.read_text()
    for script in ['denoise.py','dilate-radiance.py','install-light.py']:
        with open(W/('final-'+group+'-'+script+'.log'),'w')as log:
            subprocess.run([python,str(W/script),group],env=environment,stdout=log,stderr=subprocess.STDOUT,check=True)
    if group=='tower':subprocess.run([python,str(W/'sync-departure.py')],check=True)
    completed.append(group)
    json.dump({'completed':completed,'elapsedSeconds':time.time()-started,'lighting':'DRAMATIC DIRECTIONAL'},open(W/'final-bake-progress.json','w'),indent=2)
    print('FINAL_GROUP_COMPLETE',group,flush=True)
