// Candidate-only floor. Trigger policy is identical to the approved controller.
// Performance state lives outside the deterministic scene. Only the drawing
// buffer scale is an output; no scene, camera or material is accepted here.
export const QUALITY_POLICY=Object.freeze({tiers:Object.freeze([1,.85,.80]),warmupMs:3000,warmupFrames:180,settleMs:1000,settleFrames:60,sampleEveryMs:200,windowMs:8000,minSamples:30,p95LimitMs:14,minimumSlowFraction:.20,consecutiveWindows:2});
export function statistics(values){const a=[...values].sort((x,y)=>x-y);return {samples:a.length,mean:a.reduce((s,x)=>s+x,0)/a.length,p95:a[Math.ceil(a.length*.95)-1],p99:a[Math.ceil(a.length*.99)-1],max:a.at(-1)};}
export class AdaptiveQuality{
 constructor(){this.index=0;this.changes=[];this.windows=[];this.reset('initial');}
 get scale(){return QUALITY_POLICY.tiers[this.index];}
 reset(reason='resume',short=false){this.phase='warmup';this.reason=reason;this.warmStart=null;this.warmFrames=0;this.warmMs=short?QUALITY_POLICY.settleMs:QUALITY_POLICY.warmupMs;this.minimumFrames=short?QUALITY_POLICY.settleFrames:QUALITY_POLICY.warmupFrames;this.samples=[];this.windowStart=null;this.lastSample=-Infinity;this.badWindows=0;}
 shouldSample(now){
  if(this.phase==='warmup'){if(this.warmStart===null)this.warmStart=now;this.warmFrames++;if(now-this.warmStart<this.warmMs||this.warmFrames<this.minimumFrames)return false;this.phase='monitoring';this.windowStart=now;}
  if(now-this.lastSample<QUALITY_POLICY.sampleEveryMs)return false;this.lastSample=now;return true;
 }
 record(cost,now,sceneTime){
  if(this.phase!=='monitoring'||!Number.isFinite(cost)||cost<0)return null;
  this.samples.push(cost);
  if(now-this.windowStart<QUALITY_POLICY.windowMs||this.samples.length<QUALITY_POLICY.minSamples)return null;
  const stats=statistics(this.samples),slowFraction=this.samples.filter(x=>x>=QUALITY_POLICY.p95LimitMs).length/this.samples.length;
  const bad=stats.p95>=QUALITY_POLICY.p95LimitMs&&slowFraction>=QUALITY_POLICY.minimumSlowFraction;
  this.badWindows=bad?this.badWindows+1:0;
  this.windows.push({start:this.windowStart,end:now,sceneTime,scale:this.scale,...stats,slowFraction,bad});if(this.windows.length>128)this.windows.shift();
  this.samples=[];this.windowStart=now;
  if(this.badWindows<QUALITY_POLICY.consecutiveWindows||this.index===QUALITY_POLICY.tiers.length-1)return null;
  const change={at:now,sceneTime,from:this.scale,to:QUALITY_POLICY.tiers[++this.index],p95:stats.p95,slowFraction,reason:'two sustained high-cost windows'};
  this.changes.push(change);this.reset('tier change',true);return change;
 }
}
