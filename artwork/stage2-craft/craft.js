await import('../stage2-route/loop.js');
const {hallCraft}=await import('./halls.js'),{returnCraft}=await import('./return.js');
const localProof=new URLSearchParams(location.search).has('local-proof'),layers=[];
function attach(layer,owner){owner.scene.add(layer.mesh,layer.contours);owner.scene.updateMatrixWorld(true);layer.objects=[layer.mesh,layer.contours];layer.matrix=owner.matrix;layer.inverse=owner.inverse;layers.push(layer);}
for(const key of['2A','3B']){const owner=loop.assembly.rooms.find(r=>r.id===key),layer=hallCraft(key,owner,{localProof});attach(layer,owner);if(key==='3B')for(const object of[layer.mesh,layer.contours]){const copy=object.clone();loop.opened.scene.add(copy);layer.objects.push(copy);}}
if(!localProof)attach(returnCraft(loop.range),loop.range);
window.craft={layers,info:layers.map(({key,stats})=>({key,...stats})),setVisible(v){for(const l of layers)for(const o of l.objects)o.visible=v;},frame(t,w=1920,h=1080,enabled=true){this.setVisible(enabled);return loop.frame(t,w,h);}};
const start=143.57720297943402;loop.renderAt(start);document.querySelector('#time').value=start;document.querySelector('#stamp').textContent=start.toFixed(1)+' / '+loop.info.duration.toFixed(1)+' s';
