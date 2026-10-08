from pathlib import Path
import subprocess,os,json
from PIL import Image,ImageFilter
W=Path(__file__).resolve().parent;PY='/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3';B='/private/tmp/nemi-blender-integration/Blender.app/Contents/MacOS/Blender'
subprocess.run([PY,str(W/'pad.py'),'tower'],check=True)
with open(W/'tower-denoise.log','w')as out:subprocess.run([B,'-b','--factory-startup','--python-exit-code','1','--python',str(W/'denoise.py'),'--','tower'],stdout=out,stderr=subprocess.STDOUT,check=True,env={**os.environ,'CYCLES_METAL_DISABLE_BINARY_ARCHIVES':'1'})
Image.open(W/'tower-clean.png').filter(ImageFilter.GaussianBlur(1.25)).save(W/'tower-filtered.png')
m=json.load(open(W/'tower-light.json'));m['transfer']={'method':'selected-to-active from exact approved mesh','cageExtrusion':.025,'maximumRayDistance':.10,'atlasGutterPixels':8,'bakeMarginPixels':2};(W/'tower-light.json').write_text(json.dumps(m,indent=2));print('READY',flush=True)
