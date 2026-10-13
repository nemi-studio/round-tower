import * as THREE from 'three';
import * as path from './path.js';
import {room3Matrix} from '../../artwork/stage2-sequence/assembly.js';
const offset=new THREE.Matrix4().makeTranslation(220,100,0);
export async function finishRemediatedScene(loop,{assetsBase,proof=false,inspect=false}){
 const base=assetsBase||new URL('../../../work/visual-remediation/geometry/',import.meta.url),meta=await fetch(new URL('scene.json',base)).then(r=>r.json());
 const owners=[loop.tower,...loop.assembly.rooms,loop.opened,loop.range,loop.walk,loop.early,loop.collar,loop.threshold,loop.sharedStair];
 const disposed=new Set();for(const owner of owners){for(const child of [...owner.scene.children])if(child.isMesh){owner.scene.remove(child);if(!disposed.has(child.geometry)){child.geometry.dispose();disposed.add(child.geometry)}for(const mat of[child.material].flat())if(!disposed.has(mat)){mat.dispose();disposed.add(mat)}}owner.scene.background=null;}
 for(const helper of[loop.portalScene,loop.clearScene])if(helper){helper.traverse(o=>{if(o.geometry&&!disposed.has(o.geometry)){o.geometry.dispose();disposed.add(o.geometry);}for(const m of[o.material].flat().filter(Boolean))if(!disposed.has(m)){m.dispose();disposed.add(m);}});helper.clear();}
 const geometries={},surfaces=[],materials=new Map();
 const vertex='attribute vec2 aLightUV;varying vec2 vUV;varying vec3 vLocal;varying vec3 vNormal;void main(){vNormal=normalMatrix*normal;vUV=aLightUV;vLocal=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const fragment='uniform sampler2D uRadiance;uniform vec2 uAtlasSize;uniform float uMaximumMip;uniform float uProof;uniform float uNeck;uniform vec4 uCellPlane;uniform vec4 uCellPlane2;uniform float uCellMinX;uniform vec4 uDoorPlane;uniform float uDoorClip;varying vec2 vUV;varying vec3 vLocal;varying vec3 vNormal;void main(){vec2 dx=dFdx(vUV)*uAtlasSize;vec2 dy=dFdy(vUV)*uAtlasSize;float level=clamp(.5*log2(max(max(dot(dx,dx),dot(dy,dy)),1.)),0.,uMaximumMip);bool neck=vLocal.x>185.&&vLocal.x<201.&&vLocal.z< -6.298;if((uNeck>.5&&!neck)||(uNeck< -.5&&neck))discard;if(dot(vec4(vLocal,1.),uCellPlane2)>0.)discard;if(vLocal.x>uCellMinX&&dot(vec4(vLocal,1.),uCellPlane)>0.)discard;if(uDoorClip>.5&&dot(vec4(vLocal,1.),uDoorPlane)>0.)discard;vec3 v=uProof>.5?vec3(.47+.28*max(0.,dot(normalize(vNormal),normalize(vec3(-.3,.8,.5))))):textureLod(uRadiance,vUV,level).rgb;gl_FragColor=vec4(vec3(dot(v,vec3(.2126,.7152,.0722))),1.);}';
 async function geometry(rec){const g=new THREE.BufferGeometry();await Promise.all(Object.entries(rec.attributes).filter(([k])=>['position','normal','aLightUV'].includes(k)).map(async([k,a])=>{const r=await fetch(new URL(a.file,base));if(!r.ok)throw Error('Missing corrected geometry '+a.file);let bytes=await r.arrayBuffer();if(a.encoding==='gzip'&&new Uint8Array(bytes)[0]===31)bytes=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(bytes.byteLength!==rec.vertices*a.size*4)throw Error('Corrected geometry size mismatch '+a.file);g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(bytes),a.size))}));g.computeBoundingBox();g.computeBoundingSphere();return g;}
 async function material(rec,departure=false){if(!proof&&!rec.light)throw Error('Corrected radiance missing: '+rec.id);const light=proof?new THREE.Texture():await new THREE.TextureLoader().loadAsync(new URL(rec.light,base).href);light.colorSpace=THREE.NoColorSpace;light.generateMipmaps=true;light.minFilter=THREE.LinearMipmapLinearFilter;light.magFilter=THREE.LinearFilter;light.wrapS=light.wrapT=THREE.ClampToEdgeWrapping;light.anisotropy=1;return new THREE.ShaderMaterial({name:'P1.5 / corrected physical radiance',vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,uniforms:{uRadiance:{value:light},uAtlasSize:{value:new THREE.Vector2(light.image?.width||1,light.image?.height||1)},uMaximumMip:{value:rec.sampling?.maxLevel??2},uProof:{value:proof?1:0},uNeck:{value:0},uCellPlane:{value:new THREE.Vector4(0,0,0,-1)},uCellPlane2:{value:new THREE.Vector4(0,0,0,-1)},uCellMinX:{value:-1e20},uDoorPlane:{value:new THREE.Vector4()},uDoorClip:{value:0}},userData:{family:'P1.5 physical radiance'}})}
 // Eight-pixel extended gutters support the trilinear footprint through mip 2.
 // Limit atlas LOD so minification cannot mix unrelated lighting charts.
 const radianceMaterials=new Map();for(const rec of meta.filter(r=>r.id!=='exit')){geometries[rec.id]=await geometry(rec);const key=rec.light||rec.id;if(!radianceMaterials.has(key))radianceMaterials.set(key,await material(rec));materials.set(rec.id,radianceMaterials.get(key));}
 function install(owner,id,name){const mesh=new THREE.Mesh(geometries[id],materials.get(id));mesh.name=name;owner.scene.add(mesh);owner.mesh=mesh;owner.collisionMeshes=[mesh];owner.id=name;owner.scene.updateMatrixWorld(true);surfaces.push({id,object:mesh,owner});return owner;}
 const hall=install(loop.assembly.rooms.find(r=>r.id==='2A'),'hall','2A'),stepped=install(loop.assembly.rooms.find(r=>r.id==='3B'),'stepped','3B'),departure=loop.assembly.rooms.find(r=>r.id==='tower');
 install(loop.tower,'tower','canonical-tower');install(departure,'departure','departure-tower');

 const approach={id:'tower-exit-approach',scene:new THREE.Scene(),matrix:hall.matrix,inverse:hall.inverse,camera:new THREE.PerspectiveCamera()};approach.mesh=new THREE.Mesh(hall.mesh.geometry,hall.mesh.material.clone());approach.scene.add(approach.mesh);{approach.mesh.material.uniforms.uNeck.value=1;hall.mesh.material.uniforms.uNeck.value=-1;}
 const exit=loop.assembly.rooms.find(r=>r.id==='exit');
 install(loop.range,'return','return-gallery');loop.range.matrix=room3Matrix.clone().multiply(offset.clone().invert());loop.range.inverse=loop.range.matrix.clone().invert();
 if(proof){for(const owner of[loop.tower,departure,hall,stepped,loop.range,exit]){owner.scene.add(new THREE.HemisphereLight(0xffffff,0x777777,.55));for(const[pow,p]of[[.95,[-20,90,-20]],[.35,[80,70,60]]]){const l=new THREE.DirectionalLight(0xffffff,pow);l.position.fromArray(p);owner.scene.add(l)}}}
 let renderPhase=0;
 const renderer=loop.renderer,camera=loop.camera,sourceCamera=new THREE.PerspectiveCamera(),towerCamera=new THREE.PerspectiveCamera(),rangeCamera=new THREE.PerspectiveCamera(),apertureCamera=new THREE.PerspectiveCamera();
 const sourceOff=path.PATH_INFO.nodes[6].time,destinationOn=path.OUTBOUND_DURATION;
 // Ordinary doorway visibility, with no coordinate remapping. These apertures
 // never write colour or depth. The physical masonry supplies the visible edge.
 // They prevent a previous room's untravelled ranges leaking into the next room.
 function aperture(points,matrix){
  const world=points.map(p=>new THREE.Vector3(...p).applyMatrix4(matrix));
  const g=new THREE.BufferGeometry(),positions=new Float32Array((points.length+8)*9);
  g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('aCorner',new THREE.Float32BufferAttribute(Array.from({length:positions.length/3},(_,i)=>i),1));const projected=Array.from({length:positions.length/3},()=>new THREE.Vector3());
  const m=new THREE.ShaderMaterial({uniforms:{uProjected:{value:projected}},vertexShader:`attribute float aCorner;uniform vec3 uProjected[${projected.length}];void main(){gl_Position=vec4(uProjected[int(aCorner)].xy,0.,1.);}`,fragmentShader:'void main(){gl_FragColor=vec4(0.);}',side:THREE.DoubleSide,colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilFail:THREE.KeepStencilOp,stencilZFail:THREE.KeepStencilOp,stencilZPass:THREE.ReplaceStencilOp});
  m.name='Non-colour doorway visibility';
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;
  // Project relative to the eye in double precision before sending the small
  // clipped polygon to the GPU. World-coordinate float subtraction lost the
  // aperture at the exact crossing, especially when looking sideways/back.
  mesh.onBeforeRender=(_r,_s,c)=>{
   const inverse=c.quaternion.clone().invert(),e=c.projectionMatrix.elements;
   // At the exact crossing the aperture plane passes through the eye and
   // its projected polygon has zero area. Evaluate its one-sided limit for
   // the active room cell; the real camera and scene state remain untouched.
   const eye=c.position.clone(),plane=scene.userData.doorPlane,distance=plane.distanceToPoint(eye);
   if(Math.abs(distance)<1e-7){const after=renderPhase>=scene.userData.crossingTime,side=Number.isFinite(scene.userData.crossingTime)?(after?1:-1)*scene.userData.afterSide:(Math.sign(distance)||1);eye.addScaledVector(plane.normal,side*1e-7-distance);}
   let polygon=world.map(p=>{const v=p.clone().sub(eye).applyQuaternion(inverse);return[e[0]*v.x,e[5]*v.y,-v.z];});
   for(const distance of[p=>p[2]-1e-10,p=>p[0]+p[2],p=>p[2]-p[0],p=>p[1]+p[2],p=>p[2]-p[1]]){
    const next=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=distance(a),db=distance(b);if(da>=0)next.push(a);if((da>=0)!==(db>=0)){const t=da/(da-db);next.push(a.map((v,k)=>v+t*(b[k]-v)));}}polygon=next;
   }
   for(const p of projected)p.set(0,0,0);let count=0;for(let i=1;i<polygon.length-1;i++)for(const p of[polygon[0],polygon[i],polygon[i+1]])projected[count++].set(p[0]/p[2],p[1]/p[2],0);m.uniformsNeedUpdate=true;
  };
  const scene=new THREE.Scene();scene.add(mesh);scene.userData.doorPlane=new THREE.Plane().setFromCoplanarPoints(...world.slice(0,3));return scene;
 }
 const angle=100*Math.PI/180,ca=Math.cos(angle),sa=Math.sin(angle),doorPoint=(u,y)=>[u*ca+55.702*sa,y,-u*sa+55.702*ca];
 const towerDoor=aperture([doorPoint(-9.143,-9.002),doorPoint(9.143,-9.002),doorPoint(9.143,10.002),doorPoint(-9.143,10.002)],departure.matrix);
 const hallOpening=[[259.5,144,-1.05],[266.5,144,-1.05],...Array.from({length:65},(_,i)=>[263+3.5*Math.cos(i*Math.PI/64),149.5+3.5*Math.sin(i*Math.PI/64),-1.05])];
 const hallDoor=aperture(hallOpening,stepped.matrix);
 const towerPlane=new THREE.Vector4(sa,0,ca,-55.702),hallBoundary=new THREE.Plane(new THREE.Vector3(0,0,1),1.05).applyMatrix4(stepped.matrix).applyMatrix4(hall.inverse),hallPlane=new THREE.Vector4(...hallBoundary.normal.toArray(),hallBoundary.constant);
 const returnOpening=[[162.5,144,-1.05],[170.5,144,-1.05],...Array.from({length:65},(_,i)=>[166.5+4*Math.cos(i*Math.PI/64),148+4*Math.sin(i*Math.PI/64),-1.05])],returnDoor=aperture(returnOpening,stepped.matrix),returnPlane=new THREE.Vector4(0,0,-1,-1.05);
 function crossing(lo,hi,test){const c=new THREE.PerspectiveCamera();for(let i=0;i<50;i++){const t=(lo+hi)/2;path.loopAt(t,c);if(test(c.position))hi=t;else lo=t;}return(hi+lo)/2;}
 const towerExitTime=crossing(95,101,p=>p.clone().applyMatrix4(departure.inverse).dot(new THREE.Vector3(sa,0,ca))>55.702),hallEntryTime=crossing(250,260,p=>p.clone().applyMatrix4(stepped.inverse).z> -1.05),returnEntryTime=crossing(423,439,p=>p.clone().applyMatrix4(stepped.inverse).z< -1.05);
 for(const[door,time,afterSide]of[[towerDoor,towerExitTime,1],[hallDoor,hallEntryTime,1],[returnDoor,returnEntryTime,-1]])Object.assign(door.userData,{crossingTime:time,afterSide});
 // Shared doorway planes assign adjoining surfaces to one physical cell.
 // This prevents two independently lit floor faces competing at the opening.
 {loop.tower.mesh.material.uniforms.uCellPlane.value.copy(towerPlane);loop.tower.mesh.material.uniforms.uCellPlane2.value.set(0,0,1,-55.7);hall.mesh.material.uniforms.uCellPlane.value.copy(hallPlane);stepped.mesh.material.uniforms.uCellPlane.value.set(0,0,-1,-1.05);}
 // The outward face of the shared masonry wall belongs to both adjacent
 // rooms. Retain that physical face when looking back from the Return; an
 // aperture mask alone would remove the wall outside the doorway.
 const facadeGeometry=new THREE.BufferGeometry(),stepGeometry=stepped.mesh.geometry,indices=[];
 for(let i=0;i<stepGeometry.attributes.position.count;i+=3){let on=true;for(let j=0;j<3;j++)on&&=Math.abs(stepGeometry.attributes.position.getZ(i+j)+1.05)<1e-5;if(on)indices.push(i,i+1,i+2);}
 for(const[name,attribute]of Object.entries(stepGeometry.attributes)){const values=new Float32Array(indices.length*attribute.itemSize);indices.forEach((id,i)=>values.set(attribute.array.subarray(id*attribute.itemSize,(id+1)*attribute.itemSize),i*attribute.itemSize));facadeGeometry.setAttribute(name,new THREE.BufferAttribute(values,attribute.itemSize));}
 facadeGeometry.computeBoundingSphere();const returnFacade={id:'shared-step-return-wall',matrix:stepped.matrix,inverse:stepped.inverse,camera:new THREE.PerspectiveCamera(),scene:new THREE.Scene()};returnFacade.mesh=new THREE.Mesh(facadeGeometry,stepped.mesh.material.clone());returnFacade.scene.add(returnFacade.mesh);
 loop.visibilityApertures=[towerDoor,hallDoor,returnDoor];
 function projection(c,w,h,far){c.fov=61;c.aspect=w/h;c.near=.14;c.far=far;c.updateProjectionMatrix();}
 function local(room,world,w,h,far){projection(room.camera,w,h,far);room.inverse.clone().multiply(world.matrixWorld).decompose(room.camera.position,room.camera.quaternion,room.camera.scale);room.camera.updateMatrixWorld(true);return room.camera;}
 const draw=(room,c)=>{if(room.mesh.material.isShaderMaterial)room.mesh.material.uniformsNeedUpdate=true;if(inspect)loop.remediationViews.push({owner:room,camera:c.clone()});renderer.render(room.scene,c);};
 function throughDoor(room,doors,c,plane,world=camera){apertureCamera.copy(world);apertureCamera.near=1e-6;apertureCamera.updateProjectionMatrix();renderer.clearStencil();doors.forEach((door,i)=>{const m=door.children[0].material;m.stencilFunc=i?THREE.EqualStencilFunc:THREE.AlwaysStencilFunc;m.stencilRef=i||1;m.stencilZPass=i?THREE.IncrementStencilOp:THREE.ReplaceStencilOp;renderer.render(door,apertureCamera);});const material=room.mesh.material;material.stencilWrite=doors.length>0;material.stencilRef=doors.length;material.stencilFunc=THREE.EqualStencilFunc;material.stencilFail=material.stencilZFail=material.stencilZPass=THREE.KeepStencilOp;if(material.uniforms?.uDoorClip){material.uniforms.uDoorClip.value=room===departure?1:0;material.uniforms.uDoorPlane.value.copy(plane);}try{draw(room,c);}finally{material.stencilWrite=false;if(material.uniforms?.uDoorClip)material.uniforms.uDoorClip.value=0;}}
 const neutralPlane=new THREE.Vector4(0,0,0,-1);
 const joinDoor=aperture([[-3.5,17,55.7],[3.5,17,55.7],[3.5,25.8,55.7],[-3.5,25.8,55.7]],new THREE.Matrix4());
 function show(room,c,doors,world){if(doors.length)throughDoor(room,doors,c,neutralPlane,world);else draw(room,c);}
 function rangeFromTower(c,w,h,far,doors=[]){projection(rangeCamera,w,h,far);offset.clone().multiply(path.TOWER_TO_RETURN).multiply(c.matrixWorld).decompose(rangeCamera.position,rangeCamera.quaternion,rangeCamera.scale);rangeCamera.updateMatrixWorld(true);show(loop.range,rangeCamera,doors,c);show(returnFacade,rangeCamera,doors,c);}
 function towerContext(c,w,h,far,prefix=[]){
  show(loop.tower,c,prefix,c);
  show(approach,local(approach,c,w,h,far),prefix,c);
  show(hall,local(hall,c,w,h,far),[...prefix,towerDoor],c);
  show(stepped,local(stepped,c,w,h,far),[...prefix,towerDoor,hallDoor],c);
 }
 loop.renderAt=(t,w=1920,h=1080,debug={})=>{const phase=path.normalizeTime(t),far=phase<=60?270:phase<68?270+630*THREE.MathUtils.smoothstep(phase,60,68):phase>=path.DURATION-40?900-630*THREE.MathUtils.smoothstep(phase,path.DURATION-40,path.DURATION-28):900;
  renderPhase=phase;if(inspect)loop.remediationViews=[];renderer.setSize(w,h,false);renderer.setClearColor(new THREE.Color(.895,.895,.895));renderer.clear(true,true,true);projection(camera,w,h,far);path.loopAt(t,camera);
  if(phase<towerExitTime){towerContext(camera,w,h,far);rangeFromTower(camera,w,h,far);}
  else if(phase<sourceOff){
   const inStepped=phase>=hallEntryTime,inReturn=phase>=returnEntryTime,back=[towerDoor,...(inStepped?[hallDoor]:[]),...(inReturn?[returnDoor]:[])];
   show(departure,local(departure,camera,w,h,far),back,camera);
   show(approach,local(approach,camera,w,h,far),back,camera);
   rangeFromTower(camera,w,h,far,back);
   show(hall,local(hall,camera,w,h,far),inStepped?[hallDoor,...(inReturn?[returnDoor]:[])]:[],camera);
   show(stepped,local(stepped,camera,w,h,far),inReturn?[returnDoor]:!inStepped?[hallDoor]:[],camera);
  }
  if(phase>=260){
   if(phase>=returnEntryTime)draw(returnFacade,local(returnFacade,camera,w,h,far));
   show(loop.range,local(loop.range,camera,w,h,far),phase<returnEntryTime?[...(phase<hallEntryTime?[hallDoor]:[]),returnDoor]:[],camera);
   if(phase>=path.OUTBOUND_DURATION){
    projection(towerCamera,w,h,far);path.towerView(t,towerCamera);
    towerContext(towerCamera,w,h,far,towerCamera.position.z>55.7?[joinDoor]:[]);
   }
  }
  return renderer.domElement;
 };
 loop.info={...path.PATH_INFO,sourceOff,destinationOn};loop.remediation={proof,sourceOff,destinationOn,towerExitTime,hallEntryTime,returnEntryTime,nonColourDoorwayApertures:3,seamApertures:1,sharedOverlap:'Complete corrected Tower and return gallery in the same fixed mapping before and after T',path};loop.materialInventory={architecturalAssignments:surfaces.map(s=>({id:s.id,owner:s.owner.id,vertices:s.object.geometry.attributes.position.count})),legacyAssignments:0,portalColourAssignments:0};
 loop.pose=t=>{const phase=path.loopAt(t,camera);return{phase,position:camera.position.toArray(),quaternion:camera.quaternion.toArray()}};
 return{owners,surfaces,contours:[],physical:surfaces.map(s=>({...s,physical:'corrected physical radiance'})),ownerId:o=>o.id};
}
