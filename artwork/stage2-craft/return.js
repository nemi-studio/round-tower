import {builder} from './builder.js';
import {families} from './families.js';
import {sampleReturnDistance,PATH_INFO} from '../stage2-loop/path.js';
// Authored in the approved assembly's original coordinates. Its existing fixed
// placement carries every member; the impossible join is never touched.
export function returnCraft(owner){
 const m=builder(),f=families(m),a=.35;
 for(const u of[-10,0,10]){const x=-75.5+Math.cos(a)*u,z=70.5-Math.sin(a)*u;
  m.arch(4.375,.22,.18,x+Math.sin(a)*-.76,38,z+Math.cos(a)*-.76,a,'lower arcade archivolt');
 }
 for(const u of[-15,-5,5,15]){const x=-75.5+Math.cos(a)*u,z=70.5-Math.sin(a)*u;f.impost(x,38,z,1.35,1.3,a);m.box(1.68,.30,1.66,x,22.15,z,a,0,'return pier foot');}
 const along=(u,v,y)=>[-75.5+Math.cos(a)*u+Math.sin(a)*v,y,70.5-Math.sin(a)*u+Math.cos(a)*v];
 f.cornice(along(-15,-.8,47),along(15,-.8,47),.32);
 const start=PATH_INFO.nodes.find(n=>n.id==='Neighbour revealed').distance-.8,end=PATH_INFO.nodes.find(n=>n.id==='Lower arcade').distance+1.8;
 const at=d=>sampleReturnDistance(d).position.clone().add({x:0,y:-1.9,z:0});
 // A single narrow coping continues above the existing stair rails. No extra
 // spindle field, new ceiling or secondary chamber is introduced here.
 for(let d=start;d<end;d+=1.8){const p=at(d),q=at(Math.min(end,d+1.8)),ang=Math.atan2(q.x-p.x,q.z-p.z);for(const side of[-1,1]){const P=[p.x+Math.cos(ang)*2.30*side,p.y,p.z-Math.sin(ang)*2.30*side],Q=[q.x+Math.cos(ang)*2.30*side,q.y,q.z-Math.sin(ang)*2.30*side];f.beam(P,Q,.23,.09,1.14,'return rail coping');}}
 // Bearing shoulders at the existing descent supports; omitted on the final
 // threshold so the entire proven overlap remains pixel-identical.
 for(const[x,z,top]of[[-63,58,43],[-72,61,39],[-79,65,38],[-84.8,71,38]])for(const side of[-1,1]){m.box(1.10,.26,1.18,x,top-.13,z+side*2.8,0,0,'descent bearing');m.box(1.06,.24,1.13,x,22.12,z+side*2.8,0,0,'descent support foot');}
 return{key:'return',...m.finish(owner.mesh.material,owner.contours.material)};
}
