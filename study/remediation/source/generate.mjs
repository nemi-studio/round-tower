import fs from 'node:fs';
import * as T from '../../tower-architecture-study/artwork/round-tower/dist/vendor/three.module.js';
import {createRequire} from 'module';const require=createRequire(import.meta.url),path=require('./path.cjs');
const W='work/visual-remediation/geometry';
function builder(){const p=[],n=[],members=[];function add(g,m=new T.Matrix4(),label='stone'){g=g.index?g.toNonIndexed():g;g.applyMatrix4(m);const start=p.length/3;p.push(...[]);for(const x of g.attributes.position.array)p.push(x);for(const x of g.attributes.normal.array)n.push(x);members.push({label,start,count:g.attributes.position.count});g.dispose()}
 function transform(x,y,z,ry=0){return new T.Matrix4().compose(new T.Vector3(x+220,y+100,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry),new T.Vector3(1,1,1))}
 function box(w,h,d,x,y,z,ry=0,label='stone'){add(new T.BoxGeometry(w,h,d),transform(x,y,z,ry),label)}
 function arch(w,h,r,spring,depth,x,y,z,ry=0,label='arch'){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h);s.lineTo(w/2,h);s.lineTo(w/2,0);s.lineTo(r,0);s.lineTo(r,spring);s.absarc(0,spring,r,0,Math.PI,false);s.lineTo(-r,0);s.closePath();const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:96});g.translate(0,0,-depth/2);const a=g.attributes.position,b=g.attributes.normal;for(let i=0;i<a.count;i++){if(Math.abs(b.getZ(i))<.1&&Math.abs(Math.hypot(a.getX(i),a.getY(i)-spring)-r)<1e-3){const v=new T.Vector3(-a.getX(i),spring-a.getY(i),0).normalize();b.setXYZ(i,...v.toArray())}}add(g,transform(x,y,z,ry),label)}
 function quad(v,normal,label){const g=new T.BufferGeometry(),a=[...v[0],...v[1],...v[2],...v[0],...v[2],...v[3]];g.setAttribute('position',new T.Float32BufferAttribute(a,3));if(normal)g.setAttribute('normal',new T.Float32BufferAttribute(Array.isArray(normal[0])?[0,1,2,0,2,3].flatMap(i=>normal[i]):Array(6).fill(normal).flat(),3));else g.computeVertexNormals();add(g,new T.Matrix4().makeTranslation(220,100,0),label)}
 function save(id){for(const[k,v]of Object.entries({position:p,normal:n}))fs.writeFileSync(W+'/'+id+'-'+k+'.f32',Buffer.from(new Float32Array(v).buffer));fs.writeFileSync(W+'/'+id+'-members.json',JSON.stringify(members));return{id,vertices:p.length/3,attributes:{position:{size:3,file:id+'-position.f32'},normal:{size:3,file:id+'-normal.f32'}}}}
 return{box,arch,quad,add,transform,save};}
function facade(id,width,height,pitch,bay,doors){const m=builder(),z=-.55,sorted=[...doors].sort((a,b)=>a.x-b.x);let cursor=-width/2;for(const d of sorted){let left=d.x-d.w/2,right=d.x+d.w/2;if(left>cursor)m.box(left-cursor,height,1,(left+cursor)/2,height/2,z,0,'continuous front enclosure');m.box(d.w,d.y,1,d.x,d.y/2,z,0,'door footing');m.arch(d.w,height-d.y,d.w/2,d.h-d.w/2,1,d.x,d.y,z,0,'deep arch doorway');cursor=right;}if(cursor<width/2)m.box(width/2-cursor,height,1,(cursor+width/2)/2,height/2,z,0,'continuous front enclosure');
 // Large shallow blind arcades stand within the existing envelope and leave
 // each travelled opening untouched. They use the hall's own storey rhythm.
 for(let level=0;level<height/pitch;level++){const y=level*pitch;for(let x=-Math.floor(width/(2*bay))*bay+bay/2;x<width/2-bay/2;x+=bay){if(sorted.some(d=>Math.abs(x-d.x)<(bay+d.w)/2+.5&&y<d.y+d.h+1&&y+pitch>d.y))continue;const r=bay*.38,spring=pitch-r-2;m.arch(bay,pitch,r,spring,.95,x,y,.425,0,'blind arcade recess');m.box(.7,pitch-1.0,1.28,x-bay/2,y+(pitch-1.0)/2,.55,0,'monumental pilaster');m.box(1.0,.42,1.5,x-bay/2,y+spring-.1,.66,0,'pilaster impost');}}
 for(let y=pitch;y<height;y+=pitch){for(const[lo,hi]of[[-width/2,width/2]])m.box(hi-lo,.48,1.5,(lo+hi)/2,y-.3,.68,0,'continuous gallery cornice');}
 return m.save(id)}
const out=[facade('owner5-mesh0',89.2,72,18,8,[{x:-27,w:7,y:36,h:8.5},{x:27,w:7,y:36,h:8.5},{x:37.5,w:10,y:36,h:8.5}]),facade('owner8-mesh0',121.2,88,22,11,[{x:-53.5,w:8,y:44,h:8},{x:43,w:7,y:44,h:9}])];
// Permanent side-wall relief on the actual feature walls seen by the route.
for(const [id,x,ry,y,pitch,centres] of [['hall-side-relief',43.1,-Math.PI/2,36,18,[8,26,44]],['stepped-side-relief',-59.1,Math.PI/2,44,22,[11,33,55]]]){
 const f=builder();for(const z of centres){f.arch(pitch-2,pitch-1,(pitch-4)/2,pitch/2-.5,.9,x,y,z,ry,'substantial blind side arcade');f.box(.95,.45,pitch-1,x,y+pitch-.7,z,0,'side arcade cornice');}
 out.push(f.save(id));
}
{const t=builder();t.arch(14,9.7,3.5,5.5,.9,47,36,-11.5,0,'shared hall threshold');out.push(t.save('hall-connector-terminal'));}
// The final vault has a continuous arched mouth. Its thicker masonry absorbs
// the existing Tower trim at the shared junction instead of leaving a fragment
// visible inside the passage. No Tower geometry or route position is moved.
const INNER=3.0;
const m=builder(),at=d=>path.sampleReturnDistance(Math.max(0,Math.min(path.PREFIX_DISTANCE,d))).position;
function basis(d){let a=at(d-.025),b=at(d+.025),v=b.clone().sub(a);v.y=0;v.normalize();return{p:at(d),right:new T.Vector3(v.z,0,-v.x),dir:v}}
const cuts=[{d:61,side:1,depth:8,width:10},{d:69,side:-1,depth:24,width:17}],start=(()=>{let lo=path.PATH_INFO.nodes[3].distance,hi=path.PATH_INFO.nodes[4].distance;for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(at(mid).z> -1.05)lo=mid;else hi=mid}return(hi+lo)/2-4})(),end=path.PATH_INFO.nodes[10].distance+2.4;
const intervals=Math.ceil((end-start)/.36),step=(end-start)/intervals;
const convert=(d,x,y)=>{const b=basis(d),p=new T.Vector3(b.p.x+b.right.x*x,b.p.y-1.9,b.p.z+b.right.z*x),c=p.clone().applyMatrix4(path.RETURN_TO_TOWER),r=Math.hypot(c.x,c.z);if(d>85){const a=Math.atan2(c.x,c.z),t=(a-.43)/.02,target=16-t*.19-1.9+.15,blend=T.MathUtils.smoothstep(45-r,0,3.0);p.y+=(target-c.y)*blend;}p.y+=y;return p.toArray()};
function clipFloor(v){const signed=p=>{const c=new T.Vector3(...p).applyMatrix4(path.RETURN_TO_TOWER);return Math.hypot(c.x,c.z)-42.0},out=[];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],sa=signed(a),sb=signed(b);if(sa>=0)out.push(a);if((sa>=0)!=(sb>=0)){let lo=0,hi=1;for(let j=0;j<30;j++){const f=(lo+hi)/2,p=a.map((x,k)=>x+(b[k]-x)*f);if((signed(p)>=0)===(sa>=0))lo=f;else hi=f}out.push(a.map((x,k)=>x+(b[k]-x)*(lo+hi)/2));}}return out;}

const entryCuts=[];
function q(d0,d1,x0,y0,x1,y1,label){let normals=null;const floor=label==='continuous gallery floor'||label==='gallery masonry underside';const normalAt=p=>{const mid=(d0+d1)/2,b=basis(mid),delta=new T.Vector3(...p).sub(b.p),d=mid+delta.dot(b.dir),x=delta.dot(b.right),along=new T.Vector3(...convert(d+.002,x,y0)).sub(new T.Vector3(...convert(d-.002,x,y0))),across=new T.Vector3(...convert(d,x+.002,y0)).sub(new T.Vector3(...convert(d,x-.002,y0)));return along.cross(across).normalize().multiplyScalar(label==='gallery masonry underside'?-1:1).toArray()};if(label.includes('barrel')){const sign=label.includes('soffit')?-1:1;normals=[[d0,x0,y0],[d1,x0,y0],[d1,x1,y1],[d0,x1,y1]].map(([d,x,y])=>{const b=basis(d),grade=(at(d+.025).y-at(d-.025).y)/.05;return b.right.clone().multiplyScalar(x*sign).add(new T.Vector3(0,(y-3.7)*sign,0)).addScaledVector(b.dir,-grade*(y-3.7)*sign).normalize().toArray()})}let v=[convert(d0,x0,y0),convert(d1,x0,y0),convert(d1,x1,y1),convert(d0,x1,y1)];if(floor)normals=v.map(normalAt);if(d0>85&&['continuous gallery floor','gallery masonry underside'].includes(label)){v=clipFloor(v);for(let j=1;j<v.length-1;j++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...v[0],...v[j],...v[j+1]],3));g.setAttribute('normal',new T.Float32BufferAttribute([v[0],v[j],v[j+1]].flatMap(normalAt),3));m.add(g,new T.Matrix4().makeTranslation(220,100,0),label)}}else{if(x0<0&&['gallery inner wall','gallery outer wall','floor edge bearing','Tower arrival parapet','Tower arrival parapet back','Tower arrival coping'].includes(label)){v=v.reverse();if(normals)normals=normals.reverse();}if(d0<60){
 const poly=v.map((p,i)=>({p,n:normals?.[i]})),out=[],cross=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a.p[2]+1.05,db=b.p[2]+1.05;if(da<=0)out.push(a);if((da<=0)!==(db<=0)){const t=da/(da-db),p=a.p.map((v,k)=>v+t*(b.p[k]-v));p[2]=-1.05;const n=a.n?a.n.map((v,k)=>v+t*(b.n[k]-v)):null;out.push({p,n});cross.push(p);}}
 if(cross.length===2)entryCuts.push(cross);
 for(let j=1;j<out.length-1;j++){const tri=[out[0],out[j],out[j+1]],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(tri.flatMap(a=>a.p),3));if(normals)g.setAttribute('normal',new T.Float32BufferAttribute(tri.flatMap(a=>a.n),3));else g.computeVertexNormals();m.add(g,new T.Matrix4().makeTranslation(220,100,0),label);}
 }else m.quad(v,normals,label)}}
for(let i=0;i<intervals;i++){const a=start+i*step,b=a+step,mid=(a+b)/2;
 for(let j=0;j<16;j++){q(a,b,-INNER+j*(2*INNER/16),0,-INNER+(j+1)*(2*INNER/16),0,'continuous gallery floor');q(a,b,3.8-j*7.6/16,-.7,3.8-(j+1)*7.6/16,-.7,'gallery masonry underside');}
 for(const s of[-1,1]){const lateReveal=false,opening=lateReveal||cuts.some(c=>c.side===s&&Math.abs(mid-c.d)<2.2);if(lateReveal){q(a,b,s*INNER,-.7,s*INNER,1.05,'Tower arrival parapet');q(a,b,s*3.8,1.05,s*3.8,-.7,'Tower arrival parapet back');q(a,b,s*INNER,1.05,s*3.8,1.05,'Tower arrival coping');}
  if(!opening){q(a,b,s*INNER,-.7,s*INNER,3.7,'gallery inner wall');q(a,b,s*3.8,3.7,s*3.8,-.7,'gallery outer wall');}
  q(a,b,s*3.8,-.7,s*INNER,0,'floor edge bearing');
 }
 for(let j=0;j<64;j++){const t0=j*Math.PI/64,t1=(j+1)*Math.PI/64;q(a,b,Math.cos(t0)*INNER,3.7+Math.sin(t0)*INNER,Math.cos(t1)*INNER,3.7+Math.sin(t1)*INNER,'continuous barrel soffit');q(a,b,Math.cos(t1)*3.8,3.7+Math.sin(t1)*3.8,Math.cos(t0)*3.8,3.7+Math.sin(t0)*3.8,'barrel outer masonry');}
}
for(const c of cuts){const b=basis(c.d),ry=Math.atan2(-b.dir.z,b.dir.x),x=b.p.x+b.right.x*3.5*c.side,z=b.p.z+b.right.z*3.5*c.side,y=b.p.y-1.9;m.arch(5.2,5.2,1.9,2.45,2.4,x,y-.8,z,ry,'side hall reveal');
 const local=(u,v,dy=0)=>[x+b.dir.x*u+b.right.x*v*c.side,y+dy,z+b.dir.z*u+b.right.z*v*c.side];
 const box=(w,h,d,u,dy,v,label)=>{const p=local(u,v,dy);m.box(w,h,d,...p,ry+(c.side===1?Math.PI:0),label)};
 box(c.width,.9,c.depth,0,-6.45,c.depth/2,'lower untravelled hall floor');box(c.width,.9,c.depth,0,9.45,c.depth/2,'upper untravelled hall ceiling');box(c.width,16,1,0,1.5,c.depth,'distant enclosed hall');
 for(const s of[-1,1]){box(1,16,c.depth,s*c.width/2,1.5,c.depth/2,'untravelled hall return');box(3,.8,c.depth,s*(c.width/2-1.5),2.1,c.depth/2,'untravelled upper gallery');}
 for(const v of(c.depth<10?[6]:[9,19]))for(const u of(c.width<12?[-2.5,2.5]:[-5.7,0,5.7])){const p=local(u,v,-6);m.arch(c.width<12?5:5.7,15,c.width<12?2:2.3,8.5,1.1,...p,ry+(c.side===1?Math.PI:0),'distant circulation arcade');}
}
for(const d of[end]){for(const side of[-1,1]){const v=[convert(d,side*INNER,-.7),convert(d,side*3.8,-.7),convert(d,side*3.8,3.7),convert(d,side*INNER,3.7)];m.quad((d===start)===(side>0)?v.reverse():v,null,'closed wall terminal');}const v=[convert(d,-3.8,-.7),convert(d,3.8,-.7),convert(d,INNER,0),convert(d,-INNER,0)];m.quad(d===start?v.reverse():v,null,'closed floor terminal');for(let j=0;j<64;j++){const a=j*Math.PI/64,b=(j+1)*Math.PI/64;const v=[convert(d,INNER*Math.cos(a),3.7+INNER*Math.sin(a)),convert(d,3.8*Math.cos(a),3.7+3.8*Math.sin(a)),convert(d,3.8*Math.cos(b),3.7+3.8*Math.sin(b)),convert(d,INNER*Math.cos(b),3.7+INNER*Math.sin(b))];m.quad(d===start?v.reverse():v,null,'vault terminal masonry');}}
// Two substantial orders divide the passage without repeating fine detail.
for(const d of[path.PATH_INFO.nodes[4].distance+2,path.PATH_INFO.nodes[8].distance]){const b=basis(d);m.arch(7.6,7.6,2.9,3.7,1.1,b.p.x,b.p.y-1.9,b.p.z,Math.atan2(b.dir.x,b.dir.z),'deep vaulted threshold');}
// The travelled hall floor already supplies the initial landing. Clear its
// rail at the passage; no raised corrective stair or second platform remains.
out.push(m.save('return-gallery'));fs.writeFileSync(W+'/return-entry-edges.json',JSON.stringify(entryCuts));
fs.writeFileSync(W+'/generated.json',JSON.stringify(out,null,2));console.log(out.map(o=>({id:o.id,vertices:o.vertices})));
