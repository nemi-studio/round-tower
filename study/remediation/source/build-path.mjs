import {build}from'../../tower-architecture-study/node_modules/esbuild/lib/main.js';import fs from'node:fs';import path from'node:path';import{createRequire}from'module';
import {PerspectiveCamera}from'../../tower-architecture-study/artwork/round-tower/dist/vendor/three.module.js';
await build({entryPoints:['tower-architecture-study/study/remediation/path.js'],outfile:'work/visual-remediation/path.cjs',platform:'node',format:'cjs',bundle:true,alias:{three:path.resolve('tower-architecture-study/artwork/round-tower/dist/vendor/three.module.js')}});
const p=createRequire(import.meta.url)('./path.cjs'),points=[];for(let d=0;d<=p.PREFIX_DISTANCE;d+=.2){const s=p.sampleReturnDistance(d);points.push({d,p:s.position.toArray()})}
const c=new PerspectiveCamera(),overlapPoints=[];for(let i=0;i<=120;i++){const time=p.MATCHED_START+i/10;p.sourcePose(time,c);overlapPoints.push({time,p:c.position.toArray()})}
fs.writeFileSync('work/visual-remediation/new-path.json',JSON.stringify({...p.PATH_INFO,points,overlapPoints},null,2));
