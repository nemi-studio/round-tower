from pathlib import Path
from PIL import Image
import hashlib,shutil,json
W=Path('work/visual-remediation');R=Path('tower-architecture-study');S=R/'static'
plate=Image.open(W/'after/1/native-15.png').convert('RGB')
assert plate.size==(1920,1080)
plate.save(S/'media/plate.jpg',quality=96,subsampling=0)
Image.open(W/'after/1/native-0.png').convert('RGB').save(S/'media/film-poster.jpg',quality=96,subsampling=0)
poster=W/'final-ambient-poster.webp';plate.save(poster,quality=96,method=6)
digest=hashlib.sha256(poster.read_bytes()).hexdigest()[:12]
for old in(S/'assets').glob('ambient-poster-*.webp'):old.unlink()
name='ambient-poster-'+digest+'.webp';shutil.copyfile(poster,S/'assets'/name)
film=json.load(open(W/'fallback-film.json'));assert film['frames']==720 and film['seconds']==30
shutil.copyfile(film['output'],S/'media/passage-30s.mp4')
# Replace only the artwork rectangle; preserve the existing Nemi furniture.
og=Image.open(S/'og.jpg').convert('RGB');assert og.size==(1200,630)
og.paste(plate.resize((960,540),Image.Resampling.LANCZOS),(120,43));og.save(S/'og.jpg',quality=94,subsampling=0)
embed=(R/'src/ambient/webflow-embed.template.html').read_text().replace('__POSTER_URL__','http://127.0.0.1:4323/assets/'+name).replace('__AMBIENT_URL__','http://127.0.0.1:4323/ambient')
Path('work/ambient-final/embed-local.html').write_text(embed)
json.dump({'poster':name,'startSeconds':15,'lighting':'DRAMATIC DIRECTIONAL','candidateOnly':True,'film':film},open(W/'candidate-media.json','w'),indent=2)
print('Candidate media updated',name)
