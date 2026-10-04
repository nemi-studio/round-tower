import * as THREE from 'three';
import * as old from '../stage2-loop/path.js';
import {sequenceAt} from '../stage2-sequence/path.js';
import {room3Matrix} from '../stage2-sequence/assembly.js';
import {JOIN,canonicalPose,canonicalState} from '../stage2-seam/path.js';
export const SPEED=old.SPEED,OUTBOUND_DURATION=old.OUTBOUND_DURATION;
export const PLACEMENT=new THREE.Matrix4().makeTranslation(0,0,-14),INVERSE_PLACEMENT=PLACEMENT.clone().invert();
// One join only. The fixed placement is absorbed in its mapping; it is never
// animated, blended out, or reset at the gallery handoff.
export const PLACED_JOIN=JOIN.clone().multiply(INVERSE_PLACEMENT);
export const OLD_HANDOFF=old.PATH_INFO.nodes[7].time,OLD_BEAT1_DISTANCE=old.PATH_INFO.nodes[7].distance;
const positions=[[-32,45.9,16],[-35,47.25,18.8],[-39.3,47.25,20.2],[-42,45.9,25],[-48,45.9,30],[-53.5,45.9,33.2],[-55,45.9,37.5]];
const targets=[[-25,43,100],[-12,43,75],[-8,41,80],[-10,42,84],[-16,39,78],[-24,40,74],null];
const names=['3B continuation','Raised crossing over the retained rail','Across the retained rail','Gallery landing','Through the existing arcade','Outer gallery','Approach to the side opening'];
const scratch=new THREE.PerspectiveCamera(61,16/9,.14,900),angle=q=>{const e=new THREE.Euler().setFromQuaternion(q,'YXZ');return{yaw:e.y,pitch:e.x};};
const begin=old.sampleReturnDistance(0),end=old.sampleReturnDistance(OLD_BEAT1_DISTANCE);
const nodes=positions.map((p,i)=>{scratch.position.fromArray(p);if(targets[i])scratch.lookAt(new THREE.Vector3(...targets[i]));return{id:names[i],p:new THREE.Vector3(...p),...(targets[i]?angle(scratch.quaternion):{yaw:end.yaw,pitch:end.pitch})};});
Object.assign(nodes[0],{yaw:begin.yaw,pitch:begin.pitch});
for(let i=1;i<nodes.length;i++){while(nodes[i].yaw-nodes[i-1].yaw>Math.PI)nodes[i].yaw-=2*Math.PI;while(nodes[i].yaw-nodes[i-1].yaw< -Math.PI)nodes[i].yaw+=2*Math.PI;}
const oldP=old.PATH_INFO.nodes.map(n=>new THREE.Vector3(...n.position));
const endDir=oldP[7].clone().sub(oldP[6]).normalize().add(oldP[8].clone().sub(oldP[7]).normalize()).normalize();
const directions=nodes.map((n,i)=>{if(i===0)return new THREE.Vector3(-1,0,0);if(i===nodes.length-1)return endDir;const d=n.p.clone().sub(nodes[i-1].p).normalize().add(nodes[i+1].p.clone().sub(n.p).normalize());if(Math.abs(n.p.y-nodes[i-1].p.y)<1e-8||Math.abs(nodes[i+1].p.y-n.p.y)<1e-8)d.y=0;return d.normalize();});
function h(a,b,da,db,u,span=1){const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a+(u3-2*u2+u)*span*da+(-2*u3+3*u2)*b+(u3-u2)*span*db;}
const segments=[],divisions=1600;let length=0;
for(let i=0;i<nodes.length-1;i++){const a=nodes[i].p,b=nodes[i+1].p,l=a.distanceTo(b),da=directions[i].clone().multiplyScalar(l*.86),db=directions[i+1].clone().multiplyScalar(l*.86),point=u=>new THREE.Vector3(...[0,1,2].map(j=>h(a.getComponent(j),b.getComponent(j),da.getComponent(j),db.getComponent(j),u)));const lengths=[0];let last=point(0);for(let k=1;k<=divisions;k++){const p=point(k/divisions);lengths.push(lengths.at(-1)+p.distanceTo(last));last=p;}nodes[i].distance=length;segments.push({point,lengths,start:length,length:lengths.at(-1),index:i});length+=lengths.at(-1);}
nodes.at(-1).distance=length;
for(let i=0;i<nodes.length;i++){const n=nodes[i],a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)];n.dy=(b.yaw-a.yaw)/(b.distance-a.distance);n.dp=(b.pitch-a.pitch)/(b.distance-a.distance);n.time=OUTBOUND_DURATION+n.distance/SPEED;}
const eps=1e-5,bp=old.sampleReturnDistance(eps),em=old.sampleReturnDistance(OLD_BEAT1_DISTANCE-eps),ep=old.sampleReturnDistance(OLD_BEAT1_DISTANCE+eps);
nodes[0].dy=(bp.yaw-begin.yaw)/eps;nodes[0].dp=(bp.pitch-begin.pitch)/eps;nodes.at(-1).dy=(ep.yaw-em.yaw)/(2*eps);nodes.at(-1).dp=(ep.pitch-em.pitch)/(2*eps);
export const BEAT1_DISTANCE=length,BEAT1_SECONDS=length/SPEED,HANDOFF=OUTBOUND_DURATION+BEAT1_SECONDS;
export const SAVED_SECONDS=OLD_HANDOFF-HANDOFF,SAVED_DISTANCE=OLD_BEAT1_DISTANCE-BEAT1_DISTANCE;
export const DURATION=old.DURATION-SAVED_SECONDS,POST_SECONDS=DURATION-OUTBOUND_DURATION,POST_DISTANCE=old.POST_DISTANCE-SAVED_DISTANCE,MATCHED_START=DURATION-12;
export function sampleGalleryDistance(d){d=THREE.MathUtils.clamp(d,0,length);const seg=segments.find(s=>d<=s.start+s.length)||segments.at(-1),target=d-seg.start;let lo=0,hi=divisions;while(hi-lo>1){const mid=(lo+hi)>>1;if(seg.lengths[mid]<target)lo=mid;else hi=mid;}const u=(lo+(target-seg.lengths[lo])/Math.max(1e-12,seg.lengths[hi]-seg.lengths[lo]))/divisions,a=nodes[seg.index],b=nodes[seg.index+1],span=b.distance-a.distance,v=(d-a.distance)/span;return{position:seg.point(u),yaw:h(a.yaw,b.yaw,a.dy,b.dy,v,span),pitch:h(a.pitch,b.pitch,a.dp,b.dp,v,span)};}
export function oldTime(t){return OLD_HANDOFF+(t-HANDOFF);}
// Local source coordinates preserve every original downstream mark and camera
// value. This is an exact rigid frame conversion, not another spatial join.
export function sourceChartPose(t,camera){if(t>=HANDOFF)old.sourcePose(oldTime(t),camera);else{const p=sampleGalleryDistance((t-OUTBOUND_DURATION)*SPEED);camera.position.copy(p.position).applyMatrix4(INVERSE_PLACEMENT);camera.quaternion.setFromEuler(new THREE.Euler(p.pitch,p.yaw,0,'YXZ'));}camera.updateMatrixWorld(true);return camera;}
export function sourcePose(t,camera){sourceChartPose(t,camera);camera.position.applyMatrix4(PLACEMENT);camera.updateMatrixWorld(true);return camera;}
export function normalizeTime(t){if(t>=0&&t<DURATION)return t;return t===DURATION?0:((t%DURATION)+DURATION)%DURATION;}
export function loopAt(t,camera){const phase=normalizeTime(t);if(phase<=OUTBOUND_DURATION){sequenceAt(phase,camera);return phase;}sourcePose(phase,scratch);room3Matrix.clone().multiply(scratch.matrixWorld).decompose(camera.position,camera.quaternion,camera.scale);camera.updateMatrixWorld(true);return phase;}
export function seamPose(relative,camera){return canonicalPose(relative,camera);}
const later=old.PATH_INFO.nodes.slice(8).map(n=>({...n,position:new THREE.Vector3(...n.position).applyMatrix4(PLACEMENT).toArray(),time:n.time-SAVED_SECONDS,distance:n.distance-SAVED_DISTANCE}));
export const PATH_INFO={speed:SPEED,outboundDuration:OUTBOUND_DURATION,postDistance:POST_DISTANCE,postSeconds:POST_SECONDS,duration:DURATION,matchedStart:MATCHED_START,lockedSeamStart:MATCHED_START,beat1Distance:BEAT1_DISTANCE,beat1Seconds:BEAT1_SECONDS,handoff:HANDOFF,oldHandoff:OLD_HANDOFF,secondsRemoved:SAVED_SECONDS,placement:[0,0,-14],joinCount:1,nodes:[...nodes.map(n=>({id:n.id,position:n.p.toArray(),time:n.time,distance:n.distance,beat:'Outer gallery'})),...later],boundaryState:canonicalState(0)};
