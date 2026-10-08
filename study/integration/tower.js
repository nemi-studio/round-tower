import * as THREE from 'three';
import {makeArchitecture} from '../architecture.js';
export function makeIntegratedTower(){
 const tower=makeArchitecture({refined:true}),g=tower.mesh.geometry,n=g.attributes.position.count;
 const revised=new Float32Array(n),indices=new Float32Array(n),belly=new Float32Array(n);
 for(let i=0;i<n;i++)indices[i]=i;
 for(const r of tower.records){if(r.changed)revised.fill(1,r.start,r.start+r.count);if(r.part==='S0/helical-masonry-belly')belly.fill(1,r.start,r.start+r.count);}
 // Material/source correspondence only. Approved positions and normals are untouched.
 g.setAttribute('aRevised',new THREE.BufferAttribute(revised,1));
 g.setAttribute('aTowerCorner',new THREE.BufferAttribute(indices,1));
 g.setAttribute('aSharedBelly',new THREE.BufferAttribute(belly,1));
 return tower;
}
