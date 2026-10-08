import * as THREE from 'three';
import {mergeGeometries} from '../artwork/round-tower/dist/vendor/BufferGeometryUtils.js';
import {engravingMaterial,makeContours} from '../artwork/round-tower/dist/engraving.js';
import {addReality,OPENED_BAYS,GALLERY_GAPS} from './proposal.js';
import {REVISED_FLIGHTS,GALLERY_DOORS} from './circulation.js';
export function makeArchitecture({refined=false}={}){
 const scene=new THREE.Scene();scene.background=new THREE.Color(.895,.895,.895);
 let surface=0,part='drum',changed=false;const records=[];let cursor=0;
 const pieces=[], edges=[], edgeNormals=[]; const identity=new THREE.Matrix4();
 function add(geo,matrix=identity,tone=[1,0,1],outline=true){
  // Surface metadata only: preserve every approved architectural vertex.
  geo.computeBoundingBox();const bounds=geo.boundingBox.getSize(new THREE.Vector3());
  const kind=surface===0 && geo.type==='BoxGeometry' && bounds.y>7 && bounds.y>bounds.x*3 ? 2 : surface;
  let g=geo.index?geo.toNonIndexed():geo;
  const pos=g.getAttribute('position'),form=new Float32Array(pos.count*4),size=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){form.set([pos.getX(i),pos.getY(i),pos.getZ(i),kind],i*4);size.set(bounds.toArray(),i*3);}
  g.applyMatrix4(matrix);g.setAttribute('aForm',new THREE.BufferAttribute(form,4));g.setAttribute('aSize',new THREE.BufferAttribute(size,3));
  if(g.getAttribute('uv'))g.deleteAttribute('uv');
  const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(tone,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));
  pieces.push(g);records.push({start:cursor,count:pos.count,part,changed,localBounds:bounds.toArray(),matrix:matrix.toArray()});cursor+=pos.count;
  if(outline){
   const e=new THREE.EdgesGeometry(g,32);edges.push(e);
   const p=g.attributes.position,ns=g.attributes.normal,adjacent=new Map();
   const key=(i)=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1000)).join(',');
   for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){
    const a=key(i+j),b=key(i+(j+1)%3),k=a<b?a+'|'+b:b+'|'+a;
    const n=[ns.getX(i),ns.getY(i),ns.getZ(i)];
    if(!adjacent.has(k))adjacent.set(k,[]);const list=adjacent.get(k);
    if(!list.some(m=>m[0]*n[0]+m[1]*n[1]+m[2]*n[2]>.99))list.push(n);
   }
   const ep=e.attributes.position;
   for(let i=0;i<ep.count;i+=2){const a=[ep.getX(i),ep.getY(i),ep.getZ(i)].map(v=>Math.round(v*1000)).join(','),b=[ep.getX(i+1),ep.getY(i+1),ep.getZ(i+1)].map(v=>Math.round(v*1000)).join(',');const ns=adjacent.get(a<b?a+'|'+b:b+'|'+a)||[[0,1,0]];edgeNormals.push(...ns[0],...(ns[1]||ns[0]));}
  }
 }
 function transform(x,y,z,ry=0,rz=0){return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,ry,rz)),new THREE.Vector3(1,1,1));}
 function box(w,h,d,x,y,z,tone=[1,0,1],ry=0,rz=0,out=true){add(new THREE.BoxGeometry(w,h,d),transform(x,y,z,ry,rz),tone,out);}
 function localBox(w,h,d,x,y,z,a,r,base,tone=[1,0,1],out=true){let p=new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),a);box(w,h,d,p.x+Math.sin(a)*r,p.y+base,p.z+Math.cos(a)*r,tone,a,0,out);}
 function wedge(a0,a1,ri,ro,depth){let s=new THREE.Shape();s.moveTo(Math.cos(a0)*ri,Math.sin(a0)*ri);s.lineTo(Math.cos(a0)*ro,Math.sin(a0)*ro);for(let j=1;j<=3;j++){let a=a0+(a1-a0)*j/3;s.lineTo(Math.cos(a)*ro,Math.sin(a)*ro);}s.lineTo(Math.cos(a1)*ri,Math.sin(a1)*ri);for(let j=2;j>=0;j--){let a=a0+(a1-a0)*j/3;s.lineTo(Math.cos(a)*ri,Math.sin(a)*ri);}s.closePath();let g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:1});g.translate(0,0,-depth/2);return g;}
 function arch(cx,y,cz,ry,r=5.65,depth=3.5,tone=[1,0,1]){for(let k=0;k<17;k++){const gap=.003;let g=wedge(k*Math.PI/17+gap,(k+1)*Math.PI/17-gap,r,r+1.05,depth);add(g,transform(cx,y,cz,ry),tone);}}
 const N=18,R=44,span=2*R*Math.sin(Math.PI/N);
 // A single enclosed drum, with recessed galleries behind every arcade.
 for(let level=-3;level<=3;level++){
  let y=level*19-8;
  for(let j=0;j<N;j++){
   let a=j*2*Math.PI/N;part=`drum/${level}/${j}`;const opened=refined&&OPENED_BAYS.has(`${level}/${j}`);changed=opened;
   let dark=[1.02,level<0?.09:.02,2];
   localBox(3.05,12.5,5.3,-span/2,6.25,0,a,R,y,dark);
   localBox(3.75,.65,6,-span/2,.3,0,a,R,y,[1.1,.03,1]);
   localBox(3.5,.4,5.7,-span/2,9.1,0,a,R,y,[.9,.04,0]);
   localBox(3.9,.6,6,-span/2,10,0,a,R,y,[1,.02,1]);
   // Deep springings and individually cut voussoirs.
   arch(Math.sin(a)*R,y+9.5,Math.cos(a)*R,a,5.95,5.2,dark);
   localBox(span+0.4,2.1,5.5,0,17.6,0,a,R,y,[1,.02,1]);
   localBox(span+.5,.45,6.8,0,16.25,-.25,a,R,y,[1.05,.06,0]);
   localBox(span+.8,.65,7.3,0,18.6,-.5,a,R,y,[.85,.02,1]);
   // Recessed interior return walls close off every apparent opening.
   if(!opened)localBox(span+3,19,1.4,0,8.5,11,a,R,y,[.45,0,2]);
   if(refined&&GALLERY_DOORS.has(`${level}/${j}`)){
    // The primary landing continues through a real side passage behind the
    // arcade. Keep the original wall envelope; remove only its doorway void.
    changed=true;
    localBox(1.3,9.2,11,-span/2,11.9,5,a,R,y,[1.4,.12,2]);
    localBox(1.3,17,3.5,-span/2,8,1.25,a,R,y,[1.4,.12,2]);
    localBox(1.3,17,2.5,-span/2,8,9.25,a,R,y,[1.4,.12,2]);
    localBox(3,.9,5,-span/2,-.65,5.5,a,R,y,[1,.12,1]);
    changed=opened;
   }else localBox(1.3,17,11,-span/2,8,5,a,R,y,[1.4,.12,2]);
   localBox(span+2,.9,15,0,-.65,5,a,R,y,[1,.12,1]);
   // Gallery parapet and narrow stanchions.
   const gap=refined?GALLERY_GAPS.get(`${level}/${j}`):null;
   if(gap){
    const lo=Math.max(-(span+.5)/2,gap[0]-gap[1]),hi=Math.min((span+.5)/2,gap[0]+gap[1]);
    for(const [a0,a1]of [[-(span+.5)/2,lo],[hi,(span+.5)/2]])if(a1-a0>.1)localBox(a1-a0,.38,1,(a0+a1)/2,1.8,-4,a,R,y,[.8,.02,0]);
    for(const x of [lo-.12,hi+.12])localBox(.28,1.8,.28,x,.8,-4,a,R,y,[1.1,.05,0]);
   }else localBox(span+.5,.38,1,0,1.8,-4,a,R,y,[.8,.02,0]);
   for(let q=0;q<9;q++){const x=-span/2+q*span/8;if(!gap||Math.abs(x-gap[0])>gap[1]+.15)localBox(.2,1.8,.24,x,.8,-4,a,R,y,[1.1,.05,0]);}
  }
 }
 changed=false;part='enclosure';
 // The concealed ceiling and far floor retain an entirely interior view.
 add(new THREE.CylinderGeometry(61,61,2,72),transform(0,76,0),[.74,.05,1]);
 add(new THREE.CylinderGeometry(61,61,3,72),transform(0,-80,0),[1.4,.1,1]);
 surface=1;part='spiral';
 // Circular descending stair: tread geometry, not camera bob or a sloping texture.
 for(let k=0;k<205;k++){
  let a=-.45+k*.018, y=16-(a-.43)*9.5-1.9;
  let r=33.2;
  box(6.2,.30,r*.018+.05,Math.sin(a)*r,y,Math.cos(a)*r,[.88,.02,1],a+Math.PI/2);
  // A heavy continuous stringer at the outer edge, an open balustrade at the void.
  for(let r2 of [30.15,36.25]){
   // The handrail is a continuous helical sweep, added after the treads.
   box(.48,.65,r2*.018+.04,Math.sin(a)*r2,y-.35,Math.cos(a)*r2,[1.1,.10,1],a+Math.PI/2);
   if(k%4===0)box(.11,1.05,.12,Math.sin(a)*r2,y+.5,Math.cos(a)*r2,[1,.08,0],a);
  }
  if(k%20===0)box(2,30,2,Math.sin(a)*35.3,y-15,Math.cos(a)*35.3,[1.2,.1,2],a);
 }
 surface=3;part='spiral-rail';
 for(let r of [30.15,36.25]){
  const pts=[];for(let k=0;k<=205;k++){const a=-.45+k*.018;pts.push(new THREE.Vector3(Math.sin(a)*r,16-(a-.43)*9.5-1.9+1.05,Math.cos(a)*r));}
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),410,.075,5,false),identity,[1.2,.1,0],false);
 }
 surface=0;
 let flightIndex=0;const flights=[];
 function stairs(from,to,width=5.8,steps=62,rails=true){
  part='flight/'+(++flightIndex);flights.push({id:flightIndex,from,to,width,steps});
  surface=1;
  const A=new THREE.Vector3(...from),B=new THREE.Vector3(...to),v=B.clone().sub(A),horizontal=Math.hypot(v.x,v.z),ang=Math.atan2(v.x,v.z),rise=v.y/steps,run=horizontal/steps;
  for(let i=0;i<steps;i++){
   let p=A.clone().lerp(B,(i+.5)/steps);
   box(width,.75,run+.04,p.x,refined?from[1]+rise*(i+1)-.375:p.y,p.z,[.82,.035,1],ang);
   if(rails&&!refined){for(let side of [-1,1]){
    let x=p.x+side*(width/2)*Math.cos(ang),z=p.z-side*(width/2)*Math.sin(ang);
    box(.25,.25,run+.04,x,p.y+1.3,z,[.85,.025,0],ang);
    if(i%3===0)box(.24,1.25,.24,x,p.y+.65,z,[1,.025,0],ang);
   }}
  }
  // The broad underside is a continuous stone body, with articulated riser edges above.
  let mid=A.clone().lerp(B,.5);let geo=new THREE.BoxGeometry(width,1.9,Math.hypot(horizontal,v.y));
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.atan2(v.y,horizontal),ang,0,'YXZ'));
  add(geo,new THREE.Matrix4().compose(mid.clone().add(new THREE.Vector3(0,-1,0)),q,new THREE.Vector3(1,1,1)),[1.25,.04,1]);
 }
 if(refined)for(const f of REVISED_FLIGHTS)stairs(f.from,f.to,f.width,f.steps);
 else{
 stairs([-31,-26,3],[22,17,-16],5.4,89);
 stairs([-22,25,-31],[30,43,7],4.5,76);
 stairs([-30,-49,-10],[31,-25,14],7.3,82);
 stairs([-34,7,-15],[-6,30,-33],4.6,52);
 }
 surface=0;
 part='transverse-bridge';
 // A long transverse bridge, with three load-bearing arches beneath it.
 box(65,1.1,6.2,0,-10,-12,[.95,.03,1]);
 for(let x of [-25,-8,9,26]){
  box(3.7,22,6,x,-21.5,-12,[1.08,.08,1]);
  box(4.5,.6,6.5,x,-14,-12,[.9,.02,0]);
 }
 for(let x of [-16.5,.5,17.5])arch(x,-20,-12,0,6.65,6,[1.05,.04,1]);
 for(let x=-31;x<32;x+=1.6)for(let z of [-15,-9])box(.22,1.4,.22,x,-8.8,z,[.95,.02,0]);
 for(let z of [-15,-9])box(65,.3,.32,0,-8.03,z,[.9,.02,0]);
 part='great-piers';
 // Great suspended lintels and ties, far above the camera.
 for(let z of [-28,8]){
  box(78,3.5,4,0,51,z,[1.2,.1,2]);
  for(let x of [-24,24]){if(z===8&&x>0)continue;box(4,72,5,x,15,z,[1.1,.06,2]);box(5.5,1.1,6.5,x,47.3,z,[1.1,.04,1]);}
 }
 surface=4;part='chains';
 // Chains drawn as restrained solid links, anchored to architecture.
 for(let [x,z,top,bottom] of [[-18,-8,51,-8],[20,0,49,-37],[-5,-27,72,3]]){
  for(let k=0;k<(top-bottom)/.72;k++){
   // Link centres remain exactly collinear; only oval proportions and twist vary.
   const variation=Math.sin(k*7.13+x*.9)*.025;
   let g=new THREE.TorusGeometry(.18,.038,6,24);g.scale(1.+variation,1.78-variation*.8,1.);
   add(g,transform(x,top-k*.72,z,(k%2?Math.PI/2:0)+Math.sin(k*3.7)*.055),[1.5,.25,0],false);
  }
 }
 if(refined){changed=true;surface=0;addReality({add:(g,m,name)=>{part=name;add(g,m,[1,0,1],false);},flights});}
 const geo=mergeGeometries(pieces);const mesh=new THREE.Mesh(geo,engravingMaterial());scene.add(mesh);
 const edgeGeometry=mergeGeometries(edges);const contours=makeContours(edgeGeometry,new Float32Array(edgeNormals));scene.add(contours);
 pieces.forEach(x=>x.dispose());edges.forEach(x=>x.dispose());
 scene.updateMatrixWorld(true);
 return {scene,mesh,contours,records,flights,stats:{triangles:geo.attributes.position.count/3,segments:edgeGeometry.attributes.position.count/2}};
}
export const PASSAGE_SECONDS=60;
export function cameraAt(t,camera){
 const a=.43+t*.020, radius=33.2;
 camera.position.set(Math.sin(a)*radius,16-t*.19,Math.cos(a)*radius);
 const target=new THREE.Vector3(-Math.sin(a+.3)*30,14-t*.19,-Math.cos(a+.3)*30);
 camera.lookAt(target);camera.updateMatrixWorld(true);
}
