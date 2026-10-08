from pathlib import Path
import json,math,html
R=Path(__file__).resolve().parents[3];W=R/'work/tower-reality-round2';O=R/'outputs/tower-reality-round2'
d=json.load(open(W/'REFINED-scene.json'));F={f['id']:f for f in d['flights']}
S=['<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1700" viewBox="0 0 2400 1700"><defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 1 L 9 5 L 0 9 Z" fill="#303631"/></marker></defs><rect width="2400" height="1700" fill="#f3f1eb"/>']
def text(x,y,s,size=24,fill='#303631',serif=False,anchor='start'):
 S.append(f'<text x="{x}" y="{y}" font-family="{("Georgia" if serif else "Arial")}" font-size="{size}" fill="{fill}" text-anchor="{anchor}">{html.escape(s)}</text>')
def line(a,b,col='#999d94',w=2,dash='',arrow=False):S.append(f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{col}" stroke-width="{w}"'+(f' stroke-dasharray="{dash}"'if dash else'')+(' marker-end="url(#arrow)"'if arrow else'')+'/>')
def path(points,col='#777e72',w=2,fill='none',dash=''):
 S.append('<path d="M '+' L '.join(f'{x:.2f} {y:.2f}'for x,y in points)+'" stroke="'+col+'" stroke-width="'+str(w)+'" fill="'+fill+'"'+(f' stroke-dasharray="{dash}"'if dash else'')+'/>')
def xy(x,z):return(650+x*9,820+z*9)
def radial(a,r):return xy(math.sin(a)*r,math.cos(a)*r)
def sector(a,inner=37.6,outer=47.5,half=math.pi/18):
 return [radial(a-half+i*half/24,outer)for i in range(49)]+[radial(a+half-i*half/24,inner)for i in range(49)]+[radial(a-half,outer)]
text(60,57,'NEMI  /  RESEARCH 003',24);text(60,122,'Integrated circulation',54,serif=True)
text(60,175,'Round 2 · one architectural proposal · exact study coordinates; no camera or route change',24,'#74796f')
text(70,237,'PLAN  /  PRIMARY DIAGONALS + SECONDARY RANGES',22)
for radius in[37.6,44,54.5]:S.append(f'<circle cx="650" cy="820" r="{radius*9}" fill="none" stroke="#c1c5b9" stroke-width="2"/>')
# Retained drum rhythm and pier footprints.
for j in range(18):
 a=j*math.pi/9
 line(radial(a-math.pi/18,40.8),radial(a-math.pi/18,55),'#bdc0b6',6)
 text(*radial(a,57.5),f'{j:02}',18,'#777d72',anchor='middle')
for l in d['landings']:
 path(sector(l['bay']*math.pi/9,inner=l['innerRadius']),col='#959a8e',w=1.5,fill='#deded3')
# Locked central piers, visually kept distinct from new landing supports.
for x,z in[(-24,-28),(24,-28),(-24,8)]:
 X,Y=xy(x-2,z-2.5);S.append(f'<rect x="{X}" y="{Y}" width="36" height="45" fill="#999f93"/>')
for i in[2,3,1,4]:
 f=F[i];a=xy(f['from'][0],f['from'][2]);b=xy(f['to'][0],f['to'][2]);primary=i in[1,4]
 line(a,b,'#303631'if primary else'#90988c',9 if primary else 4,''if primary else'13 10',True)
 # A short label badge on the actual plan centreline.
 u={1:.42,2:.64,3:.64,4:.48}[i];x=a[0]+(b[0]-a[0])*u;y=a[1]+(b[1]-a[1])*u
 S.append(f'<rect x="{x-30}" y="{y-24}" width="60" height="43" rx="4" fill="#f3f1eb"/>');text(x,y+7,f'S{i}',24,anchor='middle')
 for p in[a,b]:S.append(f'<circle cx="{p[0]}" cy="{p[1]}" r="7" fill="#303631"/>')
# Actual concealed side passages beyond primary arrivals; do not imply a new route.
for bay in[9,13,14,6]:
 a=bay*math.pi/9;pts=[radial(a-i*.015,49.5)for i in range(15)]
 path(pts,'#697266',3,dash='7 7');line(pts[-2],pts[-1],'#697266',3,arrow=True)
text(80,1395,'Solid arrows: primary ascent. Dashed: secondary / concealed circulation.',22)
text(80,1432,'Pale sectors: thick gallery landings. Grey blocks: locked central piers.',22)
text(80,1469,'The camera follows the unchanged helical stair, not these added connections.',22,'#74796f')
# Right register: dimensions and direct floor-to-floor connection, not a topology plan.
line((1260,236),(1260,1530),'#c4c8bc',2)
text(1330,237,'DIRECT CONNECTIONS',23)
for k,i in enumerate([4,1,2,3]):
 f=F[i];y=295+k*224;run=math.hypot(f['to'][0]-f['from'][0],f['to'][2]-f['from'][2]);rise=f['to'][1]-f['from'][1]
 names={4:'Principal suspended stair',1:'Lower crossing',2:'High secondary crossing',3:'Undercroft crossing'}
 text(1330,y,f'S{i}  /  {names[i]}',30,serif=True)
 text(1330,y+37,f'{f["from"][1]:+.1f} → {f["to"][1]:+.1f} gallery level    ·    stair width {f["width"]:.2f}',22,'#667060')
 # One unbroken flight; short horizontal strokes are the actual landing conditions.
 line((1330,y+130),(1450,y+130),'#929889',9)
 line((1450,y+130),(2040,y+74),'#303631'if i in[1,4]else'#929889',7,'',True)
 line((2040,y+74),(2260,y+74),'#929889',9)
 text(1560,y+153,f'{run:.2f} horizontal run   /   {rise:.2f} rise   /   {f["steps"]} treads',20,'#667060')
text(1330,1240,'LANDINGS  /  ALL EIGHT ENDS',23)
for y,s in[(1280,'S4: 12.71 inner chord width × 10.90 radial depth.'),(1317,'S1–S3: 13.06 inner chord × 9.90 radial depth.'),(1354,'2.05 stone thickness; bearings align with existing piers.'),(1391,'16.50 outer chord; 11.90 arcade / 5.00 side passage.'),(1428,'S4 upper arrival enters the new bay-09 vaulted recess.'),(1465,'Dimensions in scene units; section sketches are schematic.')]:text(1330,y,s,22,'#667060')
line((60,1550),(2340,1550),'#c4c8bc',2)
text(60,1600,'Removed: detached endpoint pads, narrow correction bridges, hanger ties and rail doglegs.',24)
text(60,1640,'Retained: vaulted depth, dark undercroft, broad articulation, camera stair, central columns and chains.',24,'#74796f')
S.append('</svg>');(O/'NEMI-003-round2-circulation.svg').write_text('\n'.join(S))
