import * as THREE from 'three';
async function digest(a){const b=a instanceof ArrayBuffer?a:a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);return [...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');}

export async function finishScene(loop,{enabled=true,assetsBase=new URL('./assets/',import.meta.url)}={}){
const W=new URL('tower/',assetsBase),oldW=new URL('hall/',assetsBase);
const owners=[loop.tower,...loop.assembly.rooms,loop.opened,loop.range,loop.walk,loop.early,loop.collar,loop.threshold,loop.sharedStair];
const surfaces=[],contours=[],seen=new Set();
for(const owner of owners)owner.scene.traverse(object=>{if(seen.has(object)||!object.isMesh)return;seen.add(object);if(object.material?.fragmentShader?.includes('uniform float markDensity'))surfaces.push({object,owner,original:object.material});else if(object.material?.fragmentShader?.includes('varying float vAcross;'))contours.push({object,owner,visible:object.visible});});
const physical=[];
const loader=new THREE.TextureLoader();
async function texture(url,mipmaps=true){const t=await loader.loadAsync(url);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=mipmaps;t.minFilter=mipmaps?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=Math.min(8,loop.renderer.capabilities.getMaxAnisotropy());loop.renderer.initTexture(t);return t;}
function physicalMaterial(original,t,{revised=false,detail=null,retainedRail=null}={}){
 const m=original.clone();m.uniforms.uPhysicalLight={value:t};if(detail)m.uniforms.uFineLight={value:detail};if(retainedRail)m.uniforms.uRetainedRail={value:retainedRail};
 m.vertexShader=(detail?'attribute vec3 aFineLight; attribute float aDepthPriority; varying vec3 vFineLight;':'')+'attribute vec2 aLightUV; varying vec2 vLightUV;'+(revised?'attribute float aRevised; varying float vRevised;':'')+'\n'+m.vertexShader.replace('void main(){','void main(){vLightUV=aLightUV;'+(detail?'vFineLight=aFineLight;':'')+(revised?'vRevised=aRevised;':''));
 // Raster-only priority resolves coplanar tread/body side faces. It changes
 // depth ordering, never position, silhouette, normals, route or camera state.
 if(detail)m.vertexShader=m.vertexShader.replace('gl_Position=projectionMatrix*viewMatrix*p;','gl_Position=projectionMatrix*viewMatrix*p;gl_Position.z-=aDepthPriority*2e-7*gl_Position.w;');
 const anchor='gl_FragColor=vec4(vec3(mix(.985,.055,clamp(ink,0.,1.))),1.);';if(!m.fragmentShader.includes(anchor))throw Error('Physical finish anchor changed');
 m.fragmentShader=(retainedRail?'uniform sampler2D uRetainedRail;':'')+(detail?'uniform sampler2D uFineLight; varying vec3 vFineLight;':'')+'uniform sampler2D uPhysicalLight; varying vec2 vLightUV;'+(revised?'varying float vRevised;':'')+'\n'+m.fragmentShader.replace(' float ink=line(phases.x,duty,keep1,3.,markFootprints.x);',' float surfaceValue=value; float ink=line(phases.x,duty,keep1,3.,markFootprints.x);').replace('if(py>0. && px*px+py*py>49.){ink=illumination<.76?line(phases.x,.18,retention,3.,markFootprints.x):0.;}','if(py>0. && px*px+py*py>49.){surfaceValue=illumination<.76?.44:0.;ink=0.;}').replace(anchor,`${revised?'if(vRevised>.5)surfaceValue=0.;':''} vec3 physical=texture2D(uPhysicalLight,vLightUV).rgb;${retainedRail?'if(vFineLight.z>1.5)physical=texture2D(uRetainedRail,vFineLight.xy).rgb;else ':''}${detail?'if(vFineLight.z>.5)physical=texture2D(uFineLight,vFineLight.xy).rgb;':''}float constraint=1.-.88*pow(clamp((surfaceValue-.10)/.90,0.,1.),1.55);gl_FragColor=vec4(vec3(dot(physical,vec3(.2126,.7152,.0722))*constraint),1.);`);return m;
}
async function bindPhysical(){
 const meta=await fetch(new URL('tower-light.json',W)).then(r=>r.json()),atlas=await texture(new URL('tower-filtered.png',W),meta.filtering?.generateMipmaps!==false);
 const uv=new Float32Array(await fetch(new URL('tower-uv.f32',W)).then(r=>r.arrayBuffer()));
 const detail=meta.detail?await texture(new URL(meta.detail.image,W),false):null;const fineSource=new Float32Array(uv.length/2*3);if(detail){const data=new Float32Array(await fetch(new URL(meta.detail.uv,W)).then(r=>r.arrayBuffer()));for(let i=0;i<data.length;i+=3)fineSource.set([data[i+1],data[i+2],1],data[i]*3);}
 const retainedRail=meta.retainedRail?await texture(new URL(meta.retainedRail.image,W),true):null;if(retainedRail){const data=new Float32Array(await fetch(new URL(meta.retainedRail.uv,W)).then(r=>r.arrayBuffer()));for(let i=0;i<data.length;i+=3)fineSource.set([data[i+1],data[i+2],2],data[i]*3);}
 const prioritySource=new Float32Array(uv.length/2);if(detail){for(const part of ['flight/1','flight/2','flight/3','flight/4']){const r=loop.tower.records.filter(r=>r.part===part).at(-1);for(let i=r.start;i<r.start+r.count;i++)if(Math.abs(loop.tower.mesh.geometry.attributes.normal.getY(i))<1e-4)prioritySource[i]=1;}}
 for(const b of surfaces){const g=b.object.geometry,source=g.attributes.aTowerCorner;if(!source)continue;const mapped=new Float32Array(source.count*2);for(let i=0;i<source.count;i++)mapped.set(uv.subarray(source.getX(i)*2,source.getX(i)*2+2),i*2);g.setAttribute('aLightUV',new THREE.BufferAttribute(mapped,2));if(detail){const fine=new Float32Array(source.count*3);for(let i=0;i<source.count;i++)fine.set(fineSource.subarray(source.getX(i)*3,source.getX(i)*3+3),i*3);g.setAttribute('aFineLight',new THREE.BufferAttribute(fine,3));const priority=new Float32Array(source.count);for(let i=0;i<source.count;i++)priority[i]=prioritySource[source.getX(i)];g.setAttribute('aDepthPriority',new THREE.BufferAttribute(priority,1));}b.object.material=physicalMaterial(b.original,atlas,{revised:true,detail,retainedRail});b.physical='revised-tower';physical.push(b);}
 // Only the Tower-side connector surfaces acquire its physical lighting.
 // The other spaces retain their existing study materials.
 try{const extras=await fetch(new URL('connectors-light.json',W)).then(r=>r.ok?r.json():null);if(extras){const t=await texture(new URL('connectors-filtered.png',W));for(const target of extras.targets){const b=surfaces.find(b=>ownerId(b.owner)===target.id&&b.object===b.owner.mesh);if(!b)throw Error('Missing connector '+target.id);const uv=new Float32Array(await fetch(new URL(target.uvFile,W)).then(r=>r.arrayBuffer()));b.object.geometry.setAttribute('aLightUV',new THREE.BufferAttribute(uv,2));b.object.material=physicalMaterial(b.original,t);b.physical='tower-connector';physical.push(b);}}}catch(e){throw Error('Connector lighting: '+e.message)}
 // Preserve the previously tested P1.5 Long Hall exactly; no rebake or geometry edit.
 const old=await fetch(new URL('hall-P1.5-light.json',oldW)).then(r=>r.json()),hall=await texture(new URL('hall-P1.5-filtered.png',oldW));
 const ref=await fetch(new URL('hall-reference.json',assetsBase)).then(r=>r.json());
 for(const target of old.targets){const uv=new Float32Array(await fetch(new URL(target.uvFile,oldW)).then(r=>r.arrayBuffer()));for(const b of surfaces){const g=b.object.geometry;if(g.attributes.position.count!==target.vertices||await digest(g.attributes.position.array)!==ref.meshes[target.meshIndex].sourcePositions.sha256)continue;g.setAttribute('aLightUV',new THREE.BufferAttribute(uv,2));b.object.material=physicalMaterial(b.original,hall);b.physical='retained-long-hall';physical.push(b);}}
 for(const c of contours)if(physical.some(b=>b.owner===c.owner)){c.object.visible=false;c.object.material=c.object.material.clone();c.object.material.visible=false;}
}
function ownerId(o){return o===loop.tower?'canonical-tower':o===loop.sharedStair?'shared-stair':o===loop.threshold?'threshold':o===loop.range?'return':o===loop.walk?'walk':o===loop.early?'early':o===loop.collar?'collar':o===loop.opened?'opened-3B':o.id||'unknown';}
if(enabled)await bindPhysical();
return {owners,surfaces,contours,physical,ownerId};
}
