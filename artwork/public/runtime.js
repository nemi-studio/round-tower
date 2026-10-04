import {AdaptiveQuality,QUALITY_POLICY} from './quality.js';
import {RenderMeter} from './meter.js';

export async function createExperience({autoStart=true,diagnostics=false}={}){
 // These compatibility nodes serve the unchanged review modules only. They
 // never become public controls, and are removed before the first visible draw.
 const compatibility=document.createElement('div');compatibility.hidden=true;compatibility.inert=true;
 compatibility.innerHTML='<div id="review"><button id="play"></button><input id="time"><span id="stamp"></span></div>';
 document.body.append(compatibility);
 await import('../stage2-final/renderer.js');compatibility.remove();
 const scene=window.loop,renderer=scene.renderer,canvas=renderer.domElement;
 canvas.id='world';canvas.setAttribute('aria-label','An engraved architectural descent');
 document.querySelector('#experience').prepend(canvas);
 const originalSize=renderer.setSize.bind(renderer),originalFrame=scene.frame.bind(scene),draw=scene.renderAt.bind(scene);
 const quality=new AdaptiveQuality(),records=[],gpuRecords=[],presentations=[];
 let liveSizing=false,exportBusy=false,playing=false,raf=0,time=0,epoch=null,origin=0,generation=0,lastRAF=null,lastViewport='';
 const display=()=>({width:Math.max(1,Math.round(innerWidth)),height:Math.max(1,Math.round(innerHeight))});
 const buffer=({width,height}=display())=>({width:Math.max(1,Math.round(width*quality.scale)),height:Math.max(1,Math.round(height*quality.scale))});
 // renderAt still receives the unchanged display aspect and contour viewport.
 // Rounding a small buffer must never perturb the projection matrix.
 renderer.setSize=function(width,height,updateStyle){if(liveSizing){const size=buffer({width,height});return originalSize(size.width,size.height,false);}return originalSize(width,height,updateStyle);};
 function renderLive(t){const size=display();liveSizing=true;try{draw(t,size.width,size.height);}finally{liveSizing=false;}time=t;return canvas;}
 function retain(list,value){if(diagnostics){list.push(value);if(list.length>6000)list.shift();}}
 const meter=new RenderMeter(renderer.getContext(),sample=>{
  retain(gpuRecords,sample);
  if(sample.needsFallback&&sample.generation===generation&&!exportBusy&&playing&&quality.phase==='monitoring')quality.record(sample.submitMs+sample.gpuMs,performance.now(),sample.sceneTime);
 });
 function reset(reason,short=false){generation++;meter.clear();quality.reset(reason,short);lastRAF=null;}
 function tick(now){raf=0;if(!playing||exportBusy||document.hidden)return;
  const size=display(),key=size.width+'x'+size.height;if(key!==lastViewport){lastViewport=key;reset('viewport change');}
  if(epoch===null)epoch=now;
  const t=origin+(now-epoch)/1000,interval=lastRAF===null?null:now-lastRAF;lastRAF=now;
  const sampling=quality.shouldSample(now),scale=quality.scale;
  const probe=sampling?meter.begin({at:now,sceneTime:t,scale,viewport:size,buffer:buffer(size),generation,frameIntervalMs:interval}):null;
  renderLive(t);
  if(probe){const sample=meter.end(probe);retain(records,sample);if(sample.completedMs!==null)quality.record(sample.completedMs,now,t);}
  if(diagnostics&&presentations.length<12)presentations.push({time:t,scale,buffer:[canvas.width,canvas.height],projection:scene.camera.projectionMatrix.toArray()});
  raf=requestAnimationFrame(tick);
 }
 function pause(){playing=false;cancelAnimationFrame(raf);raf=0;reset('paused');}
 function resume(){if(playing||document.hidden)return;origin=time;epoch=null;playing=true;reset('resume');raf=requestAnimationFrame(tick);}
 async function withExport({type='Still',time:at,width,height},producer){
  if(!['Still','Plate','Structure','Film'].includes(type))throw Error('Unknown export type');
  if(!Number.isFinite(at)||![width,height].every(x=>Number.isInteger(x)&&x>0))throw Error('Exports require a time and explicit integer dimensions');
  if(exportBusy)throw Error('An export is already in progress');
  const saved=time,wasPlaying=playing;pause();exportBusy=true;
  try{
   draw(at,width,height);
   const context=Object.freeze({type,time:at,width,height,canvas,camera:scene.camera,scene,
    drawFrame(t){if(!Number.isFinite(t))throw Error('Invalid film time');return draw(t,width,height);},
    frame(t=at){return originalFrame(t,width,height);}});
   return await producer(context);
  }finally{exportBusy=false;renderLive(saved);reset('export finished');if(wasPlaying)resume();}
 }
 // Preserve the established offline frame API as well as the public shell's
 // export transaction. Explicit export dimensions never consult the live tier.
 scene.frame=function(t,width=1920,height=1080,debug={}){
  if(exportBusy)return originalFrame(t,width,height,debug);
  const saved=time;try{return originalFrame(t,width,height,debug);}finally{renderLive(saved);reset('frame export');}
 };
 let visibilityResume=false;
 document.addEventListener('visibilitychange',()=>{if(document.hidden){visibilityResume=playing;pause();}else if(visibilityResume)resume();});
 const experience={
  pause,resume,withExport,
  // A still is also the deterministic frame primitive for plate/film encoders.
  exportFrame(spec){return withExport(spec,context=>context.frame());},
  snapshot(){return {time,playing,scale:quality.scale,viewport:display(),buffer:[canvas.width,canvas.height],policy:QUALITY_POLICY,phase:quality.phase,changes:quality.changes.map(x=>({...x})),windows:quality.windows.map(x=>({...x})),records:[...records],gpuRecords:[...gpuRecords],disjointQueries:meter.disjointCount,presentations:[...presentations]};},
  // Explicit studio harness access, never connected to visitor controls.
  ...(diagnostics?{quality,renderLive,scene}:{}),
  dispose(){pause();meter.clear();scene.frame=originalFrame;renderer.setSize=originalSize;}
 };
 renderLive(0);document.documentElement.classList.add('ready');if(autoStart)resume();return experience;
}
