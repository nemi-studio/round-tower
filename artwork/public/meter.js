// Five completed-frame probes per second. RAF cadence is diagnostic only.
// The sync readback includes browser/driver submission and GPU completion.
export class RenderMeter{
 constructor(gl,onGPU=()=>{}){this.gl=gl;this.timer=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.pixel=new Uint8Array(4);this.pending=[];this.onGPU=onGPU;this.serial=0;this.disjointCount=0;}
 poll(){const g=this.gl,e=this.timer;if(!e)return;if(g.getParameter(e.GPU_DISJOINT_EXT)){this.disjointCount++;this.clear();return;}for(let i=this.pending.length-1;i>=0;i--){const p=this.pending[i];if(g.getQueryParameter(p.query,g.QUERY_RESULT_AVAILABLE)){const ms=g.getQueryParameter(p.query,g.QUERY_RESULT)/1e6;g.deleteQuery(p.query);this.pending.splice(i,1);if(Number.isFinite(ms))this.onGPU({...p.meta,gpuMs:ms});}}}
 begin(meta){this.poll();const g=this.gl,e=this.timer;let query=null;if(e&&this.pending.length<8&&!g.isContextLost()){query=g.createQuery();g.beginQuery(e.TIME_ELAPSED_EXT,query);}return {query,meta:{...meta,id:++this.serial},start:performance.now()};}
 end(probe){const g=this.gl,submitMs=performance.now()-probe.start;if(probe.query)g.endQuery(this.timer.TIME_ELAPSED_EXT);let completedMs=null;try{if(!g.isContextLost()){g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,this.pixel);completedMs=performance.now()-probe.start;}}catch{/* GPU query remains available as a conservative fallback. */}
  if(probe.query)this.pending.push({query:probe.query,meta:{...probe.meta,submitMs,needsFallback:completedMs===null}});
  return {...probe.meta,submitMs,completedMs,method:completedMs===null?'unavailable until GPU query':'synchronous one-pixel completion readback'};
 }
 clear(){for(const p of this.pending)this.gl.deleteQuery(p.query);this.pending=[];}
}
