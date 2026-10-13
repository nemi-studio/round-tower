import fs from 'node:fs';
import {createHash} from 'node:crypto';
const sha = value => createHash('sha256').update(value).digest('hex');
const fileHash = file => sha(fs.readFileSync(file));
export function writeReleaseManifest(meta) {
  const release = JSON.parse(fs.readFileSync('PRODUCTION-RELEASE.json'));
  const presentation = JSON.parse(fs.readFileSync('PRESENTATION-RELEASE.json'));
  if (fileHash('static/' + presentation.file) !== presentation.sha256) throw Error('Frozen Garden grain changed');
  if (fileHash('study/remediation/REMEDIATION-LOCK.json') !== release.candidateLock) throw Error('Unapproved renderer lock');
  if (fileHash('study/remediation/source/lighting-choice.json') !== release.lightingChoiceSha256) throw Error('Lighting selection changed');
  if (fileHash('vendor/nemi-ui-0.1.0.tgz') !== release.uiTarballSha256) throw Error('Shared UI package changed');
  for (const [file, expected] of Object.entries({...release.fallbackFiles, ...release.posterFiles})) {
    if (fileHash(file) !== expected) throw Error('Approved fallback media changed: ' + file);
  }
  const walk = dir => fs.readdirSync(dir, {withFileTypes:true}).flatMap(entry => entry.isDirectory() ? walk(dir + '/' + entry.name) : [dir + '/' + entry.name]);
  const files = Object.fromEntries(walk('dist').sort().map(file => [file.slice(5), fileHash(file)]));
  const rendererModules = Object.entries(meta.outputs).filter(([file, value]) => file.endsWith('.js') && Object.keys(value.inputs).some(input => input === 'src/artwork/locked.js' || input === '.generated/stage2-final/renderer.js')).map(([file]) => ({file:file.slice(5),sha256:files[file.slice(5)]}));
  fs.writeFileSync('dist/release.json', JSON.stringify({...release, presentation, packageSha256:sha(JSON.stringify(files)), rendererModules, files}, null, 2) + '\n');
  console.log('Release lock verified:', release.candidateLock);
}
