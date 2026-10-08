process.chdir(require('path').resolve(__dirname,'../../..'));
const fs=require('fs'),sharp=require('/Users/calvinhayes/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const W='work/tower-reality-round2',O='outputs/tower-reality-round2',preview=process.argv.includes('--preview');
(async()=>{for(const id of ['CURRENT','REFINED'])for(const t of [15,43,0]){
 const input=`${W}/${id}-${t}-${preview?'preview':'physical'}.png`;if(!fs.existsSync(input))continue;
 const p=await sharp(input).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true}),w=p.info.width,h=p.info.height;
 const v=await sharp(`${W}/${id}-${t}-VALUE.png`).resize(w,h).removeAlpha().toColourspace('srgb').raw().toBuffer();
 const out=Buffer.alloc(w*h*3);
 for(let i=0;i<out.length;i+=3){const coverage=Math.max(0,Math.min(1,(v[i]/255-.10)/.90)),constraint=1-.88*Math.pow(coverage,1.55),gray=(p.data[i]*.2126+p.data[i+1]*.7152+p.data[i+2]*.0722)*constraint;out[i]=out[i+1]=out[i+2]=Math.round(gray)}
 await sharp(out,{raw:{width:w,height:h,channels:3}}).png().toFile(preview?`${W}/${id}-${t}-finished-preview.png`:`${O}/NEMI-003-${id.toLowerCase()}-t${String(t).padStart(2,'0')}.png`);
 }})();
