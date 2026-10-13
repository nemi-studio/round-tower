import fs from 'fs';import {createRequire}from'module';import * as T from '../../tower-architecture-study/artwork/round-tower/dist/vendor/three.module.js';const require=createRequire(import.meta.url),p=require('./path.cjs'),samples=[],c=new T.PerspectiveCamera();const meta=JSON.parse(fs.readFileSync('work/visual-remediation/geometry/scene.json')),sourceInverse=new T.Matrix4().fromArray(meta.find(m=>m.id==='stepped').matrix).invert();
for(let i=0;i<=Math.ceil(p.DURATION*120);i++){
 const t=Math.min(p.DURATION,i/120),phase=p.normalizeTime(t);p.loopAt(t,c);const world=c.position.toArray();
 p.sourcePose(t,c);const source=phase<=p.OUTBOUND_DURATION?new T.Vector3(...world).applyMatrix4(sourceInverse).sub(new T.Vector3(220,100,0)).toArray():c.position.toArray();p.towerView(t,c);const destination=c.position.toArray();
 const initialReturn=new T.Vector3(...world).applyMatrix4(p.TOWER_TO_RETURN).toArray();
 samples.push({t,phase,world,source,destination,initialReturn});
}fs.writeFileSync('work/visual-remediation/clearance-path.json',JSON.stringify({duration:p.DURATION,speed:p.SPEED,rate:120,samples}));
