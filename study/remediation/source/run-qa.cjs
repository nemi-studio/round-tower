const fs=require('fs'),path=require('path'),crypto=require('crypto'),{spawn}=require('child_process');
const W='work/visual-remediation',job=process.argv[2],args=process.argv.slice(3);
const files={
 'qa.cjs':['qa.json','numerical.json'],
 'capture.cjs':['after/capture.json'],
 'switch-check.cjs':['switch-check.json'],
 'motion-metrics.cjs':['motion-metrics.json'],
 'backface-check.cjs':['backface-check.json'],
 'performance.cjs':['performance.json','adaptive-monitor.json'],
 'identity.cjs':[process.env.REVIEW_BASE?'identity-hosted.json':'identity.json'],
 'ambient-qa.cjs':['ambient-'+(process.env.AMBIENT_BASE?'hosted-':'')+(args.includes('--webkit')?'webkit':'chrome')+'-qa.json']
}[job];
if(!files)throw Error('Unknown final QA job '+job);
const lock='tower-architecture-study/study/remediation/REMEDIATION-LOCK.json';
const build=crypto.createHash('sha256').update(fs.readFileSync(lock)).digest('hex');
const started=Date.now();
const child=spawn(process.execPath,[path.join(W,job),...args],{stdio:'inherit',env:process.env});
child.on('exit',code=>{
 if(code){process.exitCode=code;return;}
 for(const name of files){
  const file=path.join(W,name);if(fs.statSync(file).mtimeMs<started-1000)throw Error('Stale QA result '+name);
  let data=JSON.parse(fs.readFileSync(file));
  const metadata={lockSha256:build,lighting:'DRAMATIC DIRECTIONAL',completedAt:new Date().toISOString()};
  if(Array.isArray(data))data={rows:data,_build:metadata};else data._build=metadata;
  fs.writeFileSync(file,JSON.stringify(data,null,2));
  if(name==='qa.json'&&(!data.runs.every(r=>!r.failures.length&&r.boundaryEqual)||data.samples.failures.length||data.samples.legacy.length||!data.quality.sameState||!data.quality.restoredPixels||data.seam.duplicateAdjacent.length||data.errors.length))throw Error('Determinism/render-state QA failed');
  if(name==='switch-check.json'&&data.rows.some(r=>r.meanDifference>.25))throw Error('Doorway visibility discontinuity');
  if(name==='motion-metrics.json'&&data.out.some(r=>r.max>2&&r.max/Math.max(r.median,.001)>20))throw Error('Single-frame motion discontinuity');
  if(name==='numerical.json'&&!data.exactStateEqual)throw Error('Boundary state differs');
 }
 console.log('STAMPED_FINAL_QA',job,build.slice(0,12));
});
