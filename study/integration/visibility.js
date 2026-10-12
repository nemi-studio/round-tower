import * as THREE from 'three';
// Visibility only: no architecture, route, projection, light or join transform
// changes. The departure chart has left the view before the 2A threshold.
const LONG_HALL_THRESHOLD=108.15806215300583;
export function installVisibility(loop){
 const departure=loop.assembly.rooms.find(r=>r.id==='tower');
 const portal=loop.portalScene.children.find(o=>o.isMesh),g=portal.geometry;
 const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3().fromBufferAttribute(g.attributes.normal,0),new THREE.Vector3().fromBufferAttribute(g.attributes.position,0));
 const m=loop.tower.mesh.material;m.uniforms.uAperturePlane={value:new THREE.Vector4(...plane.normal.toArray(),plane.constant)};m.uniforms.uApertureActive={value:0};
 m.fragmentShader='uniform vec4 uAperturePlane;uniform float uApertureActive;\n'+m.fragmentShader.replace('void main(){','void main(){if(uApertureActive>.5&&dot(vec4(vWorld,1.),uAperturePlane)<0.)discard;');m.needsUpdate=true;
 // The existing stencil draw alone selects this clip. Canonical Tower frames
 // and the matched final approach retain their original material computation.
 loop.tower.mesh.onBeforeRender=()=>{m.uniforms.uApertureActive.value=m.stencilWrite?1:0;m.uniformsNeedUpdate=true;};
 const render=loop.renderer.render.bind(loop.renderer),at=loop.renderAt;let phase=0;
 loop.renderer.render=(scene,camera)=>{if(scene===departure.scene&&phase>=LONG_HALL_THRESHOLD)return;return render(scene,camera);};
 loop.renderAt=function(t,...args){phase=t>=0&&t<loop.info.duration?t:((t%loop.info.duration)+loop.info.duration)%loop.info.duration;return at.call(this,t,...args);};
 loop.visibilityCorrection={departureEnds:LONG_HALL_THRESHOLD,aperturePlane:m.uniforms.uAperturePlane.value.toArray(),joinCount:1};
 return()=>{loop.renderAt=at;loop.renderer.render=render;loop.tower.mesh.onBeforeRender=()=>{};};
}
