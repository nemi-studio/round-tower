import * as THREE from 'three';
import {makeArchitecture} from '../round-tower/dist/architecture.js';
import {engravingMaterial} from '../round-tower/dist/engraving.js';
import {makeStage1Material} from '../round-tower/dist/stage1/material.js';
import {makeHall,model,offset} from './locked-halls.js';
export const EXIT_ANGLE=100*Math.PI/180,EXIT_FLOOR=3.3;
const up=new THREE.Vector3(0,1,0),identity=new THREE.Matrix4();
export const room2Matrix=new THREE.Matrix4().makeRotationY(EXIT_ANGLE).setPosition(new THREE.Vector3(27,EXIT_FLOOR-36,62).applyAxisAngle(up,EXIT_ANGLE));
// The vertical translation is not rotated by a Y rotation.
export const room3Relative=new THREE.Matrix4().makeTranslation(90,-8,-12).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
export const room3Matrix=room2Matrix.clone().multiply(room3Relative);
export function roomPoint(key,p){return new THREE.Vector3(...p).applyMatrix4(key==='2A'?room2Matrix:room3Matrix);}
function authoredMatrix(placement){return placement.clone().multiply(new THREE.Matrix4().makeTranslation(-offset.x,-offset.y,-offset.z));}
function boundsInExit(p){const c=Math.cos(EXIT_ANGLE),s=Math.sin(EXIT_ANGLE);return {u:p.x*c-p.z*s,r:p.x*s+p.z*c,y:p.y};}
function inWall(p){const q=boundsInExit(p),half=(2*44*Math.sin(Math.PI/18)+3)/2;return Math.abs(q.u)<half+.002&&q.r>54.298&&q.r<55.702&&q.y>=-9.002&&q.y<=10.002;}
function filteredGeometry(g,keepTriangles){const out=new THREE.BufferGeometry();for(const [n,a] of Object.entries(g.attributes)){const data=new a.array.constructor(keepTriangles.length*3*a.itemSize);let k=0;for(const i of keepTriangles)for(let j=0;j<3*a.itemSize;j++)data[k++]=a.array[i*3*a.itemSize+j];out.setAttribute(n,new THREE.BufferAttribute(data,a.itemSize,a.normalized));}return out;}
function cutRearWall(tower){
 const g=tower.mesh.geometry,p=g.attributes.position,c=g.attributes.color,f=g.attributes.aForm,keep=[],removed=[];
 for(let i=0;i<p.count/3;i++){let yes=true;for(let j=0;j<3;j++){const id=i*3+j;const expected=new THREE.Vector3(f.getX(id),f.getY(id),f.getZ(id)).applyAxisAngle(up,EXIT_ANGLE).add(new THREE.Vector3(Math.sin(EXIT_ANGLE)*55,.5,Math.cos(EXIT_ANGLE)*55));yes&&=Math.abs(c.getX(id)-.45)<.001&&expected.distanceTo(new THREE.Vector3().fromBufferAttribute(p,id))<.002;}if(yes)removed.push(i);else keep.push(i);}
 if(removed.length!==12)throw Error('Exit must remove exactly one existing rear-wall box: '+removed.length);
 tower.mesh.geometry=filteredGeometry(g,keep);
 const old=tower.contours.geometry,eg=old.clone(),a=old.attributes.aStart,b=old.attributes.aEnd,ids=[];
 const isCorner=p=>{const q=boundsInExit(p),half=(2*44*Math.sin(Math.PI/18)+3)/2;return Math.abs(Math.abs(q.u)-half)<.002&&Math.abs(Math.abs(q.r-55)-.7)<.002&&Math.abs(Math.abs(q.y-.5)-9.5)<.002;};
 for(let i=0;i<old.instanceCount;i++)if(!(isCorner(new THREE.Vector3().fromBufferAttribute(a,i))&&isCorner(new THREE.Vector3().fromBufferAttribute(b,i))))ids.push(i);
 for(const name of ['aStart','aEnd','aNormalA','aNormalB']){const attr=old.attributes[name],data=new Float32Array(ids.length*3);ids.forEach((id,i)=>data.set(attr.array.subarray(id*3,id*3+3),i*3));eg.setAttribute(name,new THREE.InstancedBufferAttribute(data,3));}eg.instanceCount=ids.length;tower.contours.geometry=eg;
 return {originalGeometry:g,originalContours:old,removedTriangles:12,removedEdges:old.instanceCount-ids.length};
}
function rails(m,A,B,height=1.1){const dx=B[0]-A[0],dz=B[2]-A[2],len=Math.hypot(dx,dz),ang=Math.atan2(dx,dz);m.box(.13,.13,len,(A[0]+B[0])/2,(A[1]+B[1])/2+height,(A[2]+B[2])/2,0,ang,0,-Math.atan2(B[1]-A[1],len));const n=Math.ceil(len/2.1);for(let i=0;i<=n;i++){const f=i/n;m.box(.12,height,.12,A[0]+dx*f,A[1]+(B[1]-A[1])*f+height/2,A[2]+dz*f);}}
function frontWall(m,width,height,doors,z){let cursor=-width/2;for(const d of doors.sort((a,b)=>a.x-b.x)){const left=d.x-d.w/2,right=d.x+d.w/2;if(left>cursor)m.box(left-cursor,height,1,(left+cursor)/2,height/2,z);m.box(d.w,d.y,1,d.x,d.y/2,z);m.box(d.w,height-d.y-d.h,1,d.x,(height+d.y+d.h)/2,z);cursor=right;}if(cursor<width/2)m.box(width/2-cursor,height,1,(cursor+width/2)/2,height/2,z);}
export function makeAssembly(){
 const tower=makeArchitecture();const base=tower.mesh.material;tower.mesh.material=makeStage1Material(base);base.dispose();const exit=cutRearWall(tower);
 // Four plain stone pieces make one opening in one rear wall. No other tower
 // surfaces, stair treads, parapets, ropes or chains are removed or remodelled.
 const jambs=model('2A'),span=2*44*Math.sin(Math.PI/18)+3,w=6.4,top=9.1;
 function localBox(bw,bh,bd,u,y,r){jambs.box(bw,bh,bd,Math.sin(EXIT_ANGLE)*r+Math.cos(EXIT_ANGLE)*u,y,Math.cos(EXIT_ANGLE)*r-Math.sin(EXIT_ANGLE)*u,0,EXIT_ANGLE);}
 for(const s of [-1,1])localBox((span-w)/2,19,1.4,s*(span+w)/4,.5,55);
 localBox(w,EXIT_FLOOR+9,1.4,0,(EXIT_FLOOR-9)/2,55);localBox(w,10-top,1.4,0,(10+top)/2,55);
 const aperture=jambs.finish();const gp=aperture.mesh.geometry.attributes.position;for(let i=0;i<gp.count;i++){gp.setXYZ(i,gp.getX(i)-220,gp.getY(i)-100,gp.getZ(i));aperture.mesh.geometry.attributes.color.setXYZ(i,.45,0,2);}gp.needsUpdate=true;
 for(const n of ['aStart','aEnd']){const a=aperture.contours.geometry.attributes[n];for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)-220,a.getY(i)-100,a.getZ(i));a.needsUpdate=true;}
 aperture.mesh.material.dispose();aperture.mesh.material=makeStage1Material(engravingMaterial());
 // Contour dimensions and world positions are the same as tower stone.
 aperture.contours.material.vertexShader=tower.contours.material.vertexShader;
 aperture.scene.updateMatrixWorld(true);
 const hall2=makeHall('2A'),hall3=makeHall('3B');
 const approach=model('2A');
 // Raised approach crosses above the retained outer handrail. Floor rises
 // from the existing helical tread, then levels before the deep arcade.
 const a0=(EXIT_ANGLE-.43)/.02,stairFloor=16-a0*.19-1.9;
 const z0=33.2-62,z1=36.-62;
 for(let i=0;i<11;i++){const f=(i+.5)/11;approach.box(3.5,.24,(z1-z0)/11+.02,-27,stairFloor-EXIT_FLOOR+36+(36-(stairFloor-EXIT_FLOOR+36))*f-.12,z0+(z1-z0)*f,0,0,1);}
 approach.box(3.5,.45,62-36.,-27,35.775,(36.-62)/2,[0,.72]);
 for(const s of [-1,1])rails(approach,[-27+s*1.65,36,z1],[-27+s*1.65,36,-.5]);
 // Supports are part of the single raised exit assembly, behind the old views.
 for(const z of [-23,-16,-8])approach.box(.65,7,.65,-27,32.275,z,0);
 // Short covered neck outside the tower's wall, below the hall's gallery.
 approach.box(7.4,.5,7,-27,35.75,-3.5,[0,.65]);approach.box(7.4,.5,7,-27,44.75,-3.5,[0,.58]);
 for(const s of [-1,1])approach.box(.65,9,7,-27+s*3.7,40.5,-3.5);
 const neck1=approach.finish();
 // New threshold enclosures sit outside each locked hall's front boundary.
 const entry2=model('2A');frontWall(entry2,89.2,72,[{x:-27,w:7,y:36,h:8.5},{x:27,w:7,y:36,h:8.5},{x:37.5,w:10,y:36,h:8.5}],-.55);
 const entry3=model('3B');frontWall(entry3,121.2,88,[{x:43,w:7,y:44,h:9}],-.55);
 const connection=model('2A');
 // A shared landing spans between the two offset doorways. The diagonal
 // sightline reaches 3B directly, while a side bay keeps 2A visible beside it.
 connection.box(27,.6,12,37,35.7,-6,[0,.65]);
 connection.box(27,.6,12,37,45.3,-6,[0,.56]);
 for(const x of [23.5,50.5])connection.box(.65,9,12,x,40.5,-6);
 // The approved halls' new front closures form most of the two end walls.
 connection.box(7,9,.65,27,40.5,-12);
 connection.box(5.9,9,.65,47.55,40.5,0);
 rails(connection,[32.5,36,-1.15],[42.5,36,-1.15]);
 const join=connection.finish();
 const rooms=[{id:'tower',...tower,matrix:identity},{id:'exit',...aperture,matrix:identity},{id:'approach',...neck1,matrix:authoredMatrix(room2Matrix)},{id:'2A',...hall2,matrix:authoredMatrix(room2Matrix)},{id:'entry2',...entry2.finish(),matrix:authoredMatrix(room2Matrix)},{id:'join',...join,matrix:authoredMatrix(room2Matrix)},{id:'3B',...hall3,matrix:authoredMatrix(room3Matrix)},{id:'entry3',...entry3.finish(),matrix:authoredMatrix(room3Matrix)}];
 for(const room of rooms){room.inverse=room.matrix.clone().invert();room.scene.background=null;room.camera=new THREE.PerspectiveCamera(61,16/9,.14,900);}
 return {rooms,tower,exit,aperture,hall2,hall3};
}
