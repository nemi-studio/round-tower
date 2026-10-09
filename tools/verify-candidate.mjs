import fs from 'node:fs';
import {createHash} from 'node:crypto';
const geometry=JSON.parse(fs.readFileSync('study/integration/GEOMETRY-LOCK.json'));
const assets=JSON.parse(fs.readFileSync('study/integration/ASSET-MANIFEST.json'));
for(const [file,expected] of [...Object.entries(geometry.sha256),...Object.entries(assets).map(([p,h])=>['study/integration/'+p,h])]){
 const actual=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 if(actual!==expected)throw Error('Candidate lock changed: '+file);
}
console.log(`Verified ${Object.keys(geometry.sha256).length} approved geometry sources and ${Object.keys(assets).length} fixed illumination assets.`);
