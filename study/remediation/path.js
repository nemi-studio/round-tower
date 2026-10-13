import * as THREE from 'three';
import {sequenceAt,DURATION as OUTBOUND_DURATION,PATH_INFO as outbound} from '../../artwork/stage2-sequence/path.js';
import {room3Matrix} from '../../artwork/stage2-sequence/assembly.js';
import {canonicalPose,canonicalState,SPEED} from '../../artwork/stage2-seam/path.js';
export {SPEED,OUTBOUND_DURATION};
const MATCHED_SECONDS=12,origin=canonicalState(0),J=new THREE.Vector3(-116,33.9,26.8),yaw=Math.PI+.43;
export const RETURN_TO_TOWER=new THREE.Matrix4().makeTranslation(...origin.position).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeTranslation(-J.x,-J.y,-J.z));
export const TOWER_TO_RETURN=RETURN_TO_TOWER.clone().invert();
const camera=new THREE.PerspectiveCamera(61,16/9,.14,900),rotation=new THREE.Quaternion().setFromRotationMatrix(TOWER_TO_RETURN),worldRotation=new THREE.Quaternion().setFromRotationMatrix(room3Matrix);
const angles=q=>{const e=new THREE.Euler().setFromQuaternion(q,'YXZ');return{yaw:e.y,pitch:e.x};};
const look=(p,target)=>{camera.position.copy(p);camera.lookAt(target);return angles(camera.quaternion);};
const canonicalPoint=p=>new THREE.Vector3(...p).applyMatrix4(TOWER_TO_RETURN);
const raw=[
 ['Open crossing arrival',[-32,45.9,16],[-25,43,100]],
 ['Gallery opening',[-43,45.9,16],[-53,45,13]],
 ['Outer gallery',[-51,45.9,15],[-54,44,0]],
 ['Deep front threshold',[-53.5,45.9,1.5],[-55,45.2,-13]],
 ['Descending range',[-58,45.9,-10],[-69,43,-12]],
 ['Untravelled side hall',[-72,42,-15],[-93,38,2]],
 ['Curved lower gallery',[-85,39.6,-1],[-93,37,12]],
 ['Tower outer threshold',canonicalPoint([0,21,61]).toArray(),canonicalPoint([0,18.9,45]).toArray()],
 ['Deep radial vault',canonicalPoint([0,20,55]).toArray(),canonicalPoint([3,17.5,35]).toArray()],
 ['Inner arch',canonicalPoint([1,19.4,45]).toArray(),canonicalPoint([5,16,27]).toArray()],
 ['Helical landing reveal',canonicalPoint([3,18.9,38]).toArray(),canonicalPoint([0,16,0]).toArray()]
];
const end=canonicalState(-MATCHED_SECONDS),endP=canonicalPoint(end.position),endQ=rotation.clone().multiply(new THREE.Quaternion(...end.quaternion));
raw.push(['Shared Tower overlap',endP.toArray(),null]);
const nodes=raw.map(([id,p,target])=>({id,p:new THREE.Vector3(...p),...(target?look(new THREE.Vector3(...p),new THREE.Vector3(...target)):angles(endQ))}));
sequenceAt(OUTBOUND_DURATION,camera);const startQ=worldRotation.clone().invert().multiply(camera.quaternion);Object.assign(nodes[0],angles(startQ));
sequenceAt(OUTBOUND_DURATION-1e-4,camera);const prevAngle=angles(worldRotation.clone().invert().multiply(camera.quaternion)),prevP=camera.position.clone().applyMatrix4(room3Matrix.clone().invert());
for(let i=1;i<nodes.length;i++){while(nodes[i].yaw-nodes[i-1].yaw>Math.PI)nodes[i].yaw-=2*Math.PI;while(nodes[i].yaw-nodes[i-1].yaw< -Math.PI)nodes[i].yaw+=2*Math.PI;}
const endV=new THREE.Vector3(...end.velocity).applyQuaternion(rotation).normalize();
const directions=nodes.map((n,i)=>i===0?n.p.clone().sub(prevP).normalize():i===nodes.length-1?endV:n.p.clone().sub(nodes[i-1].p).normalize().add(nodes[i+1].p.clone().sub(n.p).normalize()).normalize());
function h(a,b,da,db,u,span=1){return(2*u*u*u-3*u*u+1)*a+(u*u*u-2*u*u+u)*span*da+(-2*u*u*u+3*u*u)*b+(u*u*u-u*u)*span*db;}
const segments=[],N=4096;let length=0;
for(let i=0;i<nodes.length-1;i++){const a=nodes[i].p,b=nodes[i+1].p,l=a.distanceTo(b),da=directions[i].clone().multiplyScalar(l*.78),db=directions[i+1].clone().multiplyScalar(l*.78),point=u=>new THREE.Vector3(...[0,1,2].map(j=>h(a.getComponent(j),b.getComponent(j),da.getComponent(j),db.getComponent(j),u))),dist=[0];let prev=point(0);for(let k=1;k<=N;k++){const p=point(k/N);dist.push(dist.at(-1)+p.distanceTo(prev));prev=p;}nodes[i].distance=length;segments.push({point,dist,start:length,length:dist.at(-1),i});length+=dist.at(-1);}
nodes.at(-1).distance=length;
for(let i=0;i<nodes.length;i++){const n=nodes[i],a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)];n.dy=(b.yaw-a.yaw)/(b.distance-a.distance);n.dp=(b.pitch-a.pitch)/(b.distance-a.distance);n.time=OUTBOUND_DURATION+n.distance/SPEED;}
nodes[0].dy=(nodes[0].yaw-prevAngle.yaw)/1e-4/SPEED;nodes[0].dp=(nodes[0].pitch-prevAngle.pitch)/1e-4/SPEED;nodes.at(-1).dy=.02/SPEED;nodes.at(-1).dp=0;
export const PREFIX_DISTANCE=length,POST_DISTANCE=length+MATCHED_SECONDS*SPEED,POST_SECONDS=POST_DISTANCE/SPEED,DURATION=OUTBOUND_DURATION+POST_SECONDS,MATCHED_START=DURATION-MATCHED_SECONDS;
function pointDistance(d){d=Math.max(0,Math.min(length,d));const s=segments.find(s=>d<=s.start+s.length)||segments.at(-1);let lo=0,hi=N;while(hi-lo>1){let mid=(lo+hi)>>1;if(s.dist[mid]<d-s.start)lo=mid;else hi=mid;}const u=(lo+(d-s.start-s.dist[lo])/Math.max(1e-12,s.dist[hi]-s.dist[lo]))/N;return{position:s.point(u),s};}
export function sampleReturnDistance(d){d=Math.max(0,Math.min(length,d));const{position,s}=pointDistance(d),a=nodes[s.i],b=nodes[s.i+1],span=b.distance-a.distance,v=(d-a.distance)/span;let yaw=h(a.yaw,b.yaw,a.dy,b.dy,v,span);const weight=THREE.MathUtils.smoothstep(d,29,33)*(1-THREE.MathUtils.smoothstep(d,53,58));if(weight>0){const direction=pointDistance(d+3).position.sub(position);let ahead=Math.atan2(-direction.x,-direction.z);while(ahead-yaw>Math.PI)ahead-=Math.PI*2;while(ahead-yaw< -Math.PI)ahead+=Math.PI*2;yaw=THREE.MathUtils.lerp(yaw,ahead,weight);}return{position,yaw,pitch:h(a.pitch,b.pitch,a.dp,b.dp,v,span)};}

export function sourcePose(t,c){if(t>=MATCHED_START){canonicalPose(t-DURATION,c);TOWER_TO_RETURN.clone().multiply(c.matrixWorld).decompose(c.position,c.quaternion,c.scale);}else{const p=sampleReturnDistance((t-OUTBOUND_DURATION)*SPEED);c.position.copy(p.position);c.quaternion.setFromEuler(new THREE.Euler(p.pitch,p.yaw,0,'YXZ'));}c.updateMatrixWorld(true);return c;}
export const sourceChartPose=sourcePose;
export function normalizeTime(t){if(t>=0&&t<DURATION)return t;return t===DURATION?0:((t%DURATION)+DURATION)%DURATION;}
export function loopAt(t,c){const phase=normalizeTime(t);if(phase<=OUTBOUND_DURATION)sequenceAt(phase,c);else{sourcePose(phase,c);room3Matrix.clone().multiply(c.matrixWorld).decompose(c.position,c.quaternion,c.scale);c.updateMatrixWorld(true);}return phase;}
export const seamPose=canonicalPose;
export function towerView(t,c){const phase=normalizeTime(t);if(phase<=60)return canonicalPose(phase,c);if(phase>=MATCHED_START)return canonicalPose(phase-DURATION,c);sourcePose(phase,c);RETURN_TO_TOWER.clone().multiply(c.matrixWorld).decompose(c.position,c.quaternion,c.scale);c.updateMatrixWorld(true);return c;}
export const PATH_INFO={speed:SPEED,outboundDuration:OUTBOUND_DURATION,duration:DURATION,postDistance:POST_DISTANCE,postSeconds:POST_SECONDS,matchedStart:MATCHED_START,joinCount:1,nodes:nodes.map(n=>({id:n.id,position:n.p.toArray(),distance:n.distance,time:n.time})),boundaryState:{...canonicalState(0),marks:null,markCoordinates:null,material:'P1.5 corrected physical radiance',visibleArchitecture:'The same corrected Tower and return gallery under one fixed mapping',renderer:{pixelRatio:1,antialias:'MSAA + SMAA',toneMapping:'NoToneMapping',output:'srgb'}},outboundNodes:outbound.nodes,joinMatrix:RETURN_TO_TOWER.toArray()};
