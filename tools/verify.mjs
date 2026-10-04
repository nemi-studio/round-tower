import fs from 'node:fs';
import crypto from 'node:crypto';
const lock=JSON.parse(fs.readFileSync('artwork-lock.json'));
for(const [file,expected] of Object.entries(lock.sha256)){
 const actual=crypto.createHash('sha256').update(fs.readFileSync('artwork/'+file)).digest('hex');
 if(actual!==expected)throw Error('Locked source changed: '+file);
}
console.log(`Verified ${Object.keys(lock.sha256).length} locked source files.`);
