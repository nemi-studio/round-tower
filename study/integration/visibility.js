import * as THREE from 'three';
// The two existing architectural boundaries delimit their scene charts in
// space. Neither clipping plane depends on elapsed time or visitor look.
export function installVisibility(loop){
 const departure=loop.assembly.rooms.find(r=>r.id==='tower');
 const hall=loop.assembly.rooms.find(r=>r.id==='entry2'),stepped=loop.assembly.rooms.find(r=>r.id==='3B');
 // Front enclosure of the approved Long Hall: authored z=-.55, thickness 1.
 // Its Tower-facing surface is the existing opaque threshold, not a new join.
 const departurePlane=new THREE.Plane(new THREE.Vector3(0,0,-1),-1.05).applyMatrix4(hall.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(220,100,0)));
 const sidePlane=new THREE.Plane(new THREE.Vector3(1,0,0),-60.6).applyMatrix4(stepped.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(220,100,0)));
 const portal=loop.portalScene.children.find(o=>o.isMesh),g=portal.geometry;
 const aperturePlane=new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3().fromBufferAttribute(g.attributes.normal,0),new THREE.Vector3().fromBufferAttribute(g.attributes.position,0));
 function clipMaterial(material,plane,active,side=null){
  material.uniforms.uAperturePlane={value:new THREE.Vector4(...plane.normal.toArray(),plane.constant)};
  material.uniforms.uApertureActive={value:active};
  material.uniforms.uHallSide={value:side?new THREE.Vector4(...side.normal.toArray(),side.constant):new THREE.Vector4(0,0,0,1)};
  material.fragmentShader='uniform vec4 uAperturePlane,uHallSide;uniform float uApertureActive;\n'+material.fragmentShader.replace('void main(){','void main(){if(uApertureActive>.5&&(dot(vec4(vWorld,1.),uAperturePlane)<0.||dot(vec4(vWorld,1.),uHallSide)<0.))discard;');
  material.needsUpdate=true;
 }
 // The departure chart remains available when looking back. Only portions
 // beyond the existing hall enclosure are excluded, including chamber backs
 // that previously intersected later rooms.
 clipMaterial(departure.mesh.material,departurePlane,1,sidePlane);
 const dm=departure.mesh.material;
 const m=loop.tower.mesh.material;clipMaterial(m,aperturePlane,0);
 loop.tower.mesh.onBeforeRender=()=>{m.uniforms.uApertureActive.value=m.stencilWrite?1:0;m.uniformsNeedUpdate=true;};
 loop.visibilityCorrection={departureSidePlane:dm.uniforms.uHallSide.value.toArray(),departureClipPlane:departure.mesh.material.uniforms.uAperturePlane.value.toArray(),aperturePlane:m.uniforms.uAperturePlane.value.toArray(),joinCount:1,timeDependentVisibility:false};
 return()=>{loop.tower.mesh.onBeforeRender=()=>{};};
}
