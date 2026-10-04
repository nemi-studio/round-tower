import * as THREE from 'three';
import {sequenceAt,DURATION as OUTBOUND_DURATION} from '../stage2-sequence/path.js';
import {room3Matrix} from '../stage2-sequence/assembly.js';
import {SPEED,sourceState,canonicalPose,canonicalState} from '../stage2-seam/path.js';
export {SPEED,OUTBOUND_DURATION};
export const MATCHED_SECONDS=12;
const up=new THREE.Vector3(0,1,0),q3=new THREE.Quaternion().setFromRotationMatrix(room3Matrix),invQ3=q3.clone().invert();
const scratch=new THREE.PerspectiveCamera(61,16/9,.14,900);
function angles(q){const e=new THREE.Euler().setFromQuaternion(q,'YXZ');return {yaw:e.y,pitch:e.x};}
function look(p,target){scratch.position.copy(p);scratch.lookAt(new THREE.Vector3(...target));return angles(scratch.quaternion);}
const raw=[
 ['3B continuation',[-32,45.9,16],[-25,43,100],'Outer gallery'],
 ['Raised crossing over the retained rail',[-36,47.25,14.5],[-15,43,76],'Outer gallery'],
 ['Across the retained rail',[-39,47.25,16.5],[-10,43,76],'Outer gallery'],
 ['Gallery landing',[-43,45.9,27.5],[-10,43,83],'Outer gallery'],
 ['Through the existing arcade',[-48,45.9,27.5],[-17,40,85],'Outer gallery'],
 ['Outer gallery begins',[-54,45.9,28.2],[-22,39,67],'Outer gallery'],
 ['Upper and lower routes',[-54.5,45.9,41.5],[-16,39,91],'Outer gallery'],
 ['Approach to the side opening',[-55,45.9,51.5],[-33,40,91],'Untravelled neighbour'],
 ['Side opening',[-57,45.9,56.5],[-67,40,94],'Untravelled neighbour'],
 ['Neighbour revealed',[-60.5,45.9,57],[-111,33,97],'First descent'],
 ['First descent',[-74.7,39.9,62],[-115,37,95],'First descent'],
 ['Bridge / cross-range',[-80.5,39.9,66],[-111,37,99],'Bridge / cross-range'],
 ['Lower arcade',[-85.5,39.9,72.4],[-111,38,104],'Lower arcade'],
 ['Second descent',[-88.8,38.5,73.6],[-96,37,98],'Second descent'],
 ['Oblique threshold approach',[-92,37.55,70.7],[-101,36.8,103],'Final approach'],
];
const end=sourceState(-MATCHED_SECONDS);
raw.push(['Matched approach begins',end.position,null,'Final approach']);
const nodes=raw.map(([id,p,target,beat])=>({id,p:new THREE.Vector3(...p),beat,...(target?look(new THREE.Vector3(...p),target):angles(new THREE.Quaternion(...end.quaternion)))}));
sequenceAt(OUTBOUND_DURATION,scratch);const startAngles=angles(invQ3.clone().multiply(scratch.quaternion));Object.assign(nodes[0],startAngles);
sequenceAt(OUTBOUND_DURATION-.0001,scratch);const previousAngles=angles(invQ3.clone().multiply(scratch.quaternion));
for(let i=1;i<nodes.length;i++){while(nodes[i].yaw-nodes[i-1].yaw>Math.PI)nodes[i].yaw-=2*Math.PI;while(nodes[i].yaw-nodes[i-1].yaw< -Math.PI)nodes[i].yaw+=2*Math.PI;}
const directions=nodes.map((n,i)=>{
 if(i===0)return new THREE.Vector3(-1,0,0);
 if(i===nodes.length-1)return new THREE.Vector3(...end.velocity).normalize();
 const a=n.p.clone().sub(nodes[i-1].p).normalize(),b=nodes[i+1].p.clone().sub(n.p).normalize(),d=a.add(b).normalize();
 if(Math.abs(n.p.y-nodes[i-1].p.y)<1e-8||Math.abs(nodes[i+1].p.y-n.p.y)<1e-8)d.y=0;
 return d.normalize();
});
function hermite(a,b,da,db,u,span=1){const u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*a+(u3-2*u2+u)*span*da+(-2*u3+3*u2)*b+(u3-u2)*span*db;}
const segments=[],samples=1600;let length=0;
for(let i=0;i<nodes.length-1;i++){
 const a=nodes[i].p,b=nodes[i+1].p,l=a.distanceTo(b),v0=directions[i].clone().multiplyScalar(l*.86),v1=directions[i+1].clone().multiplyScalar(l*.86);
 const point=u=>new THREE.Vector3(...[0,1,2].map(j=>hermite(a.getComponent(j),b.getComponent(j),v0.getComponent(j),v1.getComponent(j),u)));
 const lengths=[0];let last=point(0);for(let k=1;k<=samples;k++){const p=point(k/samples);lengths.push(lengths.at(-1)+p.distanceTo(last));last=p;}
 nodes[i].distance=length;segments.push({point,lengths,start:length,length:lengths.at(-1),index:i});length+=lengths.at(-1);
}
nodes.at(-1).distance=length;
for(let i=0;i<nodes.length;i++){const a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)],n=nodes[i];n.dy=(b.yaw-a.yaw)/(b.distance-a.distance);n.dp=(b.pitch-a.pitch)/(b.distance-a.distance);n.time=OUTBOUND_DURATION+n.distance/SPEED;}
nodes[0].dy=(startAngles.yaw-previousAngles.yaw)/.0001/SPEED;nodes[0].dp=(startAngles.pitch-previousAngles.pitch)/.0001/SPEED;
nodes.at(-1).dy=.02/SPEED;nodes.at(-1).dp=0;
export const PREFIX_DISTANCE=length;
export const POST_DISTANCE=length+MATCHED_SECONDS*SPEED;
export const POST_SECONDS=POST_DISTANCE/SPEED;
export const DURATION=OUTBOUND_DURATION+POST_SECONDS;
export const MATCHED_START=DURATION-MATCHED_SECONDS;
export function sampleReturnDistance(d){
 d=THREE.MathUtils.clamp(d,0,length);const s=segments.find(s=>d<=s.start+s.length)||segments.at(-1),target=d-s.start;
 let lo=0,hi=samples;while(hi-lo>1){const mid=(lo+hi)>>1;if(s.lengths[mid]<target)lo=mid;else hi=mid;}
 const u=(lo+(target-s.lengths[lo])/Math.max(1e-12,s.lengths[hi]-s.lengths[lo]))/samples;
 const a=nodes[s.index],b=nodes[s.index+1],span=b.distance-a.distance,v=(d-a.distance)/span;
 return {position:s.point(u),yaw:hermite(a.yaw,b.yaw,a.dy,b.dy,v,span),pitch:hermite(a.pitch,b.pitch,a.dp,b.dp,v,span),beat:a.beat};
}
export function sourcePose(t,camera){
 if(t>=MATCHED_START){const p=sourceState(t-DURATION);camera.position.fromArray(p.position);camera.quaternion.fromArray(p.quaternion);}
 else {const p=sampleReturnDistance((t-OUTBOUND_DURATION)*SPEED);camera.position.copy(p.position);camera.quaternion.setFromEuler(new THREE.Euler(p.pitch,p.yaw,0,'YXZ'));}
 camera.updateMatrixWorld(true);return camera;
}
export function normalizeTime(t){if(t>=0&&t<DURATION)return t;return t===DURATION?0:((t%DURATION)+DURATION)%DURATION;}
export function loopAt(t,camera){
 const phase=normalizeTime(t);
 if(phase<=OUTBOUND_DURATION){sequenceAt(phase,camera);return phase;}
 sourcePose(phase,scratch);const mat=room3Matrix.clone().multiply(scratch.matrixWorld);mat.decompose(camera.position,camera.quaternion,camera.scale);camera.updateMatrixWorld(true);return phase;
}
export function seamPose(relative,camera){return canonicalPose(relative,camera);}
export const PATH_INFO={speed:SPEED,outboundDuration:OUTBOUND_DURATION,postDistance:POST_DISTANCE,postSeconds:POST_SECONDS,duration:DURATION,matchedStart:MATCHED_START,lockedSeamStart:DURATION-12,provisionalPostSeconds:165.2,secondsRemovedFromProvisional:Math.max(0,165.2-POST_SECONDS),secondsAddedToProvisional:Math.max(0,POST_SECONDS-165.2),nodes:nodes.map(n=>({id:n.id,position:n.p.toArray(),time:n.time,distance:n.distance,beat:n.beat})),seamSourceStart:end,boundaryState:canonicalState(0)};
