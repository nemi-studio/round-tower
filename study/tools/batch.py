import subprocess,os,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];W=ROOT/'work/tower-reality-round2';B='/private/tmp/nemi-blender-reality/Blender.app/Contents/MacOS/Blender'
preview='--preview' in sys.argv
jobs=[('REFINED',15),('REFINED',43),('REFINED',0)] if preview or '--refined' in sys.argv else [('CURRENT',15),('CURRENT',43),('CURRENT',0),('REFINED',15),('REFINED',43),('REFINED',0)]
for mode,t in jobs:
 args=[B,'-b','--factory-startup','--python-exit-code','1','--python',str(ROOT/'tower-architecture-study/study/render.py'),'--',mode,str(t)]+(['--preview']if preview else[])
 with open(W/f'{mode}-{t}.log','w')as log:subprocess.run(args,stdout=log,stderr=subprocess.STDOUT,check=True,env={**os.environ,'CYCLES_METAL_DISABLE_BINARY_ARCHIVES':'1'})
 print('COMPLETE',mode,t,flush=True)
