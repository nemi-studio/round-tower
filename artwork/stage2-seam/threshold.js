import * as THREE from 'three';
import {model,offset} from '../stage2-sequence/locked-halls.js';
import {JOIN,INVERSE_JOIN,YAW} from './path.js';

export function makeThreshold(){
 const m=model('3B');
 const floor=a=>16-(a-.43)*9.5-1.9;
 function point(a,r,y){return new THREE.Vector3(Math.sin(a)*r,y,Math.cos(a)*r).applyMatrix4(INVERSE_JOIN);}
 function slab(w,h,d,a,r,y,tone=0){const p=point(a,r,y);m.box(w,h,d,p.x,p.y,p.z,tone,a-YAW);}
 // Two deep lateral openings make a fragmentary preview of the matched stair
 // and the untravelled arcades. Their ends, not a screen mask, conceal the join.
 for(const [a,width,radius] of [[.115,3.9,32.6],[.255,3.5,32.53]]){
  const f=floor(a),p=point(a,radius,f);
  m.wallArch(width,6.1,1.23,2.25,.50,p.x,p.y,p.z,a-YAW,[.40,.68]);
  slab(2.5,.85,.50,a,radius,f+.425,[.40,.68]);
 }
 // Plain soffit and overlapping structural returns: no architectural detail.
 for(const a of [.05,.145,.235]){
  slab(2.65,.62,5.2,a,33.3,floor(a)+6.1,[0,.68]);
 }
 const result=m.finish();result.scene.background=null;
 const matrix=JOIN.clone().multiply(new THREE.Matrix4().makeTranslation(-offset.x,-offset.y,-offset.z));
 return {...result,matrix,inverse:matrix.clone().invert(),camera:new THREE.PerspectiveCamera(61,16/9,.14,270)};
}
