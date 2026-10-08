process.chdir(require('path').resolve(__dirname,'../../..'));
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),{chromium}=require('/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const W='work/tower-reality-round2',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=metal']});try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4318/tower-architecture-study/study/');await page.waitForFunction(()=>window.reality,{},{timeout:180000});
 const poses={};for(const t of [0,15,43])poses[t]=await page.evaluate(t=>reality.pose(t),t);
 for(const [view,t]of [['tower-1',15],['tower-2',43]]){const original=JSON.parse(fs.readFileSync(`work/rendering-language-lab/${view}-scene.json`)).camera;assert.deepEqual(poses[t],original,'Locked camera mismatch')}
 for(const id of ['CURRENT','REFINED']){
  const out=await page.evaluate(id=>reality.export(id),id);
  for(const[key,value]of Object.entries(out.geometry)){const data=Buffer.from(value,'base64'),file=`${id}-${key}.f32`;fs.writeFileSync(`${W}/${file}`,data);out.geometry[key]={file,sha256:hash(data)};if(id==='CURRENT'&&key==='positions')assert.equal(hash(data),hash(fs.readFileSync('work/rendering-language-lab/tower-1-0-sourcePositions.f32')),'Current geometry moved');}
  out.cameras=poses;fs.writeFileSync(`${W}/${id}-scene.json`,JSON.stringify(out,null,2));
  for(const t of [0,15,43])fs.writeFileSync(`${W}/${id}-${t}-VALUE.png`,Buffer.from((await page.evaluate(({id,t})=>reality.value(id,t),{id,t})).split(',')[1],'base64'));
  console.log('EXPORTED',id,out.stats.triangles);
 }
 const clearance=await page.evaluate(()=>reality.clearance());fs.writeFileSync(`${W}/clearance.json`,JSON.stringify(clearance,null,2));console.log('CLEARANCE',clearance.nearest,'VIOLATIONS',clearance.violations.length);assert.equal(errors.length,0,errors.join('\n'));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
