// Candidate media only. Exact offline frame times; live adaptive state is unused.
const fs=require('fs'),{spawn}=require('child_process');
const {chromium}=require('../../tower-architecture-study/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal']});
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}});
  await page.goto('http://127.0.0.1:4318/tower-architecture-study/study/integration/?remediation&baked');
  await page.waitForFunction(()=>window.integration?.info().ready,{},{timeout:180000});
  const output='work/visual-remediation/final-passage-30s.mp4';
  const ff=spawn('/opt/homebrew/bin/ffmpeg',['-y','-f','image2pipe','-vcodec','png','-framerate','24','-i','pipe:0','-an','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart','-frames:v','720',output],{stdio:['pipe','ignore','pipe']});
  let log='';ff.stderr.on('data',b=>log+=b);let pipeError=null;ff.stdin.on('error',e=>pipeError=e);
  const done=new Promise((resolve,reject)=>{ff.on('error',reject);ff.on('exit',c=>c?reject(Error(log)):resolve())});
  for(let i=0;i<720;i++){
   const data=await page.evaluate(t=>integration.frame(t,1),i/24);
   if(pipeError)throw pipeError;
   if(!ff.stdin.write(Buffer.from(data.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r));
   if(i%120===0)console.log('FALLBACK FILM',i,720);
  }
  ff.stdin.end();await done;
  fs.writeFileSync('work/visual-remediation/fallback-film.json',JSON.stringify({output,frames:720,fps:24,seconds:30,sourceRange:[0,30],resolution:[1920,1080],quality:1,lighting:'DRAMATIC DIRECTIONAL',method:'Canonical t=frame/24; explicit output resolution independent of live adaptive quality.'},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
