import {Quaternion,Euler,MathUtils} from 'three';

// The original Tower look gesture and smoothing, applied as a local rotation
// at each draw. Room/seam cameras receive the same offset, and their canonical
// transforms are restored immediately. Position and route state never change.
export function installLook(renderer,canvas){
 let yaw=0,pitch=0,desiredYaw=0,desiredPitch=0,down=false,lastX=0,lastY=0;
 const offset=new Quaternion(),saved=new Quaternion(),euler=new Euler(0,0,0,'YXZ');
 const original=renderer.render;
 renderer.render=function(scene,camera){
  if(!camera.isPerspectiveCamera||(yaw===0&&pitch===0))return original.call(this,scene,camera);
  saved.copy(camera.quaternion);camera.quaternion.multiply(offset);camera.updateMatrixWorld(true);
  try{return original.call(this,scene,camera);}finally{camera.quaternion.copy(saved);camera.updateMatrixWorld(true);}
 };
 const controller=new AbortController(),options={signal:controller.signal};
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Round Tower. Drag or use arrow keys to look. Escape to leave.');
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;down=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});},options);
 canvas.addEventListener('pointermove',e=>{if(!down)return;desiredYaw-=(e.clientX-lastX)*.003;desiredPitch=MathUtils.clamp(desiredPitch-(e.clientY-lastY)*.003,-1.25,1.25);lastX=e.clientX;lastY=e.clientY;},options);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>down=false,options);
 canvas.addEventListener('wheel',e=>{e.preventDefault();desiredYaw-=e.deltaX*.0018;desiredPitch=MathUtils.clamp(desiredPitch-e.deltaY*.0018,-1.25,1.25);},{...options,passive:false});
 canvas.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();desiredYaw+=(e.key==='ArrowLeft'?.08:e.key==='ArrowRight'?-.08:0);
  desiredPitch=MathUtils.clamp(desiredPitch+(e.key==='ArrowUp'?.08:e.key==='ArrowDown'?-.08:0),-1.25,1.25);
 },options);
 return {
  advance(dt){const blend=1-Math.exp(-dt*12);yaw+=(desiredYaw-yaw)*blend;pitch+=(desiredPitch-pitch)*blend;offset.setFromEuler(euler.set(pitch,yaw,0,'YXZ'));},
  reset(){yaw=pitch=desiredYaw=desiredPitch=0;down=false;offset.identity();},
  dispose(){controller.abort();renderer.render=original;}
 };
}
