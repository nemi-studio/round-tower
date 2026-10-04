import * as THREE from 'three';
import {model} from '../stage2-sequence/locked-halls.js';
import {sampleGalleryDistance,PATH_INFO} from './path.js';
function triangles(g,ids){const out=new THREE.BufferGeometry();for(const[name,a]of Object.entries(g.attributes)){const data=new a.array.constructor(ids.length*3*a.itemSize);let at=0;for(const i of ids)for(let k=0;k<3*a.itemSize;k++)data[at++]=a.array[i*3*a.itemSize+k];out.setAttribute(name,new THREE.BufferAttribute(data,a.itemSize,a.normalized));}return out;}
function lines(g,ids){const out=g.clone();for(const name of['aStart','aEnd','aNormalA','aNormalB']){const a=g.attributes[name],data=new Float32Array(ids.length*3);ids.forEach((id,i)=>data.set(a.array.subarray(id*3,id*3+3),i*3));out.setAttribute(name,new THREE.InstancedBufferAttribute(data,3));}out.instanceCount=ids.length;return out;}
export function makeGalleryConnection(original){
 const g=original.mesh.geometry,p=g.attributes.position,sz=g.attributes.aSize,keep=[],removed=[];
 for(let i=0;i<p.count;i+=3){const x=p.getX(i)-220,z=p.getZ(i);const wall=Math.abs(sz.getX(i)-1.2)<.001&&Math.abs(sz.getY(i)-88)<.001&&Math.abs(sz.getZ(i)-55)<.001&&Math.abs(x+60)<.601&&z>=-.001&&z<=55.001;(wall?removed:keep).push(i/3);}
 if(removed.length!==12)throw Error('Local connection must replace one outer-wall box only: '+removed.length);
 const corners=v=>Math.abs(Math.abs(v.x-160)-.6)<.002&&(Math.abs(v.y-100)<.002||Math.abs(v.y-188)<.002)&&(Math.abs(v.z)<.002||Math.abs(v.z-55)<.002),eg=original.contours.geometry,edges=[];
 for(let i=0;i<eg.instanceCount;i++){const a=new THREE.Vector3().fromBufferAttribute(eg.attributes.aStart,i),b=new THREE.Vector3().fromBufferAttribute(eg.attributes.aEnd,i);if(!(corners(a)&&corners(b)))edges.push(i);}
 const wall=model('3B'),lo=39.5,hi=47,base=44,top=50.4;
 wall.box(1.2,88,lo,-60,44,lo/2);wall.box(1.2,88,55-hi,-60,44,(hi+55)/2);wall.box(1.2,base,hi-lo,-60,base/2,(lo+hi)/2);wall.box(1.2,88-top,hi-lo,-60,(88+top)/2,(lo+hi)/2);
 const fill=wall.finish(),scene=new THREE.Scene(),mesh=new THREE.Mesh(triangles(g,keep),original.mesh.material),contours=new THREE.Mesh(lines(eg,edges),original.contours.material);contours.frustumCulled=false;scene.add(mesh,contours,fill.mesh,fill.contours);scene.updateMatrixWorld(true);
 const opened={id:'3B connection',scene,mesh,contours,extraContours:[fill.contours],collisionMeshes:[mesh,fill.mesh],matrix:original.matrix,inverse:original.inverse,camera:original.camera.clone(),removedTriangles:removed.length,removedEdges:eg.instanceCount-edges.length,opening:{x:-60,z:[lo,hi],y:[base,top]}};
 // Same plain crossover elements as the approved gallery, shortened to the
 // new centreline. The existing gallery supplies the rest of the footing.
 const walk=model('3B'),end=PATH_INFO.nodes.find(n=>n.id==='Gallery landing').distance+.4,at=d=>sampleGalleryDistance(d).position.clone().add(new THREE.Vector3(0,-1.9,0));
 for(let d=2.1;d<end;d+=.38){const a=at(d),b=at(Math.min(end,d+.38)),run=Math.hypot(b.x-a.x,b.z-a.z),drop=b.y-a.y,ry=Math.atan2(b.x-a.x,b.z-a.z),mid=a.clone().lerp(b,.5);walk.box(1.8,.30,run+.018,mid.x,mid.y-.15,mid.z,0,ry,Math.abs(drop)>.012?1:0);walk.box(1.8,.78,Math.hypot(run,drop)+.025,mid.x,mid.y-.67,mid.z,[0,.96],ry,1,-Math.atan2(drop,run));}
 for(let d=2.1;d<end;d+=1.8){const a=at(d),b=at(Math.min(end,d+1.8)),dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,run=Math.hypot(dx,dz),ry=Math.atan2(dx,dz);for(const side of[-1,1])walk.box(.13,.13,Math.hypot(run,dy)+.03,(a.x+b.x)/2+Math.cos(ry)*.83*side,(a.y+b.y)/2+1.1,(a.z+b.z)/2-Math.sin(ry)*.83*side,0,ry,0,-Math.atan2(dy,run));}
 for(let d=2.1;d<end-.4;d+=1.85){const a=at(d),b=at(d+.04),ry=Math.atan2(b.x-a.x,b.z-a.z);for(const side of[-1,1])walk.box(.12,1.1,.12,a.x+Math.cos(ry)*.83*side,a.y+.55,a.z-Math.sin(ry)*.83*side);}
 const crossing=walk.finish();crossing.scene.background=null;crossing.id='gallery crossover';crossing.matrix=original.matrix;crossing.inverse=original.inverse;crossing.camera=original.camera.clone();
 return{opened,crossing};
}
