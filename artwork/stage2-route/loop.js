import * as THREE from 'three';
import {makeAssembly,room3Matrix} from '../stage2-sequence/assembly.js';
import {makeArchitecture} from '../round-tower/dist/architecture.js';
import {makeStage1Material} from '../round-tower/dist/stage1/material.js';
import {offset} from '../stage2-sequence/locked-halls.js';
import {makeThreshold} from '../stage2-seam/threshold.js';
import {JOIN,INVERSE_JOIN} from '../stage2-seam/path.js';
import {makeReturnRange} from '../stage2-loop/return-range.js';
import {makeSharedStair} from '../stage2-loop/shared-stair.js';
import {makeGalleryConnection} from './gallery-connection.js';
import {loopAt,sourcePose,sourceChartPose,seamPose,normalizeTime,PATH_INFO,DURATION,OUTBOUND_DURATION,MATCHED_START,PLACEMENT,INVERSE_PLACEMENT,HANDOFF} from './path.js';

const canvas=document.createElement('canvas');document.body.prepend(canvas);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,stencil:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.autoClear=false;
const assembly=makeAssembly(),tower=makeArchitecture(),base=tower.mesh.material;tower.mesh.material=makeStage1Material(base);base.dispose();tower.scene.background=null;
const threshold=makeThreshold(),range=makeReturnRange();
const sharedStair=makeSharedStair(tower);sharedStair.matrix=room3Matrix.clone().multiply(PLACEMENT).multiply(INVERSE_JOIN);sharedStair.inverse=sharedStair.matrix.clone().invert();
range.matrix=room3Matrix.clone().multiply(PLACEMENT).multiply(new THREE.Matrix4().makeTranslation(-offset.x,-offset.y,-offset.z));range.inverse=range.matrix.clone().invert();range.camera=new THREE.PerspectiveCamera(61,16/9,.14,900);
const collar=range.collar;collar.matrix=range.matrix;collar.inverse=range.inverse;collar.camera=range.camera.clone();
const walk=range.walk;walk.matrix=range.matrix;walk.inverse=range.inverse;walk.camera=range.camera.clone();
const connection=makeGalleryConnection(assembly.rooms.find(r=>r.id==='3B')),opened=connection.opened,early=connection.crossing;
const camera=new THREE.PerspectiveCamera(61,16/9,.14,270),sourceCamera=camera.clone(),destinationCamera=camera.clone();
// A fixed, depth-tested opening looks into the same approved overlap chart.
// It reveals that chart through actual gaps in the return architecture, so
// there is no timed change of background behind a near pier.
const portalScene=new THREE.Scene(),portalGeometry=new THREE.PlaneGeometry(160,300);
portalGeometry.translate(-167,33.9,74);portalGeometry.applyMatrix4(JOIN);
portalScene.add(new THREE.Mesh(portalGeometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false,depthTest:true,stencilWrite:true,stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp})));
const clearScene=new THREE.Scene(),clearCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,2),clearMesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:new THREE.Color(.895,.895,.895),depthWrite:true,depthTest:true,depthFunc:THREE.AlwaysDepth,stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc}));clearMesh.position.z=-2;clearScene.add(clearMesh);
let time=OUTBOUND_DURATION,playing=false,last=0,w=1920,h=1080;
const DESTINATION_ON=OUTBOUND_DURATION,OLD_ROOMS_OFF=DURATION-12;
const CONNECTION_ON=OUTBOUND_DURATION+6.5,CROSSING_ON=OUTBOUND_DURATION+6.5,RANGE_ON=OUTBOUND_DURATION+6.5;
function projection(c,far){c.aspect=w/h;c.near=.14;c.far=far;c.updateProjectionMatrix();}
function draw(room,c){room.contours.material.uniforms.uViewport.value.set(w,h);for(const contour of room.extraContours||[])contour.material.uniforms.uViewport.value.set(w,h);renderer.render(room.scene,c);}
function renderAt(t,width=w,height=h,debug={}){
 time=t;w=width;h=height;const phase=normalizeTime(t);renderer.setSize(w,h,false);
 const far=phase<=60?270:phase<68?270+630*THREE.MathUtils.smoothstep(phase,60,68):phase>=DURATION-40?900-630*THREE.MathUtils.smoothstep(phase,DURATION-40,DURATION-28):900;
 projection(camera,far);loopAt(t,camera);renderer.setClearColor(new THREE.Color(.895,.895,.895));renderer.clear(true,true,true);
 const post=phase>OUTBOUND_DURATION||debug.post;
 if(phase<=60&&!debug.post){draw(tower,camera);}
 if((phase>60&&phase<OLD_ROOMS_OFF&&!debug.noOldRooms)||debug.oldRooms||debug.portal){
  const local2=camera.position.clone().applyMatrix4(assembly.rooms.find(r=>r.id==='2A').matrix.clone().invert());
  for(const original of assembly.rooms){const room=original.id==='3B'&&((post&&phase>CONNECTION_ON&&!debug.noOpening)||debug.opening)?opened:original;if((room.id==='3B'||room.id==='entry3')&&local2.x<=220&&!post)continue;
   projection(room.camera,far);room.inverse.clone().multiply(camera.matrixWorld).decompose(room.camera.position,room.camera.quaternion,room.camera.scale);room.camera.updateMatrixWorld(true);draw(room,room.camera);
  }
 }
 for(const room of [range,walk,early,collar]){const visible=(phase<DURATION-12||debug.portal)&&(room===collar||phase>(room===early?CROSSING_ON:RANGE_ON));const key=room===early?'early':room===range?'range':room===walk?'walk':'collar',forced=debug[key],hidden=debug['no'+key[0].toUpperCase()+key.slice(1)];if((post&&visible&&!hidden)||forced){projection(room.camera,far);room.inverse.clone().multiply(camera.matrixWorld).decompose(room.camera.position,room.camera.quaternion,room.camera.scale);room.camera.updateMatrixWorld(true);draw(room,room.camera);}}
 if(post||debug.destination){
  projection(destinationCamera,far);
  if(phase>=MATCHED_START)seamPose(phase-DURATION,destinationCamera);
  else {sourceChartPose(phase,sourceCamera);JOIN.clone().multiply(sourceCamera.matrixWorld).decompose(destinationCamera.position,destinationCamera.quaternion,destinationCamera.scale);destinationCamera.updateMatrixWorld(true);}
  const opening=(phase<DURATION-12||debug.portal)&&!debug.destination;
  if(opening){draw(sharedStair,destinationCamera);
   projection(threshold.camera,far);threshold.inverse.clone().multiply(destinationCamera.matrixWorld).decompose(threshold.camera.position,threshold.camera.quaternion,threshold.camera.scale);threshold.camera.updateMatrixWorld(true);threshold.contours.visible=false;draw(threshold,threshold.camera);threshold.contours.visible=true;
   if(!debug.noDestination){renderer.render(portalScene,destinationCamera);renderer.render(clearScene,clearCamera);for(const mat of [tower.mesh.material,tower.contours.material]){mat.stencilWrite=true;mat.stencilRef=1;mat.stencilFunc=THREE.EqualStencilFunc;}draw(tower,destinationCamera);for(const mat of [tower.mesh.material,tower.contours.material])mat.stencilWrite=false;renderer.state.buffers.stencil.setTest(false);}
   draw(threshold,threshold.camera);
  }else{draw(tower,destinationCamera);projection(threshold.camera,far);threshold.inverse.clone().multiply(destinationCamera.matrixWorld).decompose(threshold.camera.position,threshold.camera.quaternion,threshold.camera.scale);threshold.camera.updateMatrixWorld(true);draw(threshold,threshold.camera);}
 }
 return canvas;
}
function frame(t,width=1920,height=1080,debug={}){return renderAt(t,width,height,debug).toDataURL('image/png');}
window.loop={frame,renderAt,renderer,camera,range,walk,early,collar,assembly,tower,threshold,sharedStair,opened,info:{...PATH_INFO,destinationOn:DESTINATION_ON,oldRoomsOff:OLD_ROOMS_OFF,connectionOn:CONNECTION_ON,crossingOn:CROSSING_ON,rangeOn:RANGE_ON},
 pose(t){const phase=loopAt(t,camera);return{phase,position:camera.position.toArray(),quaternion:camera.quaternion.toArray()};},
 source(t){sourcePose(t,sourceCamera);return{position:sourceCamera.position.toArray(),quaternion:sourceCamera.quaternion.toArray()};},
 clearance(t){loopAt(t,camera);const floor=[],side=[];for(const room of [...assembly.rooms.map(r=>r.id==='3B'?opened:r),range,walk,early,collar,sharedStair]){const p=camera.position.clone().applyMatrix4(room.inverse);for(const mesh of room.collisionMeshes||[room.mesh]){const hits=new THREE.Raycaster(p,new THREE.Vector3(0,-1,0),0,10).intersectObject(mesh,false);if(hits.length)floor.push({id:room.id||'return',distance:hits[0].distance});for(let i=0;i<16;i++){const ray=new THREE.Raycaster(p,new THREE.Vector3(Math.cos(i*Math.PI/8),0,Math.sin(i*Math.PI/8)),0,.65),hit=ray.intersectObject(mesh,false);if(hit.length)side.push({id:room.id||'return',distance:hit[0].distance});}}}return{floor:floor.sort((a,b)=>a.distance-b.distance)[0],side:side.sort((a,b)=>a.distance-b.distance)[0]};}

};
const slider=document.querySelector('#time'),stamp=document.querySelector('#stamp');document.querySelector('#review').hidden=false;slider.max=DURATION;
function label(){slider.value=normalizeTime(time);stamp.textContent=normalizeTime(time).toFixed(1)+' / '+DURATION.toFixed(1)+' s';}
slider.oninput=()=>{playing=false;renderAt(Number(slider.value));label();};document.querySelector('#play').onclick=()=>playing=!playing;
function tick(now){const dt=last?Math.min(.1,(now-last)/1000):0;last=now;if(playing){renderAt(time+dt);label();}requestAnimationFrame(tick);}renderAt(time);label();requestAnimationFrame(tick);
