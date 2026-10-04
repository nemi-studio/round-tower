import * as THREE from 'three';
import {model,offset} from '../stage2-sequence/locked-halls.js';
import {INVERSE_JOIN,YAW} from '../stage2-seam/path.js';
import {sampleReturnDistance,PATH_INFO,PREFIX_DISTANCE} from './path.js';

export function makeReturnRange(){
 const m=model('3B'),walk=model('3B'),early=model('3B'),collar=model('3B'),start=PATH_INFO.nodes.find(n=>n.id==='Neighbour revealed').distance-.8,earlyEnd=PATH_INFO.nodes.find(n=>n.id==='Gallery landing').distance-1.4;
 const point=d=>sampleReturnDistance(d).position.clone().add(new THREE.Vector3(0,-1.9,0));
 // The new travelled strip begins at the existing side opening. Its width,
 // treads and plain rails are scale references, not decorative detail.
 const ds=.38,walkEnd=PATH_INFO.nodes.find(n=>n.id==='Lower arcade').distance+1.8;
 for(let d=2.1;d<walkEnd-.02;d+=ds){
  if(d>earlyEnd&&d<start)continue;
  const deck=d<earlyEnd?early:walk,width=d<earlyEnd?1.8:4.8;
  const a=point(d),b=point(Math.min(walkEnd,d+ds)),mid=a.clone().lerp(b,.5),run=Math.hypot(b.x-a.x,b.z-a.z),angle=Math.atan2(b.x-a.x,b.z-a.z),drop=b.y-a.y;
  deck.box(width,.30,run+.018,mid.x,mid.y-.15,mid.z,0,angle,Math.abs(drop)>.012?1:0);
  deck.box(width,.78,Math.hypot(run,drop)+.025,mid.x,mid.y-.67,mid.z,[0,.96],angle,1,-Math.atan2(drop,run));
 }
 for(let d=2.1;d<walkEnd-.05;d+=1.8){if(d>earlyEnd&&d<start)continue;const deck=d<earlyEnd?early:walk,r=d<earlyEnd?.83:2.30;const a=point(d),b=point(Math.min(walkEnd,d+1.8)),dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,run=Math.hypot(dx,dz),angle=Math.atan2(dx,dz);for(const side of [-1,1])deck.box(.13,.13,Math.hypot(run,dy)+.03,(a.x+b.x)/2+Math.cos(angle)*r*side,(a.y+b.y)/2+1.1,(a.z+b.z)/2-Math.sin(angle)*r*side,0,angle,0,-Math.atan2(dy,run));}
 for(let d=2.1;d<walkEnd-.4;d+=1.85){if(d>earlyEnd&&d<start)continue;const deck=d<earlyEnd?early:walk,r=d<earlyEnd?.83:2.30;const p=point(d),next=point(Math.min(walkEnd,d+.04)),a=Math.atan2(next.x-p.x,next.z-p.z);for(const side of [-1,1])deck.box(.12,1.1,.12,p.x+Math.cos(a)*r*side,p.y+.55,p.z-Math.sin(a)*r*side);}
 // Supports reveal a lower circulation level under the travelled stair.
 for(const [x,z,top] of [[-63,58,43],[-72,61,39],[-79,65,38],[-84.8,71,38]]){
  for(const side of [-1,1])walk.box(.75,top-22,.85,x,22+(top-22)/2,z+side*2.8,0);
 }
 // A subordinate arcade along the lower level, with unequal open/recessed bays.
 for(const u of [-10,0,10]){
  const x=-75.5+Math.cos(.35)*u,z=70.5-Math.sin(.35)*u;
  m.wallArch(10,25,4.35,16,1.35,x,22,z,.35);
  m.wallArch(10,22,4.35,14.2,1.5,x,0,z,.35);
 }
 m.box(29,1,5.5,-74.5,21.5,71,[0,.92]);
 m.box(29,1,5.5,-74.5,46.5,71,[0,.74]);
 // One actual deep chamber; its half-shaded returns lead to the dark back.
 m.box(6.8,19,.9,-65.5,31.5,83,.76);
 for(const x of [-69.1,-61.9])m.box(.65,19,14,x,31.5,76,.55);
 m.box(7.8,1,14,-65.5,41.8,76,[0,.96]);
 // Upper and lower crossings go elsewhere. Their ends meet the retained larger hall.
 function rail(A,B){const dx=B[0]-A[0],dz=B[2]-A[2],l=Math.hypot(dx,dz),a=Math.atan2(dx,dz);m.box(.13,.13,l,(A[0]+B[0])/2,A[1]+1.1,(A[2]+B[2])/2,0,a);for(let f=0;f<=l;f+=2.1)m.box(.12,1.1,.12,A[0]+dx*f/l,A[1]+.55,A[2]+dz*f/l);}
 for(const [x,y,z,len] of [[-80,52,84,48],[-105,22,95,66]]){
  m.box(4.4,1.15,len,x,y-.575,z,[0,.94]);for(const side of [-1,1])rail([x+side*2.1,y,z-len/2],[x+side*2.1,y,z+len/2]);
  for(const zz of [z-len*.62,z+len*.62])m.box(.9,y,.9,x,y/2,zz);
 }
 // Recessed side range and distant threshold are glimpsed obliquely, never entered.
 for(const x of [-97,-107,-117])for(const y of [0,22,44])m.wallArch(10,22,4.1,14.2,1.5,x,y,101,.35);
 m.box(30,1,7,-107,43.5,103,[0,.88]);
 m.box(30,1,7,-107,21.5,103,[0,.96]);
 m.box(7.2,19,.9,-97,31.5,115,.76);
 for(const x of [-100.8,-93.2])m.box(.65,19,14,x,31.5,108,.55);
 m.box(8,1,14,-97,41.8,108,[0,.96]);
 // A short covered turn frames the second descent. It has structural depth,
 // not a long featureless corridor. Geometry is wholly new and outside 3B.
 m.box(14,.8,12,-82,47.1,65,[0,.74]);
 for(const x of [-76.5,-87.5])m.box(.8,9.1,.8,x,42.15,68);
 m.box(1.2,25,9,-90,34.5,64.5,0);
 // The last source return sits before the approved overlap. Its placement is
 // a rigidly offset secondary arch, never an edit of the proven threshold.
 const a=-.075,r=32.43,y=16-(a-.43)*9.5-1.9;
 const p=new THREE.Vector3(Math.sin(a)*r,y,Math.cos(a)*r).applyMatrix4(INVERSE_JOIN);
 collar.wallArch(4.5,6.1,.87,2.25,.50,p.x,p.y,p.z,a-YAW,[.40,.68]);
 const result=m.finish();result.scene.background=null;
 // New covered depths use the locked Stage 2 four-band mark engine. Only the
 // architectural shadow reservoirs are authored for these new physical bays.
 const reservoir=`vec3 p=world-vec3(220.,100.,0.);
 float chamber=step(-69.5,p.x)*(1.-step(-61.5,p.x))*step(22.,p.y)*(1.-step(42.4,p.y))*smoothstep(69.,82.,p.z)*(1.-step(83.6,p.z));
 float lower=step(-86.,p.x)*(1.-step(-60.,p.x))*(1.-smoothstep(21.,22.,p.y))*smoothstep(68.,76.,p.z)*(1.-step(77.,p.z));
 float distant=step(-101.2,p.x)*(1.-step(-92.8,p.x))*step(22.,p.y)*(1.-step(42.4,p.y))*smoothstep(101.,114.,p.z)*(1.-step(115.6,p.z));
 return max(max(chamber,lower),distant);`;
 const mat=result.mesh.material,src=mat.fragmentShader,a0=src.indexOf('float hallShadow(vec3 world){'),a1=src.indexOf('\n',src.indexOf('}',a0));
 mat.fragmentShader=src.slice(0,a0)+`float hallShadow(vec3 world){${reservoir}}`+src.slice(a1);
 const line=result.contours.material.vertexShader,c0=line.indexOf(' float reservoir('),c1=line.indexOf(' void main()',c0);
 result.contours.material.vertexShader=line.slice(0,c0)+` float reservoir(vec3 world){${reservoir}}\n`+line.slice(c1);
 const endRange=collar.finish(),walkRange=walk.finish(),earlyRange=early.finish();endRange.scene.background=null;walkRange.scene.background=null;earlyRange.scene.background=null;return {...result,collar:endRange,walk:walkRange,early:earlyRange};
}
