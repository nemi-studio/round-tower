import * as THREE from 'three';
import {makeArchitecture,cameraAt} from './architecture.js';
import {makeStage1Material} from '../artwork/round-tower/dist/stage1/material.js';
import {CONNECTIONS,GALLERY_GAPS} from './proposal.js';
import {LANDINGS} from './circulation.js';
const models={CURRENT:makeArchitecture(),REFINED:makeArchitecture({refined:true})};
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(1920,1080);document.body.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(61,16/9,.14,270);
for(const [id,model] of Object.entries(models)){
 model.contours.visible=false;model.scene.background=new THREE.Color(.895,.895,.895);
 const flag=new Float32Array(model.mesh.geometry.attributes.position.count);model.records.forEach(r=>{if(r.changed)flag.fill(1,r.start,r.start+r.count)});model.mesh.geometry.setAttribute('aRevised',new THREE.BufferAttribute(flag,1));
 const m=makeStage1Material(model.mesh.material);m.vertexShader='attribute float aRevised;varying float vRevised;\n'+m.vertexShader.replace('void main(){','void main(){vRevised=aRevised;');
 m.fragmentShader='varying float vRevised;\n'+m.fragmentShader.replace(' float ink=line(phases.x,duty,keep1,3.,markFootprints.x);',' float surfaceValue=value; float ink=line(phases.x,duty,keep1,3.,markFootprints.x);').replace('if(py>0. && px*px+py*py>49.){ink=illumination<.76?line(phases.x,.18,retention,3.,markFootprints.x):0.;}','if(py>0. && px*px+py*py>49.){surfaceValue=illumination<.76?.44:0.;ink=0.;}').replace('gl_FragColor=vec4(vec3(mix(.985,.055,clamp(ink,0.,1.))),1.);','gl_FragColor=vec4(vec3(vRevised>.5?0.:surfaceValue),1.);');
 model.mesh.material=m;
}
function encode(array){const a=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)}
function pose(t){cameraAt(t,camera);return{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),matrix:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),near:camera.near,far:camera.far,fov:camera.fov}}
window.reality={
 pose,
 value(id,t){pose(t);renderer.render(models[id].scene,camera);return renderer.domElement.toDataURL('image/png')},
 export(id){const m=models[id],g=m.mesh.geometry;return{geometry:{positions:encode(g.attributes.position.array),normals:encode(g.attributes.normal.array),form:encode(g.attributes.aForm.array),size:encode(g.attributes.aSize.array),changed:encode(g.attributes.aRevised.array)},records:m.records,flights:m.flights,stats:m.stats,connections:CONNECTIONS,landings:LANDINGS}},
 clearance(){
  // Only proposal interventions need this preliminary check. Exact point-to-
  // triangle distance, not a bounding-box clearance claim. Full promoted-world
  // checks remain a later gate, including reflected/seam instances.
  const m=models.REFINED,p=m.mesh.geometry.attributes.position,a=new THREE.Vector3(),b=a.clone(),c=a.clone(),closest=a.clone(),triangle=new THREE.Triangle();
  const triangles=[];for(const r of m.records)if(r.changed||r.part.startsWith('flight/')||(r.part.startsWith('drum/')&&GALLERY_GAPS.has(r.part.slice(5))))for(let i=r.start;i<r.start+r.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const box=new THREE.Box3().setFromPoints([a,b,c]);triangles.push({i,part:r.part,box})}
  let nearest={distance:1e9};const hits=[];
  for(let k=0;k<=720;k++){const t=-12+k*.1;cameraAt(t,camera);const pos=camera.position;
   for(const tri of triangles){if(tri.box.distanceToPoint(pos)>nearest.distance)continue;triangle.set(a.fromBufferAttribute(p,tri.i),b.fromBufferAttribute(p,tri.i+1),c.fromBufferAttribute(p,tri.i+2));triangle.closestPointToPoint(pos,closest);const d=pos.distanceTo(closest);if(d<nearest.distance)nearest={distance:d,time:t,part:tri.part,point:closest.toArray()};if(d<.65)hits.push({time:t,distance:d,part:tri.part});}
  }
  return{scope:'Added/revised Tower geometry against canonical incoming -12–0 s and Tower 0–60 s at 0.1 s spacing; .65-unit radial envelope. Preliminary plate-study guard only.',nearest,violations:hits,samples:721};
 }
};reality.value('REFINED',15);
