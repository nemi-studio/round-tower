import * as THREE from 'three';
// One proposal. Selected bay openings replace their shallow rear wall with real
// enclosed passage/chamber volumes. Other bays remain quiet and unchanged.
export const OPENED_BAYS=new Set(['0/10','1/12','1/11','0/9','-1/10','2/12','1/13','1/7','2/4']);
export const GALLERY_GAPS=new Map(Object.entries({'2/9':[2,2.8],'2/11':[-2,2.6],'1/12':[1.0,2.8],'-1/14':[-2.2,3.1],'-2/13':[-1,3.3],'-1/3':[.7,3.3],'0/13':[-2,3.5],'0/5':[2,3.5],'2/17':[-2.8,3.0],'0/9':[2.4,2.9]}));
export const CONNECTIONS=[
 {id:'S0',title:'Travelled helical stair',from:'Upper return landing',to:'Lower radial landing',note:'Approved camera stair unchanged; continuous masonry belly added below it.'},
 {id:'S1',title:'Main crossing',from:'West lower gallery / L1',to:'East column landing / L2',note:'Upper landing connects behind the arcade through a mezzanine passage.'},
 {id:'S2',title:'High crossing',from:'West intermediate balcony / L3',to:'East upper landing / L4',note:'A short descending link enters the upper arcade; onward circulation is untravelled.'},
 {id:'S3',title:'Lower crossing',from:'West undercroft / L5',to:'East lower gallery / L6',note:'Masonry abutments and short level changes resolve both ends.'},
 {id:'S4',title:'West diagonal',from:'West recessed landing / L7',to:'Upper north gallery / L8',note:'Its top now meets a supported radial bridge and a genuine gallery destination.'},
 {id:'B0',title:'Low transverse bridge',from:'West gallery threshold',to:'East gallery threshold',note:'End abutments, landing steps and broad pier footings complete the bridge.'}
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
 // Existing crossing flights retain their complete tread/body geometry. Replace
 // their crenellated step-by-step handrails with genuinely continuous rails.
 for(const f of flights){
  const a=f.from,b=f.to,angle=Math.atan2(b[0]-a[0],b[2]-a[2]);
  for(const side of [-1,1]){const dx=Math.cos(angle)*f.width/2*side,dz=-Math.sin(angle)*f.width/2*side;
   guard([a[0]+dx,a[1]+.35,a[2]+dz],[b[0]+dx,b[1]+.35,b[2]+dz],1.3,`S${f.id}/continuous-rail`);
   beam([a[0]+dx,a[1]-.62,a[2]+dz],[b[0]+dx,b[1]-.62,b[2]+dz],.36,.70,`S${f.id}/edge-stringer`);
  }
 }
 // End levels follow the actual highest/lowest tread surfaces, not the nominal
 // flight centre points. Landing rails only enclose free sides, never the exit.
 const ends=flights.map(f=>{const dy=(f.to[1]-f.from[1])/f.steps;return{a:[f.from[0],f.from[1]+dy*.5+.375,f.from[2]],b:[f.to[0],f.to[1]-dy*.5+.375,f.to[2]]}});
 for(const [i,e]of ends.entries())for(const end of ['a','b'])landing(e[end],flights[i].width+1.1,5.8,Math.atan2(flights[i].to[0]-flights[i].from[0],flights[i].to[2]-flights[i].from[2]),`S${i+1}/${end}`);
 // S1: lower gallery → crossing → column-supported mezzanine → bay 7.
 const L1=ends[0].a,L2=ends[0].b;
 shortStair([-41.2,-27.2,5.2],L1,5.2,'S1/lower-gallery-link');
 const columnLanding=[24,L2[1],-28];guardedBridge(L2,columnLanding,5.4,'S1/column-crossing');landing(columnLanding,7,7,0,'S1/column-landing');
 const bay7=radial(7*Math.PI/9,0,L2[1],3.8);guardedBridge(columnLanding,bay7,5.0,'S1/mezzanine-threshold');
 box(7,1.2,7,[24,L2[1]-1.8,-28],0,'S1/column-corbel');
 // S2: high diagonal arrives on a broad landing; the final few steps descend
 // into the high east arcade without cutting through its arch crown.
 const L3=ends[1].a,L4=ends[1].b;
 shortStair(radial(11*Math.PI/9,0,29.8,-2),L3,4.5,'S2/west-balcony-link');
 const entry4=radial(4*Math.PI/9,0,40.0,2.2);shortStair(L4,entry4,4.6,'S2/east-arcade-link');
 // The high landing hangs from the existing overhead lintel at z=8.
 // Two broad ties and explicit bearing plates replace a bracket in the arch void.
 for(const x of [L4[0]-1.8,L4[0]+1.8]){
  beam([x,L4[1]-.85,8],[x,49.25,8],.42,.42,'S2/lintel-hanger');
  box(1.3,.32,1.5,[x,L4[1]-.80,8],0,'S2/lower-bearing-plate');
  box(1.3,.50,1.5,[x,49.35,8],0,'S2/lintel-bearing-plate');
 }
 // S3: low crossing has genuine undercroft/gallery abutments at both ends.
 const L5=ends[2].a,L6=ends[2].b;
 shortStair(radial(13*Math.PI/9,0,-46.2,-2),L5,6,'S3/west-undercroft-link');
 shortStair(L6,radial(3*Math.PI/9,0,-27.2,-2),6,'S3/east-lower-link');
 for(const p of [L5,L6]){chamfer(7.8,1.4,8.2,.30,[p[0],p[1]-2.1,p[2]],0,'S3/abutment-cap');box(5.0,8,5.5,[p[0],p[1]-6.8,p[2]],0,'S3/abutment');}
 // S4: west landing and north upper gallery give the short diagonal two exits.
 const L7=ends[3].a,L8=ends[3].b;
 shortStair(radial(12*Math.PI/9,0,10.8,-2),L7,4.6,'S4/west-recess-link');
 guardedBridge(L8,[0,29.8,-43],4.8,'S4/north-gallery-bridge');
 beam([-4,27.2,-44],[-5.5,28.9,-34.5],2.4,1.8,'S4/gallery-corbel');
 // Primary stair landings have one quiet outer guard return. The approach and
 // onward link remain open. No additional repetitive slat arrays.
 for(const [i,e]of ends.entries())for(const end of ['a','b']){const p=e[end],d=2.65;guard([p[0]-2.5,p[1],p[2]+d],[p[0]+2.5,p[1],p[2]+d],1.35,`S${i+1}/${end}/guard-return`);}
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
 for(const side of [-1,1]){landing([side*32.5,-9.45,-12],7,7,0,'B0/end-landing');shortStair([side*32.5,-9.45,-12],radial((side<0?13:5)*Math.PI/9,0,-8.2,-1),6.2,'B0/gallery-link');}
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
  // The two stair destinations receive a mezzanine slab aligned to their exact
  // landing heights. Their onward stairs are concealed within the existing bay.
  if(j===7||j===4){const h=j===7?L2[1]:40; bBox(a,11.5,1.1,12,0,h-.55,7.8,name+'/arrival-mezzanine');shortStair(radial(a,-3,h,10),radial(a,3,y-.2,20),3.4,name+'/inner-level-change');}
 }
}
