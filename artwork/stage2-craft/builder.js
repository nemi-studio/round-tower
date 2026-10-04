import * as THREE from 'three';
import {mergeGeometries} from '../round-tower/dist/vendor/BufferGeometryUtils.js';
import {makeContours} from '../round-tower/dist/engraving.js';
import {offset} from '../stage2-sequence/locked-halls.js';
// Geometry-only authoring. Material roles and contour attributes exactly match
// the frozen hall builder. Repeated primitive prototypes are cached; output is
// merged into one surface draw and one instanced contour draw per owning range.
export function builder(){
 const pieces=[],edgePieces=[],edgeNormals=[],cache=new Map(),members=[];let vertexCount=0;
 function prototype(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key);}
 function add(base,x,y,z,ry=0,rx=0,kind=0,label='stone'){
  base.computeBoundingBox();const size=base.boundingBox.getSize(new THREE.Vector3()),g=base.index?base.toNonIndexed():base.clone(),p=g.attributes.position,form=new Float32Array(p.count*4),sizes=new Float32Array(p.count*3),colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){form.set([p.getX(i),p.getY(i),p.getZ(i),kind],4*i);sizes.set(size.toArray(),3*i);colors.set([0,.42,0],3*i);}
  g.rotateX(rx);g.rotateY(ry);g.translate(x+offset.x,y+offset.y,z+offset.z);g.setAttribute('aForm',new THREE.BufferAttribute(form,4));g.setAttribute('aSize',new THREE.BufferAttribute(sizes,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));g.deleteAttribute('uv');pieces.push(g);
  const edge=new THREE.EdgesGeometry(g,32);edgePieces.push(edge);const normals=g.attributes.normal,adj=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1000)).join(',');
  for(let i=0;i<p.count;i+=3)for(let j=0;j<3;j++){const a=key(i+j),b=key(i+(j+1)%3),k=a<b?a+'|'+b:b+'|'+a,n=[normals.getX(i+j),normals.getY(i+j),normals.getZ(i+j)];if(!adj.has(k))adj.set(k,[]);const list=adj.get(k);if(!list.some(m=>m[0]*n[0]+m[1]*n[1]+m[2]*n[2]>.99))list.push(n);}
  const ep=edge.attributes.position;for(let i=0;i<ep.count;i+=2){const a=[ep.getX(i),ep.getY(i),ep.getZ(i)].map(v=>Math.round(v*1000)).join(','),b=[ep.getX(i+1),ep.getY(i+1),ep.getZ(i+1)].map(v=>Math.round(v*1000)).join(','),n=adj.get(a<b?a+'|'+b:b+'|'+a)||[[0,1,0]];edgeNormals.push(...n[0],...(n[1]||n[0]));}
  g.computeBoundingBox();members.push({label,box:g.boundingBox.clone(),firstVertex:vertexCount,vertices:p.count});vertexCount+=p.count;
 }
 function box(w,h,d,x,y,z,ry=0,rx=0,label='profile',kind=0){add(prototype(`b:${w},${h},${d}`,()=>new THREE.BoxGeometry(w,h,d)),x,y,z,ry,rx,kind,label);}
 function lathe(profile,x,y,z,label='column member'){const key='l:'+JSON.stringify(profile);add(prototype(key,()=>new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),32)),x,y,z,0,0,2,label);}
 function arch(r,width,depth,x,y,z,ry=0,label='archivolt'){
  const key=`a:${r},${width},${depth}`;add(prototype(key,()=>{const s=new THREE.Shape();s.moveTo(r,0);s.absarc(0,0,r,0,Math.PI,false);s.lineTo(-r-width,0);s.absarc(0,0,r+width,Math.PI,0,true);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:40});g.translate(0,0,-depth/2);return g;}),x,y,z,ry,0,5,label);
 }
 function finish(material,contourMaterial){const geometry=mergeGeometries(pieces),mesh=new THREE.Mesh(geometry,material),eg=mergeGeometries(edgePieces),contours=makeContours(eg,new Float32Array(edgeNormals));contours.material.dispose();contours.material=contourMaterial;contours.frustumCulled=false;const stats={triangles:geometry.attributes.position.count/3,contours:contours.geometry.instanceCount,members:members.length,prototypes:cache.size,draws:2};pieces.forEach(g=>g.dispose());edgePieces.forEach(g=>g.dispose());cache.forEach(g=>g.dispose());eg.dispose();return{mesh,contours,members,stats};}
 return{box,lathe,arch,finish};
}
