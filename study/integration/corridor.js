import * as THREE from 'three';
// Approved removal: only Long Hall crossing supports (-21,0,14)/(21,0,14),
// including their own bases and capitals. All other source corners are copied.
const cuts=[
 {vertices:635280,start:500244,count:768,sha:'ce5ff1e3cc1fac30ec60268e930ada26072a579e23d88bddced97ad965a27434',label:'two crossing shafts'},
 {vertices:393816,start:374616,count:4440,sha:'12114bba68e2c9165cc8b3c4b69a178f3bef5c9b644a6c988f4b23e5a2d488de',label:'their bases and capitals'}
];
async function hash(a){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function clearLongHallCorridor(loop){
 if(loop.corridorCorrection)return loop.corridorCorrection;
 const owner=loop.assembly.rooms.find(r=>r.id==='2A'),meshes=[];owner.scene.traverse(o=>{if(o.isMesh)meshes.push(o);});const removed=[];
 for(const cut of cuts){const mesh=meshes.find(o=>o.geometry.attributes.position.count===cut.vertices);if(!mesh)throw Error('Long Hall removal source changed: '+cut.label);const source=mesh.geometry;
 if(await hash(source.attributes.position.array.buffer)!==cut.sha)throw Error('Long Hall source hash changed: '+cut.label);
 const g=new THREE.BufferGeometry();for(const [name,a] of Object.entries(source.attributes)){const data=new a.array.constructor((a.count-cut.count)*a.itemSize);data.set(a.array.subarray(0,cut.start*a.itemSize));data.set(a.array.subarray((cut.start+cut.count)*a.itemSize),cut.start*a.itemSize);g.setAttribute(name,new THREE.BufferAttribute(data,a.itemSize,a.normalized));}
 mesh.geometry=g;source.dispose();removed.push({...cut,remaining:g.attributes.position.count});
 }
 loop.corridorCorrection={columns:[[-21,0,14],[21,0,14]],removed};return loop.corridorCorrection;
}
