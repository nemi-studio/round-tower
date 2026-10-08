from pathlib import Path
import shutil,json,hashlib
R=Path(__file__).resolve().parents[2];I=R/'tower-architecture-study/study/integration';W=R/'work/tower-integration'
for name in ['tower-filtered.png','tower-uv.f32','tower-light.json','connectors-filtered.png','connectors-light.json','exit-uv.f32','approach-uv.f32','threshold-uv.f32']:
 d=I/'assets/tower'/name;d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(W/name,d)
for name in ['hall-P1.5-filtered.png','hall-P1.5-light.json','hall-3-uv.f32','hall-4-uv.f32']:
 d=I/'assets/hall'/name;d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(R/'work/p15-motion'/name,d)
shutil.copy2(R/'work/rendering-language-lab/hall-scene.json',I/'assets/hall-reference.json')
manifest={str(p.relative_to(I)):hashlib.sha256(p.read_bytes()).hexdigest() for p in (I/'assets').rglob('*') if p.is_file()};(I/'ASSET-MANIFEST.json').write_text(json.dumps(manifest,indent=2))
s=(I/'main.js').read_text().replace("new URL('../../../work/tower-integration/',import.meta.url)","new URL('./assets/tower/',import.meta.url)").replace("new URL('../../../work/p15-motion/',import.meta.url)","new URL('./assets/hall/',import.meta.url)").replace("new URL('../../../work/rendering-language-lab/hall-scene.json',import.meta.url)","new URL('./assets/hall-reference.json',import.meta.url)");(I/'main.js').write_text(s)
(I/'.gitignore').write_text('/runtime/\n/assets/\n')
print('ASSETS',len(manifest))
