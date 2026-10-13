from pathlib import Path
import subprocess,sys
W=Path('work/visual-remediation');blender='/Volumes/Blender/Blender.app/Contents/MacOS/Blender';python='/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'
for group in['tower','hall','stepped','return']:
 with open(W/('bake-'+group+'.log'),'w')as log:subprocess.run([blender,'--background','--python',str(W/'bake.py'),'--',group],stdout=log,stderr=subprocess.STDOUT,check=True)
 assert 'GUIDE_COMPLETE '+group in (W/('bake-'+group+'.log')).read_text(),group+' lighting bake failed'
 with open(W/('denoise-'+group+'.log'),'w')as log:subprocess.run([python,str(W/'denoise.py'),group],stdout=log,stderr=subprocess.STDOUT,check=True)
 with open(W/('install-'+group+'.log'),'w')as log:subprocess.run([python,str(W/'install-light.py'),group],stdout=log,stderr=subprocess.STDOUT,check=True)
 if group=='tower':subprocess.run([python,str(W/'cut-departure.py')],check=True)
 print('COMPLETE',group,flush=True)
