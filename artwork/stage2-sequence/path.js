import * as THREE from 'three';
import {cameraAt} from '../round-tower/dist/architecture.js';
import {roomPoint,EXIT_ANGLE} from './assembly.js';
export const SPEED=Math.hypot(33.2*.020,.19);
const nodes=[],up=new THREE.Vector3(0,1,0),poseCamera=new THREE.PerspectiveCamera(61,16/9,.14,900);
function add(id,p,target,space){poseCamera.position.copy(p);poseCamera.lookAt(target);const e=new THREE.Euler().setFromQuaternion(poseCamera.quaternion,'YXZ');nodes.push({id,p,yaw:e.y,pitch:e.x,space});}
function tower(t,id){cameraAt(t,poseCamera);const target=new THREE.Vector3(0,0,-1).applyQuaternion(poseCamera.quaternion).add(poseCamera.position);add(id,poseCamera.position.clone(),target,'Space 1');}
function radial(r,y){return new THREE.Vector3(Math.sin(EXIT_ANGLE)*r,y,Math.cos(EXIT_ANGLE)*r);}
function h(key,id,p,target){add(id,roomPoint(key,p),roomPoint(key,target),key);}
tower(60,'Locked tower ends');tower(60.05,'Tangent');tower(64,'Continue descent');tower((EXIT_ANGLE-.43)/.02,'Exit approach');
add('Rise over retained rail',radial(34.6,4.3),radial(53,5.8),'Space 1');
add('Raised landing',radial(36.7,5.2),radial(56,5.5),'Space 1');
add('Deep arcade',radial(43,5.2),radial(66,5.8),'Space 1 → 2A');
add('Exit reveal',radial(50,5.2),roomPoint('2A',[-27,38,6]),'Space 1 → 2A');
add('Single tower exit',radial(55,5.2),roomPoint('2A',[-27,38,12]),'Space 1 → 2A');
h('2A','Covered neck',[-27,37.9,-3],[-15,36,18]);
h('2A','2A threshold',[-27,37.9,0],[0,34,22]);
h('2A','Long Hall reveal',[-27,37.9,5],[8,32,38]);
h('2A','Gallery turn',[-27,37.9,10.5],[6,32,204]);
h('2A','Left pier approach',[-24,37.9,12.6],[6,32,204]);
h('2A','Left pier clearance',[-21,37.9,12.7],[6,32,204]);
h('2A','Crossing arrival',[-18,37.9,13.5],[6,32,204]);
h('2A','APPROVED 2A',[-14,37.9,14],[6,32,204]);
h('2A','Long view',[0,37.9,14],[6,32,204]);
h('2A','Across nave',[16,37.9,13.7],[38,37,18]);
h('2A','Right pier clearance',[21,37.9,12.7],[30,37,6]);
h('2A','Far gallery',[25,37.9,13.2],[27,37,-8]);
h('2A','Turn to common gallery',[27,37.9,11],[27,38,-5]);
h('2A','2A recedes',[27,37.9,4],[32,38,-6]);
h('2A','Onward threshold',[27,37.9,0],[47,38,-12]);
h('2A','Shared landing',[31,37.9,-2],[47,38,-12]);
h('2A','Common gallery',[37,37.9,-6],[47,38,-12]);
h('2A','3B begins to open',[43,37.9,-9],[48,38,-14]);
h('2A','Turn into 3B',[47,37.9,-11],[65,34,-62]);
h('3B','3B threshold',[43,45.9,0],[25,42,50]);
h('3B','Stepped Hall reveal',[43,45.9,7],[-15,40,36]);
h('3B','3B gallery turn',[41,45.9,12],[0,42,65]);
h('3B','3B right pier clearance',[36,45.9,14.6],[8,43,115]);
h('3B','3B crossing',[30,45.9,15.6],[8,43,115]);
h('3B','Multiple routes',[14,45.9,16],[8,43,115]);
h('3B','Across upper/lower ranges',[-3,45.9,16],[8,43,115]);
h('3B','APPROVED 3B',[-22,45.9,16],[8,43,115]);
h('3B','Continuation',[-32,45.9,16],[-25,43,100]);
const curve=new THREE.CatmullRomCurve3(nodes.map(n=>n.p),false,'centripetal');
curve.arcLengthDivisions=30000;curve.updateArcLengths();const lengths=curve.getLengths(30000),total=lengths.at(-1);
function distanceAtU(u){const x=u*30000,i=Math.min(29999,Math.floor(x));return THREE.MathUtils.lerp(lengths[i],lengths[i+1],x-i);}
for(let i=0;i<nodes.length;i++){const n=nodes[i];n.distance=distanceAtU(i/(nodes.length-1));n.time=60+n.distance/SPEED;if(i){while(n.yaw-nodes[i-1].yaw>Math.PI)n.yaw-=2*Math.PI;while(n.yaw-nodes[i-1].yaw< -Math.PI)n.yaw+=2*Math.PI;}}
// The tower-to-exit turn uses the whole raised approach, not a rapid pivot.
let exitYaw=nodes.find(n=>n.id==='Deep arcade').yaw;
while(exitYaw-nodes[0].yaw>Math.PI)exitYaw-=Math.PI*2;
while(exitYaw-nodes[0].yaw< -Math.PI)exitYaw+=Math.PI*2;
const startYaw=nodes[0].yaw,startPitch=nodes[0].pitch;
for(const n of nodes)if(n.time<=92){const u=(n.time-60)/32;n.yaw=hermite(startYaw,exitYaw,.02,0,u,32);n.pitch=THREE.MathUtils.lerp(startPitch,.01,u*u*(3-2*u));}
for(let i=1;i<nodes.length;i++){while(nodes[i].yaw-nodes[i-1].yaw>Math.PI)nodes[i].yaw-=2*Math.PI;while(nodes[i].yaw-nodes[i-1].yaw< -Math.PI)nodes[i].yaw+=2*Math.PI;}
for(let i=0;i<nodes.length;i++){const n=nodes[i],a=nodes[Math.max(0,i-1)],b=nodes[Math.min(nodes.length-1,i+1)],ds=b.distance-a.distance;n.dy=(b.yaw-a.yaw)/ds;n.dp=(b.pitch-a.pitch)/ds;}nodes[0].dy=.02/SPEED;nodes[0].dp=0;
function hermite(a,b,ma,mb,t,span){const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*span*ma+(-2*t3+3*t2)*b+(t3-t2)*span*mb;}
export const DURATION=60+total/SPEED;
export function sequenceAt(t,camera){
 if(t<=60){cameraAt(Math.max(0,t),camera);return;}
 const dist=Math.min(total,(t-60)*SPEED),p=curve.getPointAt(dist/total);let j=0;while(j<nodes.length-2&&nodes[j+1].distance<dist)j++;
 const a=nodes[j],b=nodes[j+1],span=b.distance-a.distance,u=(dist-a.distance)/span;
 camera.position.copy(p);camera.quaternion.setFromEuler(new THREE.Euler(hermite(a.pitch,b.pitch,a.dp,b.dp,u,span),hermite(a.yaw,b.yaw,a.dy,b.dy,u,span),0,'YXZ'));camera.updateMatrixWorld(true);
}
export const PATH_INFO={speed:SPEED,duration:DURATION,postTowerDistance:total,nodes:nodes.map(n=>({id:n.id,time:n.time,distance:n.distance,position:n.p.toArray(),space:n.space})),lockedStage1Range:[0,60]};
