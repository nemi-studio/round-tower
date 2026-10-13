import fs from 'node:fs';
import path from 'node:path';
const [base, output] = process.argv.slice(2);
if (!base || !output) throw Error('Usage: node tools/ambient-embed.mjs <origin> <output.html>');
const origin = new URL(base).origin;
const poster = fs.readdirSync('static/assets').find(n => n.startsWith('ambient-poster-') && n.endsWith('.webp'));
if (!poster) throw Error('Final ambient poster missing');
const html = fs.readFileSync('src/ambient/webflow-embed.template.html', 'utf8')
  .replace('__POSTER_URL__', origin + '/assets/' + poster)
  .replace('__AMBIENT_URL__', origin + '/ambient')
  .replace('__GRAIN_URL__', origin + '/assets/garden-grain-489b5e7a88c7.png');
fs.mkdirSync(path.dirname(output), {recursive: true});
fs.writeFileSync(output, html);
console.log(output);
