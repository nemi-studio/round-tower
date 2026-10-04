// The same few physical profiles recur in both halls and, more sparingly, on
// the return. No shader, texture, hatch density or distance threshold is added.
export function families(m){
 function bearing(x,floor,z,r=.72){
  m.box(2*r+.72,.24,2*r+.72,x,floor+.12,z,0,0,'column plinth');
  m.box(2*r+.44,.20,2*r+.44,x,floor+.34,z,0,0,'column plinth');
  m.lathe([[r,.42],[r+.17,.42],[r+.20,.49],[r+.18,.57],[r+.05,.67],[r,.75]],x,floor,z,'column base');
 }
 function capital(x,top,z,r=.72){
  m.lathe([[r,-.82],[r+.08,-.82],[r+.12,-.72],[r+.10,-.64],[r+.14,-.56],[r+.29,-.31],[r+.30,-.24]],x,top,z,'capital echinus');
  m.box(2*r+.74,.24,2*r+.74,x,top-.12,z,0,0,'capital abacus');
 }
 function impost(x,y,z,depth,width,ry=0){m.box(width+.18,.16,depth+.24,x,y-.30,z,ry,0,'impost neck');m.box(width+.40,.22,depth+.48,x,y-.11,z,ry,0,'impost cap');}
 function cornice(A,B,width=.44){beam(A,B,width,.20,-.66,'cornice bed');beam(A,B,width+.22,.18,-.45,'cornice crown');}
 function beam(A,B,width,h,dy=0,label='fascia',offset=0){const dx=B[0]-A[0],dz=B[2]-A[2],drop=B[1]-A[1],run=Math.hypot(dx,dz),a=Math.atan2(dx,dz);m.box(width,h,Math.hypot(run,drop),(A[0]+B[0])/2+Math.cos(a)*offset,(A[1]+B[1])/2+dy,(A[2]+B[2])/2-Math.sin(a)*offset,a,-Math.atan2(drop,run),label);}
 function balustrade(A,B,{spacing=2.1,terminals=true,feet=true}={}){const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],len=Math.hypot(dx,dz),n=Math.ceil(len/spacing);beam(A,B,.25,.10,1.15,'rail coping');if(feet)for(let i=0;i<=n;i++){const f=i/n,x=A[0]+dx*f,y=A[1]+dy*f,z=A[2]+dz*f;m.box(.27,.15,.27,x,y+.075,z,0,0,'stanchion foot');m.box(.23,.09,.23,x,y+1.03,z,0,0,'stanchion collar');}if(terminals)for(const p of[A,B]){m.box(.38,1.16,.38,p[0],p[1]+.58,p[2],0,0,'terminal newel');m.box(.48,.14,.48,p[0],p[1]+1.13,p[2],0,0,'terminal cap');}}
 function bridge(A,B,width,{ends=true,feet=true}={}){const dx=B[0]-A[0],dz=B[2]-A[2],a=Math.atan2(dx,dz);for(const s of[-1,1]){const shift=(P,r)=>[P[0]+Math.cos(a)*r*s,P[1],P[2]-Math.sin(a)*r*s];cornice(shift(A,width/2),shift(B,width/2),.25);balustrade(shift(A,width*.48),shift(B,width*.48),{terminals:ends,feet});}}
 function flight(A,B,width){const dx=B[0]-A[0],dz=B[2]-A[2],a=Math.atan2(dx,dz);for(const s of[-1,1]){const shift=P=>[P[0]+Math.cos(a)*width*.47*s,P[1],P[2]-Math.sin(a)*width*.47*s];beam(A,B,.26,.23,-.31,'stair edge',width*.49*s);balustrade(shift(A),shift(B),{terminals:true,feet:false});}}
 function threshold(x,y,z,width,height,ry=0){const pt=(u,v)=>[x+Math.cos(ry)*u+Math.sin(ry)*v,z-Math.sin(ry)*u+Math.cos(ry)*v];for(const s of[-1,1]){const[X,Z]=pt(s*(width/2+.27),0);m.box(.46,height,.32,X,y+height/2,Z,ry,0,'threshold jamb');m.box(.67,.28,.47,X,y+.14,Z,ry,0,'threshold base');m.box(.68,.24,.48,X,y+height-.12,Z,ry,0,'threshold springing');}m.box(width+1.0,.22,.46,x,y+height+.11,z,ry,0,'threshold lintel');m.box(width+1.24,.18,.64,x,y+height+.31,z,ry,0,'threshold cornice');}
 return{bearing,capital,impost,cornice,beam,balustrade,bridge,flight,threshold};
}
