"""Assemble the review package from finished, build-matched evidence only."""
from pathlib import Path
from html import escape as e
import json,hashlib,shutil,statistics
W=Path('work/visual-remediation');O=Path('outputs/visual-remediation');R=Path('tower-architecture-study')
read=lambda name:json.load(open(W/name))
lock=R/'study/remediation/REMEDIATION-LOCK.json';build=hashlib.sha256(lock.read_bytes()).hexdigest()
qa=read('qa.json');numeric=read('numerical.json');identity=read('identity-hosted.json');perf=read('performance.json');adaptive=read('adaptive-monitor.json')
visual=read('visual-review.json');preview=read('preview.json');clearance=read('clearance.json');route=read('new-path.json');maps=read('lightmap-audit.json')
assert visual['status']=='passed' and visual['lockSha256']==build
assert all(r['boundaryEqual'] and not r['failures'] for r in qa['runs'])
assert not qa['samples']['failures'] and not qa['samples']['legacy'] and not qa['errors']
assert not qa['seam']['duplicateAdjacent'] and numeric['exactStateEqual'] and identity['pass'] and clearance['pass']
for data in[qa,numeric,identity,perf,adaptive]:assert data['_build']['lockSha256']==build
floor=visual['retainedFloor'];playback=[]
for quality in[1,floor]:
    run=read('uninterrupted/'+str(quality)+'/run.json');assert not run['errors'] and run['frames'][-1]['t']>=route['duration']+2
    playback.append(run)
assert all(x['lighting']=='DRAMATIC DIRECTIONAL' for x in maps['surfaces'])
evidence=O/'evidence';evidence.mkdir(exist_ok=True)
files=['qa.json','numerical.json','path-qa.json','geometry-audit.json','coplanar-audit.json','clearance.json','lightmap-audit.json','uv-overlap-audit.json','performance.json','adaptive-monitor.json','quality-contract.json','identity.json','identity-hosted.json','motion-metrics.json','switch-check.json','backface-check.json','visual-review.json','candidate-media.json','lighting-choice.json','preview.json','junction-surface-repair.json','terminal-junction-repair.json','side-opening-repair.json','production-integrity.json','reference-device.json','main-clock.json']
for name in files:shutil.copyfile(W/name,evidence/name)
shutil.copyfile(lock,evidence/lock.name)
for quality in[1,floor]:shutil.copyfile(W/'uninterrupted'/str(quality)/'run.json',evidence/f'uninterrupted-{quality}.json')
parts=['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Round Tower — final corrected candidate</title><style>body{margin:0;background:#f7f5ef;color:#272824;font:17px/1.55 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:48px 28px 100px}h1{font-size:42px;font-weight:450;line-height:1.12}h2{margin-top:64px;font-weight:500}h3{font-weight:500}a{color:inherit;text-underline-offset:4px}img,video{display:block;max-width:100%;height:auto;margin:22px 0}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:14px}td,th{text-align:left;padding:10px;border-bottom:1px solid #ccc9c0}.muted{color:#66675f;font-size:14px}.cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}code{overflow-wrap:anywhere;font-size:12px}@media(max-width:700px){.cards{display:block}main{padding:28px 18px}table{font-size:12px}td,th{padding:5px}}</style><main><p class="muted">NEMI / RESEARCH 003 · REVIEW CANDIDATE</p><h1>Round Tower<br>Dramatic Directional</h1>']
def paragraph(s):parts.append('<p>'+s+'</p>')
def heading(s):parts.append('<h2>'+e(s)+'</h2>')
def image(file,alt):parts.append(f'<a href="{e(file)}"><img loading="lazy" src="{e(file)}" alt="{e(alt)}"></a>')
def link(file,label):return f'<a href="{e(file)}">{e(label)}</a>'
paragraph('The selected static lighting is applied across the corrected loop. Production and Webflow remain unchanged; this package is for final approval.')
paragraph(link(preview['url'],'Open the main preview and complete passage')+' · '+link(preview['url']+'/ambient-review.html','Open the ambient preview'))
paragraph(f'Complete passage: {int(route["duration"]//60)}:{route["duration"]%60:05.2f}. Return: {route["postDistance"]:.3f} scene units / {route["postSeconds"]:.3f} seconds. Physical pace: {route["speed"]:.9f} units/second. One impossible boundary.')
image('full-loop-contact.jpg','Complete corrected loop at equal-size frames')
heading('Lighting and visual review')
for note in visual['notes']:paragraph(e(note))
paragraph(e(visual['method']))
paragraph(f'Native presentation was exercised through the uninterrupted loop at 1920 × 1080, quality 1.00 and {floor:.2f}. The review captures retain every elapsed second; capture overhead is excluded from performance measurement.')
parts.append('<div class="cards">')
for t,label in[(15,'Round Tower'),(143.5772,'Long Hall'),(365.9904,'Stepped Hall'),(523,'Final return')]:
    parts.append('<section><h3>'+label+'</h3>');image(f'plate-{t}.png',label+' final plate');parts.append('</section>')
parts.append('</div>')
heading('Corrections and comparisons')
paragraph(link('defect-map.json','Defect map with exact time ranges')+' · '+link('regression-capture-manifest.json','Regression capture manifest'))
parts.append('<ul>')
for row in json.load(open(O/'comparisons.json')):parts.append('<li>'+link(row['image'],row['title'])+'</li>')
parts.append('</ul>')
paragraph(link('arch-resolution-native.png','Native Tower arch comparison')+' · '+link('quality-native-crops.png','1.00 / 0.85 / 0.80 native detail')+' · '+link('complete-seam-comparison.jpg','Complete old/new return sequence'))
image('seam-plan.png','Corrected return plan and timing')
heading('Motion checks')
paragraph('Recorded from real-time playback at fixed quality. Each excerpt preserves the automatic route and its physical pace; the boundary excerpt continues from the last five seconds into the first five seconds.')
for name,label in[('tower-arches','Tower arches'),('tower-stair','Suspended stair'),('hall-threshold','Long Hall → Stepped Hall'),('return-threshold','Stepped Hall → Return'),('return','Descending return'),('join-threshold','Tower threshold'),('landing','Tower landing reveal'),('overlap','Loop boundary')]:
    parts.append('<h3>'+label+'</h3><div class="cards">')
    for q in[1,floor]:
        source=W/'motion'/f'{name}-{q}.webm';dest=O/'motion'/source.name;dest.parent.mkdir(exist_ok=True);shutil.copyfile(source,dest)
        parts.append(f'<section><p class="muted">Quality {q:.2f}</p><video controls preload="none" playsinline src="motion/{e(source.name)}"></video></section>')
    parts.append('</div>')
heading('Boundary, determinism and geometry')
paragraph(f'Exact State(T) = State(0) passes. Repeated native frames match at all three tested tiers; {qa["samples"]["samples"]} every-second samples match in reverse order. The 60 Hz boundary check has {qa["seam"]["samples"]} samples and no duplicate adjacent frames. Changing the drawing-buffer tier preserves scene state; restoring 1.00 restores the exact pixels.')
paragraph(f'Main, ambient and the corrected study match exactly at {len(identity["samples"])} canonical positions. Both presentation shells import the same renderer module and radiance assets.')
paragraph('Camera clearance passes at 120 samples per second, with a conservative bound between samples and a 0.23-unit near-plane envelope. Geometry, coplanar, UV-overlap and runtime backface findings are documented in the evidence files and visual-review note.')
parts.append('<table><tr><th>Room</th><th>Minimum clearance</th><th>Conservative lower bound</th></tr>')
for name,row in clearance['results'].items():parts.append(f'<tr><td>{e(name)}</td><td>{row["minimum"]:.4f}</td><td>{row["continuousLowerBound"]:.4f}</td></tr>')
parts.append('</table>')
paragraph('Final static bake: Cycles Metal, 1024 samples, seed 3003, six diffuse bounces. Corrected UVs, eight-pixel island padding, gutter-only dilation, lossless grayscale radiance, clamp-to-edge and bounded trilinear mip levels 0–2. The hero-room atlases are 8192² and the near-camera Return atlas is 4096²; per-face density distributions and the appended reveal charts are reported separately. No animated exposure, moving light, live shadow map, hatch, noise or screen-space dirt.')
heading('Desktop performance')
rows=perf['rows'];device=rows[0]['device'];paragraph('Reference machine: Apple M5 Pro, 48 GiB, macOS 26.6.2. '+e(device['browser'])+'. '+e(device['renderer'])+'.')
paragraph('Completed-render cost includes browser/driver submission and GPU completion, measured by synchronous one-pixel readback. Display cadence is diagnostic only. Each section excludes 180 warm-up frames and records 360 completed frames. GPU timer results are reported only when available and valid. No bake or other review render ran during this measurement.')
parts.append('<table><tr><th>Renderer</th><th>Resolution</th><th>Section</th><th>Mean ms</th><th>p95 ms</th><th>p99 ms</th><th>GPU mean ms</th></tr>')
for row in rows:
    c=row['completed'];g=row.get('gpu');gpu_mean=format(g['mean'],'.2f')if g else'Unavailable'
    parts.append(f'<tr><td>{e(row["build"])}</td><td>{row["viewport"][0]} × {row["viewport"][1]}</td><td>{e(row["section"])}</td><td>{c["mean"]:.2f}</td><td>{c["p95"]:.2f}</td><td>{c["p99"]:.2f}</td><td>{gpu_mean}</td></tr>')
parts.append('</table>')
paragraph(e(visual['qualityRecommendation']))
paragraph('The silent controller starts at 1.00, warms for at least three seconds and 180 frames, then samples every 200 ms. A downstep requires two consecutive eight-second windows with p95 ≥ 14 ms and at least 20% of samples ≥ 14 ms. It never steps up automatically. The complete-loop monitor and tier-change times are included in '+link('evidence/adaptive-monitor.json','the adaptive report')+'.')
paragraph('No lower-performance physical desktop/laptop was available. Controller simulations are identified separately and are not presented as physical-device qualification.')
heading('Evidence and scope')
paragraph('The ambient checks use an instrumented cross-origin review fixture. They do not constitute Webflow staging approval. No Webflow page or production deployment was changed.')
parts.append('<ul>')
for name in files:parts.append('<li>'+link('evidence/'+name,name)+'</li>')
parts.append('</ul>');paragraph('Candidate lock: <code>'+build+'</code>.')
parts.append('</main></html>');(O/'final-review.html').write_text('\n'.join(parts))
print('FINAL_REVIEW_PACKAGE',build)
