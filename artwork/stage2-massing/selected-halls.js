// Selected massing only. Dimensions remain in the tower's model units.
// Rails, openings and stair treads establish scale; no ornamental geometry.

function rail(m,A,B,height=1.1){
 const length=Math.hypot(B[0]-A[0],B[2]-A[2]),angle=Math.atan2(B[0]-A[0],B[2]-A[2]);
 m.box(.14,.14,length,(A[0]+B[0])/2,(A[1]+B[1])/2+height,(A[2]+B[2])/2,0,angle,0,-Math.atan2(B[1]-A[1],length));
 const n=Math.ceil(length/2.1);for(let i=0;i<=n;i++){const t=i/n;m.box(.12,height,.12,A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+height/2,A[2]+(B[2]-A[2])*t);}
}
function deck(m,A,B,width,under=.60,rails=true){
 const dx=B[0]-A[0],dz=B[2]-A[2],length=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
 m.box(width,1.2,length,(A[0]+B[0])/2,A[1]-.6,(A[2]+B[2])/2,[0,under],a);
 if(rails)for(const side of [-1,1]){
  const ox=Math.cos(a)*width*.48*side,oz=-Math.sin(a)*width*.48*side;
  rail(m,[A[0]+ox,A[1],A[2]+oz],[B[0]+ox,B[1],B[2]+oz]);
 }
}
function flight(m,A,B,width=4.4){
 const dx=B[0]-A[0],dz=B[2]-A[2],dy=B[1]-A[1],run=Math.hypot(dx,dz),a=Math.atan2(dx,dz),count=Math.ceil(Math.abs(dy)/.22);
 for(let i=0;i<count;i++){const t=(i+.5)/count;m.box(width,.3,run/count+.035,A[0]+dx*t,A[1]+dy*t-.15,A[2]+dz*t,0,a,1);}
 m.box(width,1.35,Math.hypot(run,dy),(A[0]+B[0])/2,(A[1]+B[1])/2-1.0,(A[2]+B[2])/2,[0,.96],a,1,-Math.atan2(dy,run));
 for(const side of [-1,1]){const ox=Math.cos(a)*width*.47*side,oz=-Math.sin(a)*width*.47*side;rail(m,[A[0]+ox,A[1],A[2]+oz],[B[0]+ox,B[1],B[2]+oz]);}
}
function doorway(m,x,y,z,ry=0){
 const local=(dx,dz)=>[x+Math.cos(ry)*dx+Math.sin(ry)*dz,z-Math.sin(ry)*dx+Math.cos(ry)*dz];
 for(const dx of [-1.35,1.35]){const [xx,zz]=local(dx,0);m.box(.35,3.5,.65,xx,y+1.75,zz,0,ry);}
 m.box(3.05,.35,.65,x,y+3.675,z,0,ry);const[xx,zz]=local(0,2);m.box(2.35,3.5,.5,xx,y+1.75,zz,.96,ry);
}

// A deliberately larger, enclosed neighbouring volume; only its primary
// floor/column/gallery structure is modelled. No exterior is exposed.
function greaterHall(m,{x=0,z=0,angle=0,width=144,length=160,height=108,pitch=18,bay=12}){
 const at=(u,v)=>[x+Math.cos(angle)*u+Math.sin(angle)*v,z-Math.sin(angle)*u+Math.cos(angle)*v];
 const b=(w,h,d,u,y,v,t=0)=>{const[a,c]=at(u,v);m.box(w,h,d,a,y,c,t,angle);};
 b(width,1,length,0,-.5,length/2);b(width,1.6,length,0,height+.8,length/2);
 b(width,height,1.5,0,height/2,length,.34);
 for(const side of [-1,1]){
  b(1.5,height,length,side*width/2,height/2,length/2);
  for(let level=pitch;level<height;level+=pitch){b(9,1,length,side*(width/2-4.5),level-.5,length/2,[0,.48]);}
 }
 for(let v=bay;v<length;v+=bay){
  for(const side of [-1,1]){const[a,c]=at(side*(width/2-10),v);m.col(.70,height,a,0,c);}
 }
 // Multiple cross ranges give the far volume a scale distinct from the small bay units.
 for(const v of [length*.36,length*.74]){
  for(let u=-width/2+bay/2;u<width/2;u+=bay){
   const[a,c]=at(u,v);for(let y=0;y<height;y+=pitch)m.wallArch(bay,pitch,bay*.405,pitch-bay*.48,1.4,a,y,c,angle);
  }
 }
}

export function longHall(m){
 const {box,wallArch,col}=m;
 const W=64,L=216,H=72,bay=8,pitch=18;
 box(W,1.2,L,0,-.6,L/2);box(W,1.5,L,0,H+.75,L/2);
 for(const side of [-1,1]){
  // Four floors of finer bays: 1.4-unit piers, rather than enlarged columns.
  for(let level=0;level<4;level++)for(let i=0;i<L/bay;i++){
   const z=i*bay+bay/2,y=level*pitch;
   const greatOpening=side===1&&i>=6&&i<=10&&level<3;
   if(!greatOpening)wallArch(bay,pitch,3.3,12.3,1.7,side*22,y,z,Math.PI/2);
   if(!(side===1&&i>=6&&i<=10&&level<3))wallArch(bay,pitch,3.05,12.3,1.5,side*32,y,z,Math.PI/2);
  }
  for(let level=1;level<4;level++){
   const y=level*pitch;
   box(10,1.0,L,side*27,y-.5,L/2,[0,level===1?.72:.46]);
   rail(m,[side*21.5,y,0],[side*21.5,y,L]);
  }
  // Side ranges close the ordinary arcades; their shadowed depths remain actual space.
  if(side<0)box(1.2,H,L,side*44,H/2,L/2);
  else {box(1.2,54,48,44,27,24);box(1.2,54,128,44,27,152);box(1.2,18,L,44,63,L/2);}
  box(12,1.1,L,side*38,-.55,L/2);box(12,1.1,L,side*38,H+.55,L/2);
  for(let level=1;level<4;level++)box(12,1,L,side*38,level*pitch-.5,L/2,[0,.52]);
 }
 // The right transept opens across five small bays into a taller and wider range.
 // Break only the far closure over this opening; the continuation is visible through it.
 wallArch(40,54,18,33,1.8,32,0,68,Math.PI/2);
 greaterHall(m,{x:44,z:68,angle:Math.PI/2,width:144,length:160,height:108,pitch:18,bay:12});
 // Broad near-mid-height landing, then sparse crossings at different levels.
 deck(m,[-22,36,14],[22,36,14],4.4,.94);
 deck(m,[-22,18,55],[22,18,55],4.0,.96);
 deck(m,[-22,54,125],[22,54,125],3.8,.80);
 deck(m,[-22,36,184],[22,36,184],4.2,.72);
 for(const z of [14,55,125,184])for(const x of [-21,21])col(.65,72,x,0,z);
 // Scale references: one rising and one descending stair, with plain landings.
 flight(m,[-26,18,24],[-26,36,68],4.0);
 flight(m,[27,36,100],[27,54,144],4.0);
 doorway(m,-31,36,17,Math.PI/2);doorway(m,31,18,59,-Math.PI/2);
 // The unusually distant end remains open to another, wider room.
 wallArch(W,H,28,39,2.2,0,0,L);
 greaterHall(m,{x:0,z:L+2,width:128,length:168,height:108,pitch:18,bay:12});
 // One deep chamber behind an existing distant arcade, bounded by real returns.
 // Its darkness ends at the opening rather than at an arbitrary horizontal mask.
 box(10,18,1,2,27,294,.96);
 for(const x of [-3.4,7.4])box(.8,18,14,x,27,287,.72);
 box(10,1,14,2,36.5,287,[0,.94]);
 return {eye:[-14,37.9,14],target:[6,32,204],dimensions:[W,L,H],levels:4,bayPitch:8,pierWidth:1.4,eyeAboveFloor:37.9,eyeAboveLanding:1.9,largerNeighbour:[144,160,108]};
}

export function steppedHall(m){
 const {box,wallArch,col}=m;
 const W=96,L=132,H=88,bay=11,pitch=22;
 box(W,1.2,L,0,-.6,L/2);box(W,1.5,L,0,H+.75,L/2);
 for(const side of [-1,1]){
  for(let level=0;level<4;level++)for(let i=0;i<12;i++){
   const z=i*bay+bay/2,y=level*pitch,opening=side===-1&&i>=5&&i<=9;
   if(!opening)wallArch(bay,pitch,4.7,14.8,2.0,side*48,y,z,Math.PI/2);
   if(!opening)wallArch(bay,pitch,4.7,14.8,1.7,side*38,y,z,Math.PI/2);
  }
  for(let level=1;level<4;level++){
   const y=level*pitch;box(10,1,L,side*43,y-.5,L/2,[0,level===1?.78:.48]);
   rail(m,[side*37.5,y,0],[side*37.5,y,L]);
  }
  if(side>0)box(1.2,H,L,side*60,H/2,L/2);
  else {box(1.2,H,55,-60,H/2,27.5);box(1.2,H,22,-60,H/2,121);}
  box(12,1.2,L,side*54,-.6,L/2);box(12,1.2,L,side*54,H+.6,L/2);
  for(let level=1;level<4;level++)box(12,1,L,side*54,level*pitch-.5,L/2,[0,.52]);
 }
 // Terraces are supported arcaded floors, not solid blocks concealing the lower routes.
 box(42,1.3,66,24,21.35,83,[0,.96]);
 for(let x=8.25;x<46;x+=10.5)wallArch(10.5,22,4.4,14.2,2,x,0,50);
 for(const z of [61,83,105])for(const x of [4,44])col(.7,22,x,0,z);
 rail(m,[3,22,50],[45,22,50]);rail(m,[3,22,50],[3,22,116]);
 box(W,1.3,22,0,43.35,121,[0,.86]);
 for(let x=-42;x<=42;x+=12)for(const y of [0,22])wallArch(12,22,5.2,14.0,2.2,x,y,110);
 rail(m,[-47,44,110],[47,44,110]);
 // Several simultaneous routes, seen from the middle crossing.
 deck(m,[-38,44,16],[38,44,16],4.6,.94);
 deck(m,[-38,44,63],[38,44,88],4.3,.96);
 deck(m,[-38,66,95],[38,66,95],4.0,.82);
 deck(m,[-38,22,104],[3,22,104],4.3,.92);
 for(const[x,z,top]of[[-36,16,88],[36,16,88],[-36,63,66],[36,88,66],[-36,95,88],[36,95,88]])col(.72,top,x,0,z);
 flight(m,[-21,0,32],[-21,22,85],5.2);
 box(8,1.2,7,-21,21.4,88,[0,.92]);rail(m,[-25,22,91.5],[-17,22,91.5]);
 flight(m,[32,22,57],[32,44,110],4.8);
 flight(m,[-42,44,38],[-42,66,91],4.0);
 doorway(m,-47,44,24,Math.PI/2);doorway(m,47,22,54,-Math.PI/2);
 // The lateral room has six 22-unit levels, continuing above the four in this hall.
 wallArch(55,88,25,59,2.5,-48,0,82.5,Math.PI/2);
 greaterHall(m,{x:-60,z:82.5,angle:-Math.PI/2,width:154,length:176,height:132,pitch:22,bay:11});
 wallArch(W,H,43,41,2.5,0,0,L);
 greaterHall(m,{x:0,z:L+2,width:160,length:198,height:132,pitch:22,bay:11});
 return {eye:[-22,45.9,16],target:[8,43,115],dimensions:[W,L,H],levels:4,bayPitch:11,pierWidth:1.6,eyeAboveFloor:45.9,eyeAboveLanding:1.9,largerNeighbour:[154,176,132]};
}
