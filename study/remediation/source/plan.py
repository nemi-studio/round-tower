from pathlib import Path
from html import escape
import json,math
W=Path('work/visual-remediation');O=Path('outputs/visual-remediation');O.mkdir(exist_ok=True);r=json.load(open(W/'new-path.json'));nodes=r['nodes'];pts=r['points'];fmt=lambda t:f'{int(t//60)}:{t%60:05.2f}'
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1280" viewBox="0 0 1800 1280"><rect width="1800" height="1280" fill="#f7f5ef"/><style>text{font-family:Arial,sans-serif;fill:#292925}.small{font-size:19px}.label{font-size:23px}.mono{font-family:monospace;font-size:19px}</style>']
def text(x,y,s,size=23):svg.append(f'<text x="{x}" y="{y}" font-size="{size}">{escape(str(s))}</text>')
def line(x1,y1,x2,y2,color='#99978f',width=2,dash=''):svg.append(f'<path d="M{x1},{y1} L{x2},{y2}" fill="none" stroke="{color}" stroke-width="{width}" stroke-dasharray="{dash}"/>')
text(60,57,'NEMI     /     RESEARCH 003',20);text(60,115,'Corrected return · one impossible boundary',38);text(60,156,'Plan and timing • constant physical pace • local return geometry replaces the rejected approach',21)
# Topological sequence is deliberately separated from metric plan.
segments=[('Tower',0,60),('Exit / Long Hall',60,220),('Threshold',220,255.4901),('Stepped Hall',255.4901,r['outboundDuration']),('Rebuilt return',r['outboundDuration'],r['duration'])]
for i,(label,a,b)in enumerate(segments):
 x=60+1680*a/r['duration'];w=1680*(b-a)/r['duration'];svg.append(f'<rect x="{x}" y="205" width="{w-3}" height="39" fill="{["#343633","#95978e","#b8b8ac","#aaa99c","#6e7e78"][i]}"/>');text(x,273,label,17);text(x,300,fmt(a),18)
text(1580,300,fmt(r['duration']),18)
text(60,355,'RETURN PLAN  /  source coordinates',22);text(965,355,'SPATIAL BEATS',22)
# Return local XZ, meaningful metric scale.
s=8.5;X=lambda x:100+(x+120)*s;Y=lambda z:770-z*s
svg.append('<polyline points="'+' '.join(f'{X(p["p"][0]):.2f},{Y(p["p"][2]):.2f}'for p in pts)+'" fill="none" stroke="#d7dbd3" stroke-width="54" stroke-linejoin="round"/>')
svg.append('<polyline points="'+' '.join(f'{X(p["p"][0]):.2f},{Y(p["p"][2]):.2f}'for p in pts)+'" fill="none" stroke="#384f46" stroke-width="3"/>')
for i,n in enumerate(nodes):
 x,y=X(n['position'][0]),Y(n['position'][2]);svg.append(f'<circle cx="{x}" cy="{y}" r="13" fill="#f7f5ef" stroke="#384f46" stroke-width="2"/>');text(x-5,y+5,i+1,14)
 text(965,400+i*35,f'{i+1:02d}  {fmt(n["time"])}   {n["id"]}',20)
# The two untravelled halls use their built dimensions and local orientation.
def at(d):
 for a,b in zip(pts,pts[1:]):
  if a['d']<=d<=b['d']:
   f=(d-a['d'])/(b['d']-a['d']);return[a['p'][j]+f*(b['p'][j]-a['p'][j])for j in range(3)]
 return pts[-1]['p']
for distance,side,depth,width in[(61,1,8,10),(69,-1,24,17)]:
 p=at(distance);a=at(distance-.025);b=at(distance+.025);dx=b[0]-a[0];dz=b[2]-a[2];length=math.hypot(dx,dz);dx/=length;dz/=length;rx=dz*side;rz=-dx*side
 def corner(u,v):return[X(p[0]+dx*u+rx*(3.5+v)),Y(p[2]+dz*u+rz*(3.5+v))]
 corners=[corner(u,v)for u,v in[(-width/2,0),(width/2,0),(width/2,depth),(-width/2,depth)]]
 svg.append('<polygon points="'+' '.join(f'{x:.2f},{y:.2f}'for x,y in corners)+'" fill="none" stroke="#a5ada2" stroke-width="2"/>')
 x,y=corner(0,0);line(X(p[0]),Y(p[2]),x,y,'#8f998f',10)
text(500,982,'Views into untravelled halls',18);line(95,1010,180,1010,'#292925',3);text(95,1040,'10 scene units',17)
x,y=X(-116),Y(26.8);svg.append('<polyline points="'+' '.join(f'{X(p["p"][0]):.2f},{Y(p["p"][2]):.2f}'for p in r['overlapPoints'])+'" fill="none" stroke="#384f46" stroke-width="3" stroke-dasharray="6 5"/>');svg.append(f'<circle cx="{x}" cy="{y}" r="18" fill="#384f46"/>');svg.append(f'<text x="{x-6}" y="{y+7}" fill="white" style="fill:white;font:20px Arial">J</text>');text(60,450,'J = exact canonical Tower t=0',19)
text(965,856,'J   '+fmt(r['duration'])+'   canonical Tower t=0',23)
text(965,904,f'Return distance   {r["postDistance"]:.3f} scene units',22);text(965,942,f'Return duration   {r["postSeconds"]:.3f} s',22);text(965,980,f'Physical speed   {r["speed"]:.9f} units/s',22);text(965,1018,f'Change from rejected loop   +{r["duration"]-518.4411725213754:.3f} s',22)
line(60,1090,1740,1090);text(60,1140,'One fixed coordinate mapping; no second join, correction drift, held frame or fade.',23);text(60,1180,'The last 12 seconds follow the analytic Tower trajectory. The same Tower and return geometry remain around J.',21);text(60,1220,'The curved vault and deep radial arch restrict the earlier view; the Tower emerges only on the final landing.',21)
svg.append('</svg>');(O/'seam-plan.svg').write_text('\n'.join(svg));print('PLAN',fmt(r['duration']))
