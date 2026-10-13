import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import './verify.mjs';
// The approved renderer is now the only public build target.
const candidate=true;
const ambientConfig=JSON.parse(fs.readFileSync('src/ambient/config.json','utf8'));
const parentOrigins=ambientConfig.parentOrigins;
for(const origin of parentOrigins)if(new URL(origin).origin!==origin||!origin.startsWith('https://'))throw Error('Ambient parents must be exact HTTPS origins');
if(candidate){
 const config=JSON.parse(fs.readFileSync('vercel.json','utf8'));
 for(const source of ['/ambient','/ambient/(.*)']){
  const policy=config.headers.find(rule=>rule.source===source)?.headers.find(h=>h.key==='Content-Security-Policy')?.value;
  if(policy?.split('frame-ancestors ')[1]!=="'self' "+parentOrigins.join(' '))throw Error('Ambient framing policy and parent-origin allowlist differ');
 }
}
if(candidate)await import('./verify-candidate.mjs');
const lightSource='study/integration/assets/remediation';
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
 return s+'export const loop={renderAt,renderer,camera,range,walk,early,collar,assembly,tower,threshold,sharedStair,opened,portalScene,clearScene,info:PATH_INFO};\n';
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
  s=replace(s," const {loop:scene}=await import('../stage2-final/renderer.js');"," const {createLockedArtwork}=await import('../../src/artwork/locked.js');\n const artwork=await createLockedArtwork(),scene=artwork.scene;");
  s=replace(s,'renderer.dispose();canvas.remove();','artwork.dispose();');
 }
 return s;
});
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist');fs.cpSync('static','dist',{recursive:true});
if(candidate)fs.cpSync(lightSource,'dist/assets/light-'+lightKey,{recursive:true,filter:p=>!p.includes('/hall/')&&!p.endsWith('/hall')&&!p.endsWith('/hall-reference.json')});
const result=await build({external:['/assets/garden-grain-489b5e7a88c7.png'],entryPoints:['src/boot.js',...(candidate?['src/ambient/entry.js']:[])],define:{__TOWER_LIGHT_BASE__:JSON.stringify('/assets/light-'+lightKey+'/'),__TOWER_PARENT_ORIGINS__:JSON.stringify(parentOrigins),__TOWER_AMBIENT_START__:JSON.stringify(ambientConfig.startSeconds)},bundle:true,splitting:true,format:'esm',target:'es2022',outdir:'dist/assets',entryNames:'entry-[hash]',chunkNames:'[name]-[hash]',minify:true,sourcemap:false,metafile:true,loader:{'.woff2':'file'},assetNames:'fonts/[name]-[hash]',alias:{three:path.resolve('.generated/round-tower/dist/vendor/three.module.js')},legalComments:'linked'});
const entry=Object.keys(result.metafile.outputs).find(k=>result.metafile.outputs[k].entryPoint==='src/boot.js');
const publicPath=p=>'/'+p.replace(/^dist\//,'');
const css=result.metafile.outputs[entry].cssBundle;
if(!css)throw Error('UI stylesheet missing from shell build');
const fonts=Object.keys(result.metafile.outputs).filter(p=>/fonts\/(hanken-grotesk|jetbrains-mono)-latin-[A-Z0-9]+\.woff2$/.test(p));
if(fonts.length!==2)throw Error('Expected two Latin font preloads');
const preloads=fonts.map(p=>`<link rel="preload" href="${publicPath(p)}" as="font" type="font/woff2" crossorigin>`).join('\n');
fs.writeFileSync('dist/index.html',fs.readFileSync('src/index.html','utf8')
 .replace('__BOOT__',publicPath(entry)).replace('__STYLES__',publicPath(css)).replace('__FONT_PRELOADS__',preloads));
if(candidate){
 const ambient=Object.keys(result.metafile.outputs).find(k=>result.metafile.outputs[k].entryPoint==='src/ambient/entry.js');
 fs.mkdirSync('dist/ambient',{recursive:true});
 fs.writeFileSync('dist/ambient/index.html',fs.readFileSync('src/ambient/index.html','utf8').replace('__BOOT__',publicPath(ambient)).replace('__STYLES__',publicPath(result.metafile.outputs[ambient].cssBundle)));
 if(process.env.NEMI_AMBIENT_REVIEW==='1'&&process.env.VERCEL_ENV!=='production'){
  // A preview-only host for review while the actual Webflow staging origin is
  // pending. It uses the shipped embed contract, without relaxing the site CSP.
  const poster=fs.readdirSync('static/assets').find(n=>n.startsWith('ambient-poster-')&&n.endsWith('.webp'));
  let embed=fs.readFileSync('src/ambient/webflow-embed.template.html','utf8').replace('__POSTER_URL__','/assets/'+poster)
   .replace('__GRAIN_URL__','/assets/garden-grain-489b5e7a88c7.png')
   .replace("const AMBIENT_URL = '__AMBIENT_URL__';","const AMBIENT_URL = new URL('/ambient', location.href).href;");
  const script=embed.match(/<script>([\s\S]+)<\/script>/)[1];
  embed=embed.replace(/<script>[\s\S]+<\/script>/,'<script src="/ambient-review/host.js"></script>');
  const rules=[];
  embed=embed.replace(/style="([^"]+)"/g,(_,css)=>{const name='review-style-'+rules.length;rules.push('.'+name+'{'+css+'}');return 'class="'+name+'"';});
  fs.mkdirSync('dist/ambient-review',{recursive:true});
  fs.writeFileSync('dist/ambient-review/host.js',script);
  fs.writeFileSync('dist/ambient-review/style.css',`body{margin:0;background:#f7f5ef;color:#272520;font-family:Arial,sans-serif}header,footer{padding:32px}h1{font-size:28px;font-weight:400}p{font-size:14px;line-height:1.5}.spacer{height:110vh}`+rules.join('\n'));
  fs.writeFileSync('dist/ambient-review.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Round Tower — ambient review</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/ambient-review/style.css"></head><body><header><p>NEMI · RESEARCH 003</p><h1>Round Tower</h1><p>Ambient integration preview. Scroll past the artwork to test pause and resume.</p></header>'+embed+'<footer><p>Webflow staging approval remains pending.</p></footer><div class="spacer"></div></body></html>');
 }
}
if(process.env.NEMI_PRESENTATION_REVIEW==='1'&&process.env.VERCEL_ENV!=='production'){
 fs.cpSync('review/presentation','dist/presentation-review',{recursive:true});
 const review='dist/presentation-review/index.html';
 fs.writeFileSync(review,fs.readFileSync(review,'utf8').replace('__ENTRY_STYLE__',publicPath(css)));
}
fs.writeFileSync('.generated/build-meta.json',JSON.stringify(result.metafile,null,2));
await (await import('./release-manifest.mjs')).writeReleaseManifest(result.metafile);
console.log('Approved Dramatic Directional production package ready; shared UI unchanged.');
