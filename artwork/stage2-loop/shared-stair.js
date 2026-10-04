import * as THREE from 'three';

// A read-only subset of the original helix supplies the common floor before
// the complete tower reveal. Its vertices, marks and edge data are unchanged.
export function makeSharedStair(tower){
 const g=tower.mesh.geometry,p=g.attributes.position,f=g.attributes.aForm,ids=[];
 function region(x,y,z){const a=Math.atan2(x,z),r=Math.hypot(x,z),floor=16-(a-.43)*9.5-1.9;return a>-.30&&a<.24&&r>29.75&&r<36.8&&Math.abs(y-floor)<2.05;}
 for(let i=0;i<p.count;i+=3){const kind=Math.round(f.getW(i));if(kind!==1&&kind!==3)continue;let x=0,y=0,z=0;for(let j=0;j<3;j++){x+=p.getX(i+j)/3;y+=p.getY(i+j)/3;z+=p.getZ(i+j)/3;}if(region(x,y,z))ids.push(i/3);}
 const geometry=new THREE.BufferGeometry();for(const [name,a] of Object.entries(g.attributes)){const data=new a.array.constructor(ids.length*3*a.itemSize);let at=0;for(const id of ids)for(let k=0;k<3*a.itemSize;k++)data[at++]=a.array[id*3*a.itemSize+k];geometry.setAttribute(name,new THREE.BufferAttribute(data,a.itemSize,a.normalized));}
 const old=tower.contours.geometry,edges=old.clone(),kept=[];for(let i=0;i<old.instanceCount;i++){const a=old.attributes.aStart,b=old.attributes.aEnd;if(region((a.getX(i)+b.getX(i))/2,(a.getY(i)+b.getY(i))/2,(a.getZ(i)+b.getZ(i))/2))kept.push(i);}
 for(const name of ['aStart','aEnd','aNormalA','aNormalB']){const a=old.attributes[name],data=new Float32Array(kept.length*3);kept.forEach((j,i)=>data.set(a.array.subarray(j*3,j*3+3),i*3));edges.setAttribute(name,new THREE.InstancedBufferAttribute(data,3));}edges.instanceCount=kept.length;
 const scene=new THREE.Scene(),mesh=new THREE.Mesh(geometry,tower.mesh.material),contours=new THREE.Mesh(edges,tower.contours.material);contours.frustumCulled=false;scene.add(mesh,contours);scene.updateMatrixWorld(true);return{scene,mesh,contours};
}
