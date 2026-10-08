import * as THREE from 'three';
import {REVISED_FLIGHTS,LANDINGS} from './circulation.js';
// One proposal. Selected bay openings replace their shallow rear wall with real
// enclosed passage/chamber volumes. Other bays remain quiet and unchanged.
export const OPENED_BAYS=new Set(['0/10','1/12','1/11','0/9','-1/10','2/12','1/13','1/7','2/4','2/9']);
export const GALLERY_GAPS=new Map(LANDINGS.map(l=>[`${l.level}/${l.bay}`,[0,7.05]]));
// The low bridge meets the gallery at an existing inter-bay pier, not a new post.
for(const[k,v]of Object.entries({'0/13':[-4.5,3.9],'0/12':[6.5,2],'0/5':[4.5,3.9],'0/6':[-6.5,2],'2/17':[-2.8,3],'0/9':[2.4,2.9]}))GALLERY_GAPS.set(k,v);
export const CONNECTIONS=[
 {id:'S4',title:'Principal suspended diagonal',from:'Bay 13 / gallery +10.8',to:'Bay 9 / recessed threshold +29.8',note:'Direct flight between two bay-wide concentric landings. Upper threshold continues into an offset chamber.'},
 {id:'S1',title:'Lower crossing',from:'Bay 14 / gallery −27.2',to:'Bay 6 / gallery +29.8',note:'One extended diagonal directly between gallery extensions; no column catwalk or mezzanine correction.'},
 {id:'S2',title:'High secondary crossing',from:'Bay 10 / gallery +29.8',to:'Bay 4 / gallery +48.8',note:'Gallery-to-gallery, partly concealed by the existing high lintel and arcade.'},
 {id:'S3',title:'Undercroft crossing',from:'Bay 13 / gallery −46.2',to:'Bay 3 / gallery −27.2',note:'Secondary route beneath the transverse bridge, with wall-bearing ends.'},
 {id:'B0',title:'Low transverse bridge',from:'West inter-bay gallery',to:'East inter-bay gallery',note:'Straight broad end steps embedded in masonry gallery extensions; existing piers retained.'},
 {id:'S0',title:'Travelled helical stair',note:'Camera stair, route, tread geometry and supported belly unchanged from round one.'}
];
export function addReality({add,flights}){
 const up=new THREE.Vector3(0,1,0),identity=new THREE.Matrix4(),cache=new Map();
 function cached(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key).clone();}
 function matrix(p,ry=0,scale=[1,1,1]){return new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromAxisAngle(up,ry),new THREE.Vector3(...scale));}
 function box(w,h,d,p,ry=0,name='structural-block'){
  add(cached('unit-box',()=>new THREE.BoxGeometry(1,1,1)),matrix(p,ry,[w,h,d]),name);
 }
 function beam(a,b,w,h,name){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),v=B.clone().sub(A),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),v.clone().normalize());add(cached('unit-box',()=>new THREE.BoxGeometry(1,1,1)),new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5),q,new THREE.Vector3(w,h,v.length())),name);}
 function chamfer(w,h,d,b,p,ry,name){
  // A broad eight-corner profile, not a shading-normal edge accent.
  const key=`chamfer/${w}/${h}/${d}/${b}`;
  const g=cached(key,()=>{const s=new THREE.Shape(),v=[[-w/2+b,-d/2],[w/2-b,-d/2],[w/2,-d/2+b],[w/2,d/2-b],[w/2-b,d/2],[-w/2+b,d/2],[-w/2,d/2-b],[-w/2,-d/2+b]];s.moveTo(...v[0]);v.slice(1).forEach(a=>s.lineTo(...a));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:1});g.rotateX(-Math.PI/2);g.translate(0,-h/2,0);return g;});add(g,matrix(p,ry),name);
 }
 function ring(r,outer,depth,p,ry,name,segments=28){
  const key=`ring/${r}/${outer}/${depth}/${segments}`;const g=cached(key,()=>{const s=new THREE.Shape();s.moveTo(r,0);s.lineTo(outer,0);for(let i=1;i<=segments;i++){const a=i*Math.PI/segments;s.lineTo(Math.cos(a)*outer,Math.sin(a)*outer)}s.lineTo(-r,0);for(let i=segments-1;i>=0;i--){const a=i*Math.PI/segments;s.lineTo(Math.cos(a)*r,Math.sin(a)*r)}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:1});g.translate(0,0,-depth/2);return g;});add(g,matrix(p,ry),name);
 }
 function radial(a,x,y,z,r=44){return [Math.cos(a)*x+Math.sin(a)*(r+z),y,-Math.sin(a)*x+Math.cos(a)*(r+z)]}
 function bBox(a,w,h,d,x,y,z,name){box(w,h,d,radial(a,x,y,z),a,name)}
 function guard(a,b,height=1.35,name='continuous-rail'){
  beam([a[0],a[1]+height,a[2]],[b[0],b[1]+height,b[2]],.22,.24,name);
  const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),L=A.distanceTo(B),n=Math.max(1,Math.round(L/3.8));
  for(let i=0;i<=n;i++){const p=A.clone().lerp(B,i/n);box(.24,height,.24,[p.x,p.y+height/2,p.z],0,name+'/post');}
 }
 function guardedBridge(a,b,width,name,{rails=true}={}){
  beam([a[0],a[1]-.65,a[2]],[b[0],b[1]-.65,b[2]],width,1.3,name+'/stone-body');
  if(rails){const angle=Math.atan2(b[0]-a[0],b[2]-a[2]);for(const side of [-1,1]){const dx=Math.cos(angle)*width/2*side,dz=-Math.sin(angle)*width/2*side;guard([a[0]+dx,a[1],a[2]+dz],[b[0]+dx,b[1],b[2]+dz],1.35,name+'/rail')}}
 }
 function landing(p,w,d,ry,name){chamfer(w,1.25,d,.18,[p[0],p[1]-.625,p[2]],ry,name+'/landing');chamfer(w+.35,.32,d+.35,.18,[p[0],p[1]-1.1,p[2]],ry,name+'/bearing-course');}
 function shortStair(a,b,width,name){
  const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),horizontal=Math.hypot(v.x,v.z),n=Math.max(2,Math.ceil(Math.abs(v.y)/.23)),angle=Math.atan2(v.x,v.z),run=horizontal/n;
  for(let i=0;i<n;i++){const t=(i+.5)/n;box(width,.4,run+.018,[a[0]+v.x*t,a[1]+v.y*t-.20,a[2]+v.z*t],angle,name+'/tread');}
  beam([a[0],a[1]-.8,a[2]],[b[0],b[1]-.8,b[2]],width,1.25,name+'/body');
  for(const side of [-1,1]){const dx=Math.cos(angle)*width/2*side,dz=-Math.sin(angle)*width/2*side;guard([a[0]+dx,a[1],a[2]+dz],[b[0]+dx,b[1],b[2]+dz],1.3,name+'/rail');}
 }
 // A masonry rear cheek and one established open gallery guard keep treads legible.
 // The flight itself reaches the architectural landing; no corrective catwalk.
 for(const f of REVISED_FLIGHTS){
  const a=f.from,b=f.to,angle=Math.atan2(b[0]-a[0],b[2]-a[2]);
  for(const side of [-1,1]){
   const dx=Math.cos(angle)*(f.width/2+.18)*side,dz=-Math.sin(angle)*(f.width/2+.18)*side;
   if(side===1)beam([a[0]+dx,a[1]+.58,a[2]+dz],[b[0]+dx,b[1]+.58,b[2]+dz],.36,1.25,`S${f.id}/masonry-parapet`);
   else guard([a[0]+dx,a[1],a[2]+dz],[b[0]+dx,b[1],b[2]+dz],1.35,`S${f.id}/single-gallery-guard`);
  }
 }
 function sector(a0,a1,inner,outer,top,h,name){
  const p=[],ind=[],n=Math.max(2,Math.ceil((a1-a0)*90));
  for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;for(const[r,y]of[[inner,top],[outer,top],[inner,top-h],[outer,top-h]])p.push(Math.sin(a)*r,y,Math.cos(a)*r);}
  for(let i=0;i<n;i++){const a=i*4,b=a+4;for(const q of [[0,1],[1,3],[3,2],[2,0]])ind.push(a+q[0],b+q[0],b+q[1],a+q[0],b+q[1],a+q[1]);}
  ind.push(0,2,3,0,3,1);const e=n*4;ind.push(e,e+1,e+3,e,e+3,e+2);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ind);const flat=g.toNonIndexed();flat.computeVertexNormals();add(flat,identity,name);g.dispose();
 }
 // Trim the slab to the actual oblique stair end. A circular slab must not
 // bury the final treads or introduce a vertical corrective step at the joint.
 function landingSlab(l,f){
  const A=[f.from[0],f.from[2]],B=[f.to[0],f.to[2]],dx=B[0]-A[0],dz=B[1]-A[1],len=Math.hypot(dx,dz),v=[dz/len,-dx/len],half=f.width/2+.4;
  const rect=[[A[0]+v[0]*half,A[1]+v[1]*half],[B[0]+v[0]*half,B[1]+v[1]*half],[B[0]-v[0]*half,B[1]-v[1]*half],[A[0]-v[0]*half,A[1]-v[1]*half]];
  const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  function clip(poly,a,b,sign){
   const out=[];for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length],dp=cross(a,b,p)*sign,dq=cross(a,b,q)*sign;
    if(dp>=-1e-9)out.push(p);
    if((dp>1e-9&&dq<-1e-9)||(dp<-1e-9&&dq>1e-9)){const t=dp/(dp-dq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
   }return out;
  }
  const a=l.bay*Math.PI/9,n=40;
  for(let k=0;k<n;k++){
   const lo=a-l.halfAngle+2*l.halfAngle*k/n,hi=lo+2*l.halfAngle/n;
   let inside=[[Math.sin(lo)*l.innerRadius,Math.cos(lo)*l.innerRadius],[Math.sin(lo)*l.outerRadius,Math.cos(lo)*l.outerRadius],[Math.sin(hi)*l.outerRadius,Math.cos(hi)*l.outerRadius],[Math.sin(hi)*l.innerRadius,Math.cos(hi)*l.innerRadius]],pieces=[];
   for(let e=0;e<4&&inside.length>=3;e++){const p=rect[e],q=rect[(e+1)%4],outside=clip(inside,p,q,-1);if(outside.length>=3)pieces.push(outside);inside=clip(inside,p,q,1);}
   for(const poly of pieces){
    let area=0;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];area+=p[0]*q[1]-p[1]*q[0];}if(Math.abs(area)<1e-7)continue;
    const shape=new THREE.Shape();shape.moveTo(poly[0][0],-poly[0][1]);for(const p of poly.slice(1))shape.lineTo(p[0],-p[1]);shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:l.thickness,bevelEnabled:false,curveSegments:1});g.rotateX(-Math.PI/2);add(g,matrix([0,l.y-l.thickness,0]),l.id+'/gallery/concentric-slab');
   }
  }
  const p=l.position,sign=l.end==='to'?1:-1;
  beam([p[0],l.y-1.6,p[2]],[p[0]+sign*dx/len*2,l.y-1.6,p[2]+sign*dz/len*2],f.width,1.2,l.id+'/gallery/embedded-bearing');
 }
 for(const l of LANDINGS){
  const a=l.bay*Math.PI/9,lo=a-l.halfAngle,hi=a+l.halfAngle,name=l.id+'/gallery';
  landingSlab(l,REVISED_FLIGHTS.find(f=>f.id===l.flight));
  // Broad haunches bear on the existing bay piers / gallery beam.
  for(const sign of [-1,1]){
   const bearing=a+sign*l.halfAngle;
   const A=[Math.sin(bearing)*44,l.y-5.7,Math.cos(bearing)*44],B=[Math.sin(bearing)*(l.innerRadius+.9),l.y-2.5,Math.cos(bearing)*(l.innerRadius+.9)];
   beam(A,B,2.15,1.65,name+'/pier-aligned-haunch');
  }
  const f=REVISED_FLIGHTS.find(f=>f.id===l.flight),A=f.from,B=f.to;
  const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz);
  // A single curved guard, interrupted only by the actual oblique stair mouth.
  const n=64,step=(hi-lo)/n,segments=[];let begin=null;
  for(let i=0;i<n;i++){
   const theta=lo+(i+.5)*step,x=Math.sin(theta)*(l.innerRadius+.2),z=Math.cos(theta)*(l.innerRadius+.2);
   const distance=Math.abs((x-A[0])*dz-(z-A[2])*dx)/len;
   if(distance>f.width/2+.48){if(begin===null)begin=lo+i*step;}
   else if(begin!==null){segments.push([begin,lo+i*step]);begin=null;}
  }
  if(begin!==null)segments.push([begin,hi]);
  for(const[begin,end]of segments)sector(begin,end,l.innerRadius,l.innerRadius+.45,l.y+1.65,1.65,name+'/curved-parapet');
 }
 // Continuous load-bearing belly below the camera stair. It remains entirely
 // below the tread plane and outside the unchanged camera clearance envelope.
 const vertices=[],indices=[],count=206;
 for(let k=0;k<count;k++){const a=-.45+k*.018,y=16-(a-.43)*9.5-1.9;for(const[rad,dy]of [[30.1,-.2],[36.3,-.2],[30.1,-1.15],[36.3,-1.15]])vertices.push(Math.sin(a)*rad,y+dy,Math.cos(a)*rad);}
 for(let k=0;k<count-1;k++){const a=k*4,b=a+4;for(const q of [[0,1],[1,3],[3,2],[2,0]])indices.push(a+q[0],b+q[0],b+q[1],a+q[0],b+q[1],a+q[1]);}
 indices.push(0,2,3,0,3,1);const e=(count-1)*4;indices.push(e,e+1,e+3,e,e+3,e+2);
 const body=new THREE.BufferGeometry();body.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));body.setIndex(indices);body.computeVertexNormals();add(body,identity,'S0/helical-masonry-belly');
 for(const a of [-.45,3.24]){const y=16-(a-.43)*9.5-1.9+.15,p=[Math.sin(a)*33.2,y,Math.cos(a)*33.2];landing(p,7.3,6.0,a+Math.PI/2,'S0/end-landing');const j=a<0?17:9,target=radial(j*Math.PI/9,a<0?-2:2,a<0?29.8:-8.2,-1);shortStair(p,target,5.2,'S0/radial-gallery-link');}
 // Transverse bridge: broad feet, proper gallery abutments and shallow steps.
 for(const x of [-25,-8,9,26]){chamfer(5.6,1.3,8,.28,[x,-33.0,-12],0,'B0/pier-footing');box(4.5,12.1,7,[x,-39.7,-12],0,'B0/pier-extension');}
 for(const side of [-1,1]){
  const a=[side*32.5,-9.45,-12],b=[side*38.5,-8.2,-12],angle=Math.atan2(b[0]-a[0],0),n=6;
  for(let i=0;i<n;i++)box(6.2,.5,1.03,[a[0]+(b[0]-a[0])*(i+.5)/n,a[1]+(b[1]-a[1])*(i+1)/n-.25,-12],angle,'B0/direct-gallery-steps');
  beam([a[0],a[1]-1.1,-12],[b[0],b[1]-1.1,-12],6.2,2.1,'B0/integrated-end-body');
  for(const z of [-15.3,-8.7])beam([a[0],a[1]+.6,z],[b[0],b[1]+.6,z],.4,1.3,'B0/masonry-end-parapet');
  const theta=Math.atan2(b[0],b[2]);sector(theta-.16,theta+.16,36.9,47.5,-8.2,2.05,'B0/pier-gallery-extension');
  const bearing=side<0?25*Math.PI/18:11*Math.PI/18;
  beam([Math.sin(bearing)*44,-13.9,Math.cos(bearing)*44],[Math.sin(bearing)*38.5,-10.7,Math.cos(bearing)*38.5],3.2,2,'B0/existing-pier-haunch');
 }
 // Only the three existing primary piers acquire bases and broad capital seats.
 for(const [x,z]of [[-24,-28],[24,-28],[-24,8]]){
  chamfer(6.1,1.0,7.1,.24,[x,-21.9,z],0,'pier/base-plinth');chamfer(5.1,1.4,6.1,.2,[x,-20.9,z],0,'pier/base-neck');
  box(5.0,4.4,6.0,[x,-24.2,z],0,'pier/undercroft-bearing');
  box(4.7,52.1,5.7,[x,-52.45,z],0,'pier/foundation-pedestal');
  chamfer(5.9,.65,6.9,.2,[x,47.85,z],0,'pier/capital-abacus');chamfer(4.9,.75,5.9,.17,[x,46.8,z],0,'pier/capital-neck');
 }
 // Selected arcade fronts: one broad outer archivolt, a rear arch ring and
 // readable base/capital/cornice profiles. No all-over masonry subdivision.
 for(const[level,j]of [[0,9],[0,10],[0,11],[1,11],[1,12],[1,13],[2,12],[-1,10]]){
  const a=j*Math.PI/9,y=level*19-8,name=`arcade/${level}/${j}`;
  ring(7.04,7.43,.42,radial(a,0,y+9.5,-2.70),a,name+'/outer-archivolt');
  ring(5.68,6.13,.72,radial(a,0,y+9.5,3.00),a,name+'/inner-reveal-ring');
  const x=-44*Math.sin(Math.PI/18);
  chamfer(4.3,.82,6.9,.18,radial(a,x,y+.32,-.15),a,name+'/base');
  chamfer(4.6,.72,6.5,.16,radial(a,x,y+9.9,-.1),a,name+'/capital');
  bBox(a,15.9,.42,7.8,0,y+18.80,-.65,name+'/gallery-cornice');
 }
 // Deep rooms: depth and actual occluding walls replace the painted rear plane.
 for(const key of OPENED_BAYS){
  const[level,j]=key.split('/').map(Number),a=j*Math.PI/9,y=level*19-8;
  const main=(level===0&&j===10)||(level===1&&j===12),side=level===1&&j===11;
  const depth=main?31:side?24:19,name=`room/${key}`;
  // Solid spandrels carry the gallery above; no unconstructed triangular gaps.
  for(const sign of [-1,1]){
   const shape=new THREE.Shape();shape.moveTo(0,8.1);shape.lineTo(sign*7.72,8.1);shape.lineTo(sign*7.72,0);shape.lineTo(sign*7.44,0);
   for(let k=1;k<=24;k++){const theta=k*Math.PI/48;shape.lineTo(sign*7.44*Math.cos(theta),7.44*Math.sin(theta));}shape.lineTo(0,8.1);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:5.2,bevelEnabled:false,curveSegments:1});g.translate(0,0,-2.6);add(g,matrix(radial(a,0,y+9.5,0),a),name+'/solid-spandrel');
  }
  if(main){
   ring(4.45,5.9,24,radial(a,0,y+6.9,19),a,name+'/lower-inner-vault',28);
   bBox(a,1.4,7.0,24,-5.05,y+3.4,19,name+'/inner-left-wall');
   bBox(a,1.4,7.0,24,5.05,y+3.4,19,name+'/inner-right-wall');
   bBox(a,14,4.1,1.5,0,y+13.55,7.0,name+'/inner-threshold-head');
  }
  bBox(a,14.0,1.2,depth+2,0,y-.65,3.0+depth/2,name+'/floor');
  bBox(a,1.25,10.0,depth,-6.7,y+4.5,3.0+depth/2,name+'/left-reveal');
  bBox(a,1.25,10.0,depth,6.7,y+4.5,3.0+depth/2,name+'/right-reveal');
  ring(5.95,7.15,depth,radial(a,0,y+9.5,3.0+depth/2),a,name+'/barrel-vault',32);
  // A second, offset threshold reads behind the first arch. Its unequal side
  // piers make the change of direction legible without exposing a simple map.
  const shift=main?2.2:-1.7,z=depth+2.6,r=3.45,spring=y+6.0;
  bBox(a,3.3,9.0,2.3,shift-r-1.55,y+4.25,z,name+'/second-left');
  bBox(a,3.3,9.0,2.3,shift+r+1.55,y+4.25,z,name+'/second-right');
  ring(r,r+1.25,2.3,radial(a,shift,spring,z),a,name+'/second-arch',20);
  bBox(a,15,5.2,2.3,0,y+13.1,z,name+'/second-head');
  // A short offset chamber beyond. The back wall is much further away and
  // partly concealed by the second arch, rather than touching the first opening.
  bBox(a,17,1.2,14,0,y-.65,z+7,name+'/back-chamber-floor');
  bBox(a,17,1.2,14,0,y+12.0,z+7,name+'/back-chamber-ceiling');
  bBox(a,1.5,13,14,-8,y+5.5,z+7,name+'/back-chamber-side-L');
  bBox(a,1.5,13,14,8,y+5.5,z+7,name+'/back-chamber-side-R');
  bBox(a,17,13,1.4,0,y+5.5,z+14,name+'/distant-return');
  // Coarse upper walk and a descending fragment are visible in chosen lighter
  // rooms only. The deepest pair retain a generous, uninterrupted dark mass.
  if(!main){
   bBox(a,12.2,.85,4.5,0,y+4.8,depth*.62,name+'/rear-cross-gallery');
   for(const x of [-5,0,5])bBox(a,.32,1.35,.36,x,y+5.9,depth*.62-2.1,name+'/rear-gallery-post');
   bBox(a,12,.22,.28,0,y+6.6,depth*.62-2.1,name+'/rear-gallery-rail');
   const A=radial(a,-4,y+5.225,depth*.6),B=radial(a,3,y-.05,depth*.6+9);shortStair(A,B,2.8,name+'/untravelled-stair');
  }

 }
}
