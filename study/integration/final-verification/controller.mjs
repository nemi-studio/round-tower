import assert from 'node:assert/strict';import fs from 'node:fs';
import {AdaptiveQuality,QUALITY_POLICY} from '../../tower-architecture-study/study/integration/quality.js';
const source=fs.readFileSync('tower-architecture-study/artwork/public/quality.js','utf8'),candidate=fs.readFileSync('tower-architecture-study/study/integration/quality.js','utf8');assert.equal(candidate.slice(candidate.indexOf('// Performance state')),source.replace('[1,.85,.70]','[1,.85,.80]'));
function run(cost,frames=7200){const q=new AdaptiveQuality();for(let i=0;i<frames;i++){const now=i*1000/60;if(q.shouldSample(now))q.record(cost(i),now,i/60);}return q;}
assert.equal(run(()=>8).scale,1);assert.equal(run(i=>i%600===0?40:8).scale,1);
const slow=run(()=>18);assert.deepEqual(slow.changes.map(x=>[x.from,x.to]),[[1,.85],[.85,.8]]);for(let i=7200;i<14400;i++){const n=i*1000/60;if(slow.shouldSample(n))slow.record(4,n,i/60);}assert.equal(slow.scale,.8);
const q=new AdaptiveQuality();for(let i=0;i<180;i++)assert.equal(q.shouldSample(i*1000/60),false);
const report={pass:true,policy:QUALITY_POLICY,checks:['Only tier floor differs from approved controller','Normal sustained cost retains 1.00','Isolated slow frames do not step down','Sustained high cost steps 1.00 -> 0.85 -> 0.80','Recovery never raises tier','Initial compilation/warm-up ignored'],changes:slow.changes,physicalDeviceQualification:false};fs.writeFileSync('work/p15-final/controller.json',JSON.stringify(report,null,2));console.log('Candidate controller checks pass');
