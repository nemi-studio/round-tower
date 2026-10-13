import fs from'node:fs';import path from'node:path';import{createHash}from'node:crypto';
const R='tower-architecture-study',W='work/visual-remediation',base='study/integration/assets/remediation',walk=p=>fs.readdirSync(path.join(R,p),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p+'/'+e.name):[p+'/'+e.name]);
const files=[...walk(base),'study/remediation/path.js','study/remediation/scene.js','src/artwork/locked.js','study/integration/quality.js','study/integration/antialias.js'];
const selection=JSON.parse(fs.readFileSync(W+'/lighting-choice.json'));
const bakes=Object.fromEntries(['tower','hall','stepped','return'].map(group=>{
 const file=W+'/light/'+group+'-light.json',record=JSON.parse(fs.readFileSync(file));
 if(record.lighting?.presetsSha256!==selection.presetsSha256||record.lighting?.selection!==selection.name)throw Error('Unselected or stale bake '+group);
 return[group,{metadataSha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),uvSha256:record.uvSha256,geometryHashes:record.geometryHashes}];
}));
const lock={status:'review candidate; production and Webflow unchanged',sourceBaseline:'3dfdd39',lighting:selection.name,lightingPresetsSha256:selection.presetsSha256,bakes,duration:JSON.parse(fs.readFileSync(W+'/new-path.json')).duration,sharedFactory:'src/artwork/locked.js',files:Object.fromEntries(files.sort().map(f=>[f,createHash('sha256').update(fs.readFileSync(path.join(R,f))).digest('hex')]))};
fs.writeFileSync(R+'/study/remediation/REMEDIATION-LOCK.json',JSON.stringify(lock,null,2));console.log('LOCK',files.length,selection.name);
