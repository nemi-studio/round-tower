import * as THREE from 'three';
import {mergeGeometries} from '../round-tower/dist/vendor/BufferGeometryUtils.js';
import {engravingMaterial,makeContours} from '../round-tower/dist/engraving.js';
import {makeStage1Material} from '../round-tower/dist/stage1/material.js';
import {longHall,steppedHall} from '../stage2-massing/selected-halls.js';

// The frozen Stage 1 stroke/retention engine is shared, unchanged. These fields
// author light and covered depth for the approved halls, in world coordinates.
function shadowField(key){return key==='2A'?`
 vec3 p=world-vec3(220.,100.,0.);
 float depthL=smoothstep(22.8,43.,-p.x)*(1.-step(45.,-p.x));
 float depthR=smoothstep(22.8,43.,p.x)*(1.-step(45.,p.x));
 float inRoom=step(0.,p.z)*(1.-step(216.,p.z));
 // The near shaded range has two covered levels. Darkness grows behind the
 // arcade face, through its return and second arcade, to the rear wall.
 float leftLevels=1.-smoothstep(53.8,54.,p.y);
 float rightLevels=1.-smoothstep(17.8,18.,p.y);
 float transept=step(48.,p.z)*(1.-step(88.,p.z))*(1.-step(54.,p.y));
 float galleries=max(depthL*leftLevels,depthR*rightLevels*(1.-transept));
 return galleries*inRoom;
 `:`
 vec3 p=world-vec3(220.,100.,0.);
 float depthR=smoothstep(38.8,59.,p.x)*(1.-step(61.,p.x));
 float depthL=smoothstep(38.8,59.,-p.x)*(1.-step(61.,-p.x));
 float inRoom=step(0.,p.z)*(1.-step(132.,p.z));
 float rightLevels=1.-smoothstep(43.8,44.,p.y);
 float leftLevels=1.-smoothstep(21.8,22.,p.y);
 float transept=step(55.,p.z)*(1.-step(110.,p.z));
 // A continuous sheltered floor beneath the terrace joins the lower gallery.
 // Its mouth starts light and deepens towards the far support range.
 float terrace=step(3.,p.x)*(1.-step(45.1,p.x))*(1.-smoothstep(21.9,22.,p.y))*smoothstep(49.,105.,p.z)*(1.-step(116.,p.z));
 return max(max(depthR*rightLevels,depthL*leftLevels*(1.-transept))*inRoom,terrace);
 `;}
function hallMaterial(key){
 const base=engravingMaterial();
 const begin=base.fragmentShader.indexOf(' // Value comes');
 const end=base.fragmentShader.indexOf(' // Coordinates belong');
 base.fragmentShader=base.fragmentShader.slice(0,begin)+`
 float radial=0.,shaft=0.,recessA=0.,recessB=0.,bay=-100.,storey=-100.,voidInk=0.;
 vec3 hp=vWorld-vec3(220.,100.,0.);
 float lightFacing=dot(n,normalize(vec3(${key==='2A'?'-.76,.60,-.23':'.70,.62,-.34'})));
 float illumination=.76+.26*lightFacing;
 // Paper on faces turned into the one broad light; single hatch on tangential
 // planes and crosshatch on the shaded range. No diffuse grey is added.
 float shade=lightFacing>.18?0.:(lightFacing>-.36?.40:.49);
 if(n.y<-.55)shade=max(shade,vTone.g);
 // The already-modelled ceiling closes the room. Its continuous hatch belongs
 // to the plane, with the upper side ranges providing deeper covered edges.
 bool mainCeiling=n.y<-.95&&abs(hp.y-${key==='2A'?'72.':'88.'})<.12;
 if(mainCeiling)shade=.47;
 if(n.y<-.95&&hp.y>${key==='2A'?'72.1':'88.1'})shade=.42;
 ${key==='2A'?`
 float galleryDepth=smoothstep(22.8,43.,abs(hp.x));
 bool covered=abs(hp.x)>22.8&&abs(hp.x)<45.&&hp.z>=0.&&hp.z<=216.&&hp.y<72.;
 bool openRange=hp.x>0.&&hp.z>48.&&hp.z<88.&&hp.y<54.;
 `:`
 float galleryDepth=smoothstep(38.8,59.,abs(hp.x));
 bool covered=abs(hp.x)>38.8&&abs(hp.x)<61.&&hp.z>=0.&&hp.z<=132.&&hp.y<88.;
 bool openRange=hp.x<0.&&hp.z>55.&&hp.z<110.;
 `}
 // Covered returns progress from single hatch at the mouth to crosshatch in
 // the back range. Facing the luminous nave still selects exposed paper.
 if(covered&&!openRange&&n.y<.6)shade=max(shade,mix(.40,.67,galleryDepth));
 // Existing distant caps are read as the back of a recess, not black cards.
 shade=max(shade,min(vTone.r,.76));
 float reservoirValue=hallShadow(vWorld);
 shade=max(shade,mix(.42,.96,reservoirValue)*step(.001,reservoirValue));
 bool stairSurface=abs(vForm.w-1.)<.1;
 if(stairSurface&&n.y<.6)shade=max(shade,n.y<-.3?.94:.66);
 // Keep ordinary stone out of the deep-recess band. Reducing the broad
 // single-hatch duty also restores the tower's quieter, finer near-wall line.
 bool plainStone=abs(vForm.w-1.)>.1&&abs(n.y)<.55;
 if(plainStone&&shade<.52)shade=min(shade,.40);
 ${key==='3B'?`
 // Covered second arcades are middle values; only their true back depths
 // retain crosshatch. The lower architectural reservoirs remain unchanged.
 if(plainStone&&covered&&!openRange&&reservoirValue<.30&&galleryDepth<.82)
  shade=min(shade,.47);
 `:''}
 // Retain a light description on selected rear ranges, not on the luminous
 // floor or ceiling. These supports belong to fixed structural volumes.
 float rearSupport=0.;
 ${key==='2A'?`
 bool rearRange=hp.z>136.&&abs(hp.x)<65.&&hp.y<71.5;
 bool rearStructure=rearRange&&n.y<.35&&(abs(vForm.w-5.)<.1||(abs(vForm.w-2.)<.1&&lightFacing<.18));
 if(rearStructure&&shade<.52){shade=max(shade,.29);rearSupport=.36;}
 // The near crossing keeps its paper top. Only its rear fascia, posts and
 // underside receive the existing half-shade, ending on physical faces.
 bool crossing=abs(hp.x)<22.1&&hp.z>11.7&&hp.z<16.3&&hp.y>34.7&&hp.y<37.22;
 if(crossing&&n.y<.35&&n.z<-.5)shade=max(shade,.60);
 `:`
 bool rearRange=hp.z>104.&&abs(hp.x)<81.&&hp.y<87.5;
 bool rearStructure=rearRange&&n.y<.35&&(abs(vForm.w-5.)<.1||(abs(vForm.w-2.)<.1&&lightFacing<.18));
 if(rearStructure&&shade<.52){shade=max(shade,.29);rearSupport=.30;}
 // A light fascia on the middle crossing connects the circulation to its
 // supporting range while leaving all upper walking planes as paper.
 bool middleCrossing=hp.z>59.&&hp.z<91.&&abs(hp.x)<38.&&hp.y>42.7&&hp.y<45.2;
 if(middleCrossing&&n.y<.25&&abs(vForm.w-1.)>.1)shade=max(shade,.31);
 `}
 float protectedShadow=max(rearSupport,max(reservoirValue,step(.82,shade)));
 `+base.fragmentShader.slice(end);
 const material=makeStage1Material(base);base.dispose();
 const a=material.fragmentShader.indexOf(' // Visible half-shade'),b=material.fragmentShader.indexOf(' float depth=smoothstep(18.,155.,d);',a);
 material.fragmentShader=material.fragmentShader.slice(0,a)+material.fragmentShader.slice(b);
 material.fragmentShader=material.fragmentShader
  .replace('bool stableStone;',`bool stableStone; float hallShadow(vec3 world){${shadowField(key)}}`)
  .replace('stableStone=motionStone();','stableStone=true;')
  // All non-cylinder stone in this massing is planar. Flat walls share one
  // basis even at triangle edges; cylinders retain the frozen tower unwrap.
  .replace('bool curved=length(dFdx(n))+length(dFdy(n))>.0001;','bool curved=false;')
  // Keep the approved transverse ceiling marks. Vertical planes return to
  // the tower's acute-angle hatch families, avoiding a coarse square mesh.
  // The frozen world spacing, width and distance filter are unchanged.
  .replace('flow=abs(n.y)>.95?uv.x-uv.y*.48:uv.y+uv.x*.28;','flow=abs(n.y)>.95?uv.y+uv.x*.15:uv.y+uv.x*.28;')
  .replace(' // One hatch for mid-values;',`${key==='2A'?`
 // Longitudinal engraved shadow strokes on the existing crossing/rail rear
 // face. Same stroke spacing and width, with no diagonal panel-like fill.
 if(crossing&&n.y<.35&&n.z<-.5){flow=vWorld.y+.05;crossFlow=flow+.5/density;}
 `:''}
 // One hatch for mid-values;`)
  .replace('if(vTone.b>.5&&!tread&&!rope&&!chain){','if(vTone.b>.5&&!tread&&!rope&&!chain&&!column&&abs(n.y)<.45){');
 return material;
}
const offset=new THREE.Vector3(220,100,0);
function model(key){
 const pieces=[],edges=[],edgeNormals=[];
 function add(geo,x=0,y=0,z=0,ry=0,tone=0,kind=0,rx=0){
  // Material role only: positions, normals and contour construction stay locked.
  if(geo.type==='ExtrudeGeometry'&&kind===0)kind=5;
  geo.computeBoundingBox();const bounds=geo.boundingBox.getSize(new THREE.Vector3());
  const g=geo.index?geo.toNonIndexed():geo;
  const masonry=geo.type==='ExtrudeGeometry'&&z<100&&Math.abs(x)<65;
  const p=g.attributes.position,form=new Float32Array(p.count*4),size=new Float32Array(p.count*3),colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){form.set([p.getX(i),p.getY(i),p.getZ(i),kind],i*4);size.set(bounds.toArray(),i*3);colors.set(Array.isArray(tone)?[tone[0],tone[1],masonry?1:0]:[tone,.42,masonry?1:0],i*3);}
  g.rotateX(rx);g.rotateY(ry);g.translate(x+offset.x,y+offset.y,z+offset.z);
  g.setAttribute('aForm',new THREE.BufferAttribute(form,4));g.setAttribute('aSize',new THREE.BufferAttribute(size,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.deleteAttribute('uv');pieces.push(g);
  const e=new THREE.EdgesGeometry(g,32);edges.push(e);
  const ns=g.attributes.normal,adjacent=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1000)).join(',');
  for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){
   const a=key(i+j),b=key(i+(j+1)%3),k=a<b?a+'|'+b:b+'|'+a,n=[ns.getX(i),ns.getY(i),ns.getZ(i)];
   if(!adjacent.has(k))adjacent.set(k,[]);const list=adjacent.get(k);if(!list.some(m=>m[0]*n[0]+m[1]*n[1]+m[2]*n[2]>.99))list.push(n);
  }
  const ep=e.attributes.position;
  for(let i=0;i<ep.count;i+=2){const a=[ep.getX(i),ep.getY(i),ep.getZ(i)].map(v=>Math.round(v*1000)).join(','),b=[ep.getX(i+1),ep.getY(i+1),ep.getZ(i+1)].map(v=>Math.round(v*1000)).join(',');const n=adjacent.get(a<b?a+'|'+b:b+'|'+a)||[[0,1,0]];edgeNormals.push(...n[0],...(n[1]||n[0]));}
 }
 const box=(w,h,d,x,y,z,t=0,ry=0,kind=0,rx=0)=>add(new THREE.BoxGeometry(w,h,d),x,y,z,ry,t,kind,rx);
 function wallArch(w,h,r,spring,depth,x,y,z,ry=0,t=0){
  const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h);s.lineTo(w/2,h);s.lineTo(w/2,0);s.lineTo(r,0);s.lineTo(r,spring);s.absarc(0,spring,r,0,Math.PI,false);s.lineTo(-r,0);s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:32});g.translate(0,0,-depth/2);add(g,x,y,z,ry,t);
 }
 function col(r,h,x,y,z){add(new THREE.CylinderGeometry(r,r,h,32),x,y+h/2,z,0,0,2);}
 function stairs(x,z,width,rise,run,count,y=0,ry=0){
  for(let i=0;i<count;i++){const h=(i+1)*rise/count,zz=(i+.5)*run/count;box(width,h,run/count+.012,x+Math.sin(ry)*zz,y+h/2,z+Math.cos(ry)*zz,0,ry);}
 }
 function passage(x,y,z,ry=0,w=10,h=13,length=30){
  const pt=(dx,dz)=>[x+Math.cos(ry)*dx+Math.sin(ry)*dz,z-Math.sin(ry)*dx+Math.cos(ry)*dz];
  let [cx,cz]=pt(0,length/2);box(w+3,.8,length,cx,y-.4,cz,0,ry);box(w+3,.8,length,cx,y+h+.4,cz,0,ry);
  for(const side of [-1,1]){[cx,cz]=pt(side*(w/2+1),length/2);box(1.8,h,length,cx,y+h/2,cz,side<0?.28:0,ry);}
  for(const zz of [9,20]){[cx,cz]=pt(0,zz);wallArch(w+2,h,w*.38,h-w*.42,1.4,cx,y,cz,ry);}
  [cx,cz]=pt(0,length);box(w+3,h,1.2,cx,y+h/2,cz,.30,ry);
 }
 function finish(){
  const scene=new THREE.Scene();scene.background=new THREE.Color(.985,.985,.985);
  const geometry=mergeGeometries(pieces),mesh=new THREE.Mesh(geometry,hallMaterial(key));scene.add(mesh);
  const eg=mergeGeometries(edges),contours=makeContours(eg,new Float32Array(edgeNormals));const cs=contours.material.vertexShader,start=cs.indexOf(' float reservoir('),end=cs.indexOf(' void main()',start);
  contours.material.vertexShader=cs.slice(0,start)+` float reservoir(vec3 world){${shadowField(key)}}\n`+cs.slice(end);scene.add(contours);
  pieces.forEach(g=>g.dispose());edges.forEach(g=>g.dispose());scene.updateMatrixWorld(true);
  return {scene,mesh,contours,triangles:geometry.attributes.position.count/3};
 }
 return {box,wallArch,col,stairs,passage,finish};
}


export {model,hallMaterial,offset};
export function makeHall(key){const m=model(key),info=(key==='2A'?longHall:steppedHall)(m);return {...m.finish(),...info};}
