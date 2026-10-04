import {builder} from './builder.js';
import {families} from './families.js';
export function hallCraft(key,owner,{localProof=false}={}){
 const m=builder(),f=families(m),long=key==='2A',bay=long?8:11,pitch=long?18:22,count=long?27:12,L=count*bay,H=long?72:88,inner=long?22:38,outer=long?32:48,spring=long?12.3:14.8;
 const omitted=(side,level,i)=>long?side===1&&level<3&&i>=6&&i<=10:side===-1&&i>=5&&i<=9;
 for(const side of[-1,1]){
  for(let level=1;level<4;level++){const y=level*pitch,x=side*(inner-.94);f.cornice([x,y,0],[x,y,L]);if(!localProof)f.balustrade([side*(inner-.5),y,0],[side*(inner-.5),y,L],{terminals:false});}
  for(let level=0;level<4;level++)for(let i=1;i<count;i++){
   if(omitted(side,level,i-1)||omitted(side,level,i)||(localProof&&i>5))continue;
   const y=level*pitch,z=i*bay,near=long?i<=16:(i<=5||i>=10);
   for(const depth of near?[inner,outer]:[inner]){const width=long?(depth===inner?1.4:1.9):1.6,wallDepth=long?(depth===inner?1.7:1.5):(depth===inner?1.7:2.0);f.impost(side*depth,y+spring,z,wallDepth,width,Math.PI/2);}
   const accent=long?i%2===0:([1,2,4,5,10,11].includes(i));
   if(accent){const x=side*(inner-.95);m.box(.30,spring-.66,long?.66:.82,x,y+(spring-.66)/2+.34,z,0,0,'pier pilaster');m.box(.46,.32,long?1.02:1.18,x-side*.06,y+.16,z,0,0,'pilaster foot');}
  }
  for(let level=0;level<3;level++)for(let i=0;i<count;i++){
   if(omitted(side,level,i)||(localProof&&i>3))continue;
   if(!long&&level!==1&&i>3&&i<10)continue;
   const r=long?3.3:4.7,x=side*(inner-.96),y=level*pitch+spring,z=(i+.5)*bay;
   m.arch(r+.025,.23,.20,x,y,z,Math.PI/2,'arcade archivolt');
  }
 }
 // Coffers are shallow structural frames below the locked ceiling, aligned to
 // the bay system. The existing ceiling is the uninterrupted recessed back.
 const cofferLength=localProof?32:L;
 if(long){
  for(const x of[-21.65,-7.25,7.25,21.65]){m.box(.46,.40,cofferLength,x,H-.20,cofferLength/2,0,0,'ceiling longitudinal rib');m.box(.66,.12,cofferLength,x,H-.45,cofferLength/2,0,0,'ceiling rib fillet');}
  for(let z=0;z<=cofferLength;z+=16){m.box(43.7,.40,.55,0,H-.20,z,0,0,'ceiling transverse rib');m.box(43.7,.12,.75,0,H-.45,z,0,0,'ceiling rib fillet');}
 }else{
  for(const x of[-37.65,-12.55,12.55,37.65]){m.box(.60,.46,L,x,H-.23,L/2,0,0,'ceiling longitudinal rib');m.box(.82,.14,L,x,H-.53,L/2,0,0,'ceiling rib fillet');}
  for(const z of[0,33,66,99,132]){m.box(75.5,.46,.72,0,H-.23,z,0,0,'ceiling transverse rib');m.box(75.5,.14,.94,0,H-.53,z,0,0,'ceiling rib fillet');}
 }
 const crossings=long?[[[-22,36,14],[22,36,14],4.4],[[-22,18,55],[22,18,55],4],[[-22,54,125],[22,54,125],3.8],[[-22,36,184],[22,36,184],4.2]]:[[[-38,44,16],[38,44,16],4.6],[[-38,44,63],[38,44,88],4.3],[[-38,66,95],[38,66,95],4],[[-38,22,104],[3,22,104],4.3]];
 if(!localProof)for(const[A,B,w]of crossings)f.bridge(A,B,w,{ends:false});
 const bearings=long?[[14,36],[55,18],[125,54],[184,36]].flatMap(([z,y])=>[-21,21].map(x=>[x,z,y,.65])):[[-36,16,44,.72],[36,16,44,.72],[-36,63,44,.72],[36,88,44,.72],[-36,95,66,.72],[36,95,66,.72]];
 for(const[x,z,floor,r]of bearings){if(localProof&&z>20)continue;f.capital(x,floor-1.2,z,r);f.bearing(x,0,z,r);if(!long&&floor>44)f.bearing(x,44,z,r);}
 if(!localProof){
  if(long){f.flight([-26,18,24],[-26,36,68],4);f.flight([27,36,100],[27,54,144],4);f.threshold(-27,36,-1.11,7,8.5);f.threshold(37.5,36,-1.11,10,8.5);}
  else{f.flight([-21,0,32],[-21,22,85],5.2);f.flight([32,22,57],[32,44,110],4.8);f.flight([-42,44,38],[-42,66,91],4);f.threshold(43,44,-1.11,7,9);
   // The shared landing faces this existing front wall obliquely. A shallow
   // doorway order makes its lit stone read as enclosure while keeping the
   // opening and all circulation clear. It ends at the connector ceiling.
   for(const x of[17,28,39,50,59]){m.box(.56,8.75,.32,x,48.675,-1.16,0,0,'connector pilaster');m.box(.86,.30,.50,x,44.15,-1.23,0,0,'connector plinth');m.box(.84,.22,.48,x,52.94,-1.22,0,0,'connector capital');}
   f.cornice([15,53.64,-1.24],[60,53.64,-1.24],.46);
   // Low stone skirting returns to the doorway rather than crossing it.
   m.box(24.3,.28,.28,27.15,44.14,-1.13,0,0,'threshold skirting');
   m.box(13.3,.28,.28,53.35,44.14,-1.13,0,0,'threshold skirting');
   for(const[A,B]of[[[3,22,50],[45,22,50]],[[3,22,50],[3,22,116]],[[-47,44,110],[47,44,110]],[[-25,22,91.5],[-17,22,91.5]]])f.balustrade(A,B,{terminals:true});
   f.cornice([3,22,49.85],[45,22,49.85],.38);f.cornice([2.85,22,50],[2.85,22,116],.38);f.cornice([-47,44,109.7],[47,44,109.7],.44);
   for(const z of[61,83,105])for(const x of[4,44]){f.bearing(x,0,z,.70);f.capital(x,20.7,z,.70);}
  }
 }
 return{key,...m.finish(owner.mesh.material,owner.contours.material)};
}
