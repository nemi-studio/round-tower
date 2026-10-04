// Final Stage 2 renderer: the locked craft scene plus the selected B materials.
// Geometry, camera route, contours, timing and the single seam are imported as-is.
await import('../stage2-craft/craft.js');
const {parityMaterial}=await import('../stage2-tone-parity/material.js');
const materialMap=new Map(),bindings=[];
const owners=loop.assembly.rooms.filter(r=>['2A','entry2','join','3B','entry3','approach'].includes(r.id)).concat([loop.opened,loop.range,loop.walk,loop.early]);
for(const owner of owners){
 const role=[loop.range,loop.walk].includes(owner)?'return':['3B','entry3'].includes(owner.id)||owner===loop.opened?'3B':'2A';
 owner.scene.traverse(object=>{
  if(!object.isMesh||!object.material?.fragmentShader?.includes('uniform float markDensity')||bindings.some(b=>b.object===object))return;
  const original=object.material;
  if(!materialMap.has(original))materialMap.set(original,parityMaterial(original,role,.75));
  const selected=materialMap.get(original);object.material=selected;
  bindings.push({object,original,selected,owner:owner.id||([loop.range,loop.walk].includes(owner)?'return':'connection'),role});
 });
}
// References support verification against the preserved craft baseline; there
// are no tone controls or alternate treatments in the final interface.
window.stage2Final={info:{treatment:'B — Medium Parity',strength:.75,duration:loop.info.duration,materialCount:materialMap.size,bindings:bindings.map(({owner,role})=>({owner,role})),tower:'unchanged',seam:'unchanged'},bindings,frame:(t,w=1920,h=1080)=>loop.frame(t,w,h)};
loop.renderAt(15);document.querySelector('#time').value=15;document.querySelector('#stamp').textContent='15.0 / '+loop.info.duration.toFixed(1)+' s';
