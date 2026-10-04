import * as THREE from 'three';
import {cameraAt} from '../round-tower/dist/architecture.js';

// J is a chart boundary, not the duration of the unbuilt complete loop.
// Negative time is the final approach; nonnegative time is canonical tower time.
export const APPROACH_SECONDS=12;
export const SPEED=Math.hypot(33.2*.020,.19);
export const SOURCE_J=new THREE.Vector3(-104,33.9,70);
export const YAW=Math.PI+.43;
const originCamera=new THREE.PerspectiveCamera(61,16/9,.14,270);
cameraAt(0,originCamera);
export const JOIN=new THREE.Matrix4().makeTranslation(...originCamera.position.toArray())
 .multiply(new THREE.Matrix4().makeRotationY(YAW))
 .multiply(new THREE.Matrix4().makeTranslation(-SOURCE_J.x,-SOURCE_J.y,-SOURCE_J.z));
export const INVERSE_JOIN=JOIN.clone().invert();
const turn=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),YAW);
const inverseTurn=turn.clone().invert();

export function canonicalPose(s,camera){
 // This same analytic law governs both sides. There is no interpolation reset.
 cameraAt(s===0?0:s,camera);
 return camera;
}
export function canonicalState(s,width=1920,height=1080){
 const camera=new THREE.PerspectiveCamera(61,width/height,.14,270);
 canonicalPose(s,camera);
 const a=.43+s*.020;
 return {
  phase:s===0?0:s,
  position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),
  velocity:[.664*Math.cos(a),-.19,-.664*Math.sin(a)],
  angularVelocity:[0,.020,0],fov:61,near:.14,far:270,aspect:width/height,
  viewport:[width,height],markCoordinates:'canonical object/world coordinates',
  marks:{markDensity:1,strokeWeight:1,maxInkDensity:.82,distanceRetention:1.55},
  randomSeed:null,temporalHistory:null,materialTime:null,
  visibleArchitecture:'frozen tower; source returns outside the boundary frustum',
  renderer:{pixelRatio:1,antialias:true,toneMapping:'NoToneMapping',output:'srgb'},
 };
}
export function sourceState(s){
 const state=canonicalState(s);
 const p=new THREE.Vector3(...state.position).applyMatrix4(INVERSE_JOIN);
 const q=inverseTurn.clone().multiply(new THREE.Quaternion(...state.quaternion));
 const v=new THREE.Vector3(...state.velocity).applyQuaternion(inverseTurn);
 return {position:p.toArray(),quaternion:q.toArray(),velocity:v.toArray(),angularVelocity:[0,.020,0]};
}
export function transportSource(state){
 return {
  position:new THREE.Vector3(...state.position).applyMatrix4(JOIN).toArray(),
  quaternion:turn.clone().multiply(new THREE.Quaternion(...state.quaternion)).toArray(),
  velocity:new THREE.Vector3(...state.velocity).applyQuaternion(turn).toArray(),
  angularVelocity:new THREE.Vector3(...state.angularVelocity).applyQuaternion(turn).toArray(),
 };
}
export function boundaryStates(width=1920,height=1080){
 // Full precision canonical assignment at the atlas boundary. It removes the
 // roundoff from chart transport, not any physical motion or elapsed time.
 return {incomingCanonical:canonicalState(0,width,height),outgoingCanonical:canonicalState(0,width,height),
  incomingSource:sourceState(0),rawTransport:transportSource(sourceState(0))};
}

export class SeamTraversal {
 constructor(s=-APPROACH_SECONDS){this.seek(s);}
 seek(s){this.relativeTime=s;this.chart=s<0?'return':'tower';return this.state();}
 advance(dt){return this.seek(this.relativeTime+dt);}
 state(){return {chart:this.chart,canonical:canonicalState(this.relativeTime),local:this.chart==='return'?sourceState(this.relativeTime):canonicalState(this.relativeTime)};}
}
