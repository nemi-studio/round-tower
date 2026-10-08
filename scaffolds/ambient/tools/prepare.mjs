import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const svg = fs.readFileSync(root + 'poster-placeholder.svg', 'utf8');
const snippet = fs.readFileSync(root + 'webflow-embed.template.html', 'utf8')
  .replace('__PLACEHOLDER_DATA_URI__', 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64'));
fs.writeFileSync(root + 'webflow-embed.html', snippet);
// Local review only. Derive the URL at runtime; no machine address is committed.
const local = snippet.replace("'https://tower-ambient-scaffold.example.invalid/frame.html'", "new URL('./frame.html', location.href).href");
fs.writeFileSync(root + 'demo.html', `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Round Tower ambient scaffold</title>
<link rel="icon" href="data:,"><style>body{margin:0;background:#f7f5ef;color:#202b38;font:16px/1.6 system-ui,sans-serif}main{max-width:1080px;margin:auto;padding:48px 24px}h1{font-size:28px}p{max-width:75ch}a{color:inherit}section{padding:24px 0}pre{white-space:pre-wrap}small{color:#626762}</style>
<main><small>NEMI / RESEARCH 003 / PLAN AND SCAFFOLD ONLY</small><h1>Round Tower ambient embed</h1>
<p>This is a non-rendering test. The labelled placeholder remains visible. Scroll the block out of view and back to exercise the visibility contract. No architecture, renderer, canvas or WebGL context is loaded.</p>
<p><a href="PLAN.txt">Plan and Garden audit</a> · <a href="webflow-embed.html">Provisional self-contained snippet</a> · <a href="adapter.d.ts">Renderer adapter interface</a> · <a href="test/RESULTS.txt">Scaffold test results</a></p>
<section>${local}</section><p>The future iframe contains artwork only. This explanatory furniture belongs to the local review page.</p><div style="height:110vh"></div>
<p>Offscreen pause test area. <a href="#">Return to placeholder</a></p></main></html>`);
console.log('Prepared non-artwork snippet and local demo; no public build output touched.');
