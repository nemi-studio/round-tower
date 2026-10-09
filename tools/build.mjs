import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import './verify.mjs';
const candidate=process.argv.includes('--candidate')||process.env.NEMI_CANDIDATE==='1';
if(candidate)await import('./verify-candidate.mjs');
const lightSource='study/integration/assets';
function filesAt(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?filesAt(path.join(dir,e.name)):[path.join(dir,e.name)]).sort();}
const lightKey=candidate?createHash('sha256').update(filesAt(lightSource).map(p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')).join('')).digest('hex').slice(0,16):null;

// Packaging only. Original artwork and adaptive sources remain byte-for-byte
// in artwork/. Fail loudly if the reviewed integration points ever change.
fs.rmSync('.generated',{recursive:true,force:true});
fs.cpSync('artwork','.generated',{recursive:true});
function edit(file,fn){const p='.generated/'+file;fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));}
function replace(s,a,b){if(!s.includes(a))throw Error('Packaging anchor missing: '+a);return s.replace(a,b);}
if(candidate){
 fs.copyFileSync('study/integration/quality.js','.generated/public/quality.js');
 for(const file of ['stage2-route/loop.js','stage2-sequence/assembly.js'])edit(file,s=>replace(s,"import {makeArchitecture} from '../round-tower/dist/architecture.js';","import {makeIntegratedTower as makeArchitecture} from '../../study/integration/tower.js';"));
 edit('stage2-loop/shared-stair.js',s=>replace(s,'if(kind!==1&&kind!==3)continue;','if(kind!==1&&kind!==3&&!g.attributes.aSharedBelly?.getX(i))continue;'));
}
edit('stage2-route/loop.js',s=>{
 s=replace(s,"document.body.prepend(canvas);",'');
 s=s.slice(0,s.indexOf('function frame(t,'));
 return s+'export const loop={renderAt,renderer,camera,range,walk,early,collar,assembly,tower,threshold,sharedStair,opened,info:PATH_INFO};\n';
});
edit('stage2-craft/craft.js',s=>{
 s=replace(s,"await import('../stage2-route/loop.js');","import {loop} from '../stage2-route/loop.js';");
 s=replace(s,"new URLSearchParams(location.search).has('local-proof')",'false');
 return s.slice(0,s.indexOf('window.craft='));
});
edit('stage2-final/renderer.js',s=>{
 s="import {loop} from '../stage2-route/loop.js';\n"+s;
 return s.slice(0,s.indexOf('// References support verification'))+'export {loop};\n';
});
edit('public/runtime.js',s=>{
 const start=s.indexOf(' // These compatibility nodes'),end=s.indexOf(" canvas.id='world'");
 if(start<0||end<0)throw Error('Runtime packaging anchor missing');
 s=s.slice(0,start)+" const {loop:scene}=await import('../stage2-final/renderer.js');\n const renderer=scene.renderer,canvas=renderer.domElement;\n"+s.slice(end);
 s=replace(s,"import {RenderMeter} from './meter.js';","import {RenderMeter} from './meter.js';\nimport {installLook} from '../../src/look.js';");
 s=replace(s,'originalFrame=scene.frame.bind(scene),','');
 s=replace(s,' const quality=new AdaptiveQuality()', ' const look=installLook(renderer,canvas);\n const quality=new AdaptiveQuality()');
 s=replace(s,'  renderLive(t);','  look.advance(interval===null?0:Math.min(interval/1000,.06));\n  renderLive(t);');
 const a=s.indexOf(' async function withExport('),b=s.indexOf(' let visibilityResume=false;');
 if(a<0||b<0)throw Error('Export removal anchor missing');
 s=s.slice(0,a)+s.slice(b);
 const c=s.indexOf(' const experience={'),d=s.indexOf(' renderLive(0);');
 s=s.slice(0,c)+` const experience={pause,resume,
  restart(){pause();visibilityResume=false;time=0;origin=0;epoch=null;look.reset();renderLive(0);resume();},
  dispose(){pause();meter.clear();look.dispose();renderer.setSize=originalSize;renderer.dispose();canvas.remove();}
 };\n`+s.slice(d);
 if(candidate){
  s="import {finishScene} from '../../study/integration/materials.js';\nimport {installAntialias} from '../../study/integration/antialias.js';\n"+s;
  s=replace(s," const renderer=scene.renderer,canvas=renderer.domElement;",` await finishScene(scene,{assetsBase:new URL('/assets/light-${lightKey}/',location.origin)});\n const antialias=await installAntialias(scene);\n const renderer=scene.renderer,canvas=renderer.domElement;`);
  s=replace(s,'look.dispose();renderer.setSize','look.dispose();antialias.dispose();renderer.setSize');
 }
 return s;
});
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');fs.cpSync('static','dist',{recursive:true});
if(candidate)fs.cpSync(lightSource,'dist/assets/light-'+lightKey,{recursive:true});
const result=await build({entryPoints:['src/boot.js'],bundle:true,splitting:true,format:'esm',target:'es2022',outdir:'dist/assets',entryNames:'entry-[hash]',chunkNames:'[name]-[hash]',minify:true,sourcemap:false,metafile:true,loader:{'.woff2':'file'},assetNames:'fonts/[name]-[hash]',alias:{three:path.resolve('.generated/round-tower/dist/vendor/three.module.js')},legalComments:'linked'});
const entry=Object.keys(result.metafile.outputs).find(k=>result.metafile.outputs[k].entryPoint==='src/boot.js');
const publicPath=p=>'/'+p.replace(/^dist\//,'');
const css=result.metafile.outputs[entry].cssBundle;
if(!css)throw Error('UI stylesheet missing from shell build');
const fonts=Object.keys(result.metafile.outputs).filter(p=>/fonts\/(hanken-grotesk|jetbrains-mono)-latin-[A-Z0-9]+\.woff2$/.test(p));
if(fonts.length!==2)throw Error('Expected two Latin font preloads');
const preloads=fonts.map(p=>`<link rel="preload" href="${publicPath(p)}" as="font" type="font/woff2" crossorigin>`).join('\n');
fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8')
 .replace('__BOOT__',publicPath(entry)).replace('__STYLES__',publicPath(css)).replace('__FONT_PRELOADS__',preloads));
fs.writeFileSync('.generated/build-meta.json',JSON.stringify(result.metafile,null,2));
console.log(candidate?'Private Round 2 / P1.5 candidate ready; shared UI unchanged.':'Static public build ready. Studio and export entry points excluded.');
