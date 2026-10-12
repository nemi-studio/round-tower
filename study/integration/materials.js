import * as THREE from 'three';
import {towerVertex,towerFragment,surfaceVertex,surfaceFragment} from './physical-shaders.js';
import {clearLongHallCorridor} from './corridor.js';
import {installVisibility} from './visibility.js';
async function digest(a){const b=a instanceof ArrayBuffer?a:a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');}
export async function finishScene(loop,{enabled=true,correctGeometry=enabled,assetsBase=new URL('./assets/',import.meta.url)}={}){
 if(correctGeometry)await clearLongHallCorridor(loop);
 const W=new URL('tower/',assetsBase);
 const owners=[loop.tower,...loop.assembly.rooms,loop.opened,loop.range,loop.walk,loop.early,loop.collar,loop.threshold,loop.sharedStair];
 const surfaces=[],contours=[],seen=new Set();
 for(let oi=0;oi<owners.length;oi++){const owner=owners[oi];let mi=0;owner.scene.traverse(object=>{if(!object.isMesh)return;const id='owner'+oi+'-mesh'+mi++;if(seen.has(object))return;seen.add(object);
  if(object.material?.fragmentShader?.includes('uniform float markDensity'))surfaces.push({id,object,owner,original:object.material});
  else if(object.material?.fragmentShader?.includes('varying float vAcross;'))contours.push({id,object,owner,visible:object.visible});
  else throw Error('Unclassified architecture assignment: '+id);
 });}
 const physical=[],loader=new THREE.TextureLoader(),textureCache=new Map();
 async function texture(url,mipmaps=true){const key=url.href+'|'+mipmaps;if(textureCache.has(key))return textureCache.get(key);const pending=(async()=>{const t=await loader.loadAsync(url);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=mipmaps;t.minFilter=mipmaps?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=Math.min(8,loop.renderer.capabilities.getMaxAnisotropy());loop.renderer.initTexture(t);return t;})();textureCache.set(key,pending);return pending;}
 function physicalMaterial(original,t,{tower=false,detail=null,retainedRail=null}={}){
  const uniforms={uPhysicalLight:{value:t}};if(detail)uniforms.uFineLight={value:detail};if(retainedRail)uniforms.uRetainedRail={value:retainedRail};
  const m=new THREE.ShaderMaterial({name:tower?'P1.5 / locked Tower radiance':'P1.5 / architectural radiance',vertexShader:tower?towerVertex:surfaceVertex,fragmentShader:tower?towerFragment:surfaceFragment,vertexColors:tower,side:original.side,polygonOffset:original.polygonOffset,polygonOffsetFactor:original.polygonOffsetFactor,polygonOffsetUnits:original.polygonOffsetUnits,uniforms});m.userData={family:'P1.5 physical radiance',calibration:tower?'approved Tower':'physical bake'};return m;
 }
 async function bindPhysical(){
 const [meta,manifest]=await Promise.all([fetch(new URL('tower-light.json',W)).then(r=>r.json()),fetch(new URL('unified/manifest.json',assetsBase)).then(r=>{if(!r.ok)throw Error('Complete-loop lighting manifest unavailable');return r.json();})]);
 // Parallel asset loading is shared by both shells. It does not change the
 // ready gate, timeout, rendering state, texture values or quality policy.
 await Promise.all([texture(new URL('tower-filtered.png',W),meta.filtering?.generateMipmaps!==false),...(meta.detail?[texture(new URL(meta.detail.image,W),false)]:[]),...(meta.retainedRail?[texture(new URL(meta.retainedRail.image,W),true)]:[]),...new Set(Object.values(manifest.assignments).map(t=>t.image))].map(x=>typeof x==='string'?texture(new URL(x,assetsBase)):x));
 const atlas=await texture(new URL('tower-filtered.png',W),meta.filtering?.generateMipmaps!==false);
 const uv=new Float32Array(await fetch(new URL('tower-uv.f32',W)).then(r=>r.arrayBuffer()));
 const detail=meta.detail?await texture(new URL(meta.detail.image,W),false):null;const fineSource=new Float32Array(uv.length/2*3);if(detail){const data=new Float32Array(await fetch(new URL(meta.detail.uv,W)).then(r=>r.arrayBuffer()));for(let i=0;i<data.length;i+=3)fineSource.set([data[i+1],data[i+2],1],data[i]*3);}
 const retainedRail=meta.retainedRail?await texture(new URL(meta.retainedRail.image,W),true):null;if(retainedRail){const data=new Float32Array(await fetch(new URL(meta.retainedRail.uv,W)).then(r=>r.arrayBuffer()));for(let i=0;i<data.length;i+=3)fineSource.set([data[i+1],data[i+2],2],data[i]*3);}
 const prioritySource=new Float32Array(uv.length/2);if(detail){for(const part of ['flight/1','flight/2','flight/3','flight/4']){const r=loop.tower.records.filter(r=>r.part===part).at(-1);for(let i=r.start;i<r.start+r.count;i++)if(Math.abs(loop.tower.mesh.geometry.attributes.normal.getY(i))<1e-4)prioritySource[i]=1;}}
 for(const b of surfaces){const g=b.object.geometry,source=g.attributes.aTowerCorner;if(!source)continue;const mapped=new Float32Array(source.count*2);for(let i=0;i<source.count;i++)mapped.set(uv.subarray(source.getX(i)*2,source.getX(i)*2+2),i*2);g.setAttribute('aLightUV',new THREE.BufferAttribute(mapped,2));if(detail){const fine=new Float32Array(source.count*3);for(let i=0;i<source.count;i++)fine.set(fineSource.subarray(source.getX(i)*3,source.getX(i)*3+3),i*3);g.setAttribute('aFineLight',new THREE.BufferAttribute(fine,3));const priority=new Float32Array(source.count);for(let i=0;i<source.count;i++)priority[i]=prioritySource[source.getX(i)];g.setAttribute('aDepthPriority',new THREE.BufferAttribute(priority,1));}b.object.material=physicalMaterial(b.original,atlas,{tower:true,detail,retainedRail});b.physical='revised-tower';physical.push(b);}


  for(const b of surfaces.filter(b=>!b.physical)){
   const g=b.object.geometry,target=manifest.assignments[b.id];if(!target)throw Error('Missing P1.5 assignment: '+b.id);
   if(g.attributes.position.count!==target.vertices||await digest(g.attributes.position.array)!==target.positionHash)throw Error('Physical bake/geometry mismatch: '+b.id);
   const [t,buffer]=await Promise.all([texture(new URL(target.image,assetsBase)),fetch(new URL(target.uv,assetsBase)).then(r=>{if(!r.ok)throw Error('Missing UV: '+b.id);return r.arrayBuffer();})]);
   if(buffer.byteLength!==target.vertices*8)throw Error('Physical UV size mismatch: '+b.id);
   g.setAttribute('aLightUV',new THREE.BufferAttribute(new Float32Array(buffer),2));
   const priority=new Float32Array(target.vertices);
   // Existing neck floor overlaps the approach deck and the doorway sill.
   // Fixed raster depth priority resolves their coplanar surfaces only;
   // all vertex positions, normals, UVs and camera geometry remain exact.
   if(b.id==='owner3-mesh0'){priority.fill(5);for(let i=544*3;i<546*3;i++)priority[i]=10;}
   g.setAttribute('aDepthPriority',new THREE.BufferAttribute(priority,1));b.object.material=physicalMaterial(b.original,t);b.physical=target.group;physical.push(b);
  }
  // Legacy contour draws are detached, not merely muted. Inert references only
  // satisfy the locked route's viewport/stencil bookkeeping; they never render.
  const inert=new THREE.ShaderMaterial({name:'Inactive contour bookkeeping',visible:false,uniforms:{uViewport:{value:new THREE.Vector2()}},vertexShader:'void main(){gl_Position=vec4(0.);}',fragmentShader:'void main(){discard;}'});
  const contourMaterials=new Set(contours.map(c=>c.object.material));
  for(const c of contours){c.object.removeFromParent();c.object.geometry.dispose();c.object.material=inert;c.object.visible=false;}
  for(const m of contourMaterials)m.dispose();
  const originals=new Set(surfaces.map(b=>b.original));for(const m of originals)m.dispose();
  for(const b of surfaces)delete b.original;
  loop.materialInventory={family:'P1.5 physical radiance',architecturalAssignments:physical.map(b=>({id:b.id,owner:ownerId(b.owner),vertices:b.object.geometry.attributes.position.count,lighting:b.physical})),detachedContours:contours.map(b=>b.id),legacyAssignments:0};
  for(const owner of owners)owner.scene.traverse(o=>{if(o.isMesh&&o.material.userData.family!=='P1.5 physical radiance')throw Error('Non-P1.5 colour surface remains');});
 }
 function ownerId(o){return o===loop.tower?'canonical-tower':o===loop.sharedStair?'shared-stair':o===loop.threshold?'threshold':o===loop.range?'return':o===loop.walk?'walk':o===loop.early?'early':o===loop.collar?'collar':o===loop.opened?'opened-3B':o.id||'unknown';}
 if(enabled){await bindPhysical();loop.disposeVisibility=installVisibility(loop);}
 return {owners,surfaces,contours,physical,ownerId};
}
