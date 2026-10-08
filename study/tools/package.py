from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,shutil,math,textwrap
R=Path(__file__).resolve().parents[3];O=R/'outputs/tower-reality-round2';W=R/'work/tower-reality-round2'
BG='#f3f1eb';INK='#2a2b28';MUTED='#696b63'
def font(n,serif=False):return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+('Georgia.ttf'if serif else'Arial.ttf'),n)
def txt(d,p,s,size=24,serif=False,fill=INK):d.text(p,s,font=font(size,serif),fill=fill)
for t in[0,15,43]:
 shutil.copyfile(R/f'outputs/tower-reality/NEMI-003-refined-t{t:02}.png',O/f'NEMI-003-round1-t{t:02}.png')
 shutil.copyfile(O/f'NEMI-003-refined-t{t:02}.png',O/f'NEMI-003-round2-t{t:02}.png')
def plate(mode,t):return Image.open(O/f'NEMI-003-round{mode}-t{t:02}.png').convert('RGB')
sheet=Image.new('RGB',(4008,3904),BG);d=ImageDraw.Draw(sheet)
txt(d,(56,42),'NEMI  /  RESEARCH 003',25);txt(d,(56,92),'Round Tower — integrated circulation',66,True)
txt(d,(56,184),'One round-two proposal. Identical cameras, P1.5 material and lights. Revised local stair and gallery geometry.',27,fill=MUTED)
txt(d,(56,244),'BEFORE  /  ROUND 1 PROPOSAL',27);txt(d,(2032,244),'AFTER  /  ROUND 2 PROPOSAL',27)
for i,(t,title)in enumerate([(0,'01  /  t=0 — entry composition'),(15,'02  /  t=15 — principal suspended diagonal'),(43,'03  /  t=43 — lower crossing and arcade depth')]):
 y=350+i*1170;txt(d,(56,y-48),title,26,fill=MUTED)
 sheet.paste(plate(1,t),(56,y));sheet.paste(plate(2,t),(2032,y))
d.line((56,3790,3952,3790),fill='#c6c7be',width=2)
txt(d,(56,3820),'1920 × 1080 per plate · FOV 61° · identical framing · before images reused exactly from round one',26,fill=MUTED)
txt(d,(56,3860),'Private architectural study · Public build unchanged · No full-loop integration · Stop for architectural review',24,fill=MUTED)
sheet.save(O/'NEMI-003-round2-comparison.png')
sheet.resize((1200,1169),Image.Resampling.LANCZOS).save(W/'comparison-preview.png')
crops=[
 ('01-primary-landing',15,(1160,70,720,420),'Primary suspended stair — upper landing','S4 meets the bay-09 gallery and recessed threshold directly.'),
 ('02-lower-gallery-junction',43,(840,350,650,330),'Lower stair landing / gallery junction','S4 foot: direct gallery connection, with onward passage behind the arcade.'),
 ('03-complete-connection',15,(640,0,1120,680),'Complete direct stair-to-threshold connection','S4: gallery +10.8 to the recessed threshold at +29.8. One unbroken flight.'),
 ('04-lower-mass',43,(890,625,810,435),'Lower dark mass','The principal crossing, transverse bridge and supported undercroft remain layered.'),
 ('05-layered-opening',43,(880,230,620,400),'Layered opening','Retained outer arch, deep vault, offset opening and chamber; no added texture.')]
manifest=[]
for slug,t,(x,y,w,h),title,caption in crops:
 image=Image.new('RGB',(w*2+120,h+232),BG);draw=ImageDraw.Draw(image)
 txt(draw,(32,22),title,30,True);txt(draw,(32,73),'BEFORE / ROUND 1',17);txt(draw,(w+88,73),'AFTER / ROUND 2',17)
 for i,mode in enumerate([1,2]):image.paste(plate(mode,t).crop((x,y,x+w,y+h)),(32+i*(w+56),110))
 txt(draw,(32,h+134),caption,18,fill=MUTED);txt(draw,(32,h+174),f't={t} · identical {w} × {h} px crops · 1:1 source pixels · no rescaling',17,fill=MUTED)
 image.save(O/f'NEMI-003-round2-detail-{slug}.png');manifest.append({'file':f'NEMI-003-round2-detail-{slug}.png','time':t,'rectangle':[x,y,w,h],'sourceScale':1})
json.dump(manifest,open(O/'crop-manifest.json','w'),indent=2)
# Exact geometry facts from the exported scene, not diagram estimates.
before=json.load(open(R/'work/tower-reality/REFINED-scene.json'));after=json.load(open(W/'REFINED-scene.json'));rows=[]
for old,new in zip(before['flights'],after['flights']):
 def metrics(f):
  dx,dy,dz=[f['to'][i]-f['from'][i]for i in range(3)];run=math.hypot(dx,dz)
  return{'headingDegrees':math.degrees(math.atan2(dx,dz)),'pitchDegrees':math.degrees(math.atan2(dy,run)),'horizontalRun':run,'rise':dy,'from':f['from'],'to':f['to'],'width':f['width'],'treads':f['steps']}
 rows.append({'id':new['id'],'before':metrics(old),'after':metrics(new)})
json.dump({'flights':rows,'landings':after['landings']},open(O/'circulation-dimensions.json','w'),indent=2)
note=['NEMI RESEARCH 003 — ARCHITECTURAL REALITY / ROUND 2','One proposal for review. Before = the unapproved round-one proposal.','',
'The main S4 diagonal now runs directly from the bay-13 gallery (+10.8) to a bay-wide landing and vaulted threshold at bay 09 (+29.8). Its two corrected endpoint pads and north-gallery bridge are gone. The flight rotates in plan and lengthens so it clears the locked central pier and meets the existing gallery elevations.',
'', 'S1 retains the steep lower crossing and now spans gallery −27.2 to +29.8. Its column landing, transverse catwalk and mezzanine correction are removed. S2 and S3 connect directly at existing gallery levels and remain secondary. The transverse bridge has straight broad end steps embedded in the gallery rather than separate endpoint pads.',
'', 'All eight stair landings are concentric stone gallery extensions. S4: 12.71-unit inner chord and 10.90 radial depth, allowing the full oblique stair width to arrive on stone. S1–S3: 13.06 inner chord and 9.90 radial depth. All widen to a 16.50 outer chord, with 2.05 slab thickness. The slab is cut to the actual oblique stair mouth, with an embedded bearing, so it does not bury the final treads. Broad haunches meet existing bay piers. Four 5.00-unit side passages continue behind the arcade at the primary landings; the new upper S4 threshold leads into an offset chamber.',
'', 'CHANGED ANGLES AND ENDPOINTS', 'Headings are clockwise from world +Z. Incline is above horizontal. Coordinates are (X,Y,Z) in scene units; revised Y is the walking surface, whereas round-one nominal endpoints were tread-centre datums.']
for r in rows:
 a,b=r['before'],r['after'];fmt=lambda p:'('+', '.join(f'{v:.2f}'for v in p)+')'
 note += [f'S{r["id"]}: heading {a["headingDegrees"]:.2f}° → {b["headingDegrees"]:.2f}°; incline {a["pitchDegrees"]:.2f}° → {b["pitchDegrees"]:.2f}°.',f'  Lower end {fmt(a["from"])} → {fmt(b["from"])}; upper end {fmt(a["to"])} → {fmt(b["to"])}.']
note += ['', 'REMOVED FROM ROUND ONE', 'Detached endpoint pads and bearing courses; small return guard frames; S1 column catwalk and mezzanine link; S2 corrective end stairs, vertical hanger ties and bearing plates; S3 independent abutment posts and end links; S4 corrective lower steps, north bridge and isolated corbel. The obsolete arrival mezzanines in bays 1/7 and 2/4 are also removed. Each flight has one open gallery guard and one masonry rear cheek, instead of paired exposed rails and extra stringers.',
'', 'RETAINED', 'The deeper rooms, inner vaults, offset thresholds, secondary chambers and their selected gallery fragments; broad stone articulation; helical stair body; lower pier foundations and dark mass. No new ornament or surface tuning.',
'', 'SCOPE', 'Same three 1920 × 1080 cameras and unchanged P1.5 static-render settings. Architectural shadowing is recomputed for the new geometry. Camera path, timing, FOV, pace, gallery elevations, central columns and chains are unchanged. Public production, other spaces and impossible-join code are untouched. This remains a Tower-only plate study; no full-loop integration or renewed motion/seam/performance claim. Stop for architectural review.']
(O/'study-note.txt').write_text('\n'.join(note)+'\n')
print('Three paired plates, five exact crop pairs, geometry dimensions and note created.')
