from pathlib import Path
import shutil
I=Path(__file__).resolve().parent;A=I.parents[1]/'artwork';O=I/'runtime'
shutil.copytree(A,O,dirs_exist_ok=True)
for file in ['stage2-route/loop.js','stage2-sequence/assembly.js']:
 p=O/file;s=p.read_text().replace("import {makeArchitecture} from '../round-tower/dist/architecture.js';","import {makeIntegratedTower as makeArchitecture} from '../../tower.js';");p.write_text(s)
p=O/'stage2-loop/shared-stair.js';s=p.read_text().replace("if(kind!==1&&kind!==3)continue;","if(kind!==1&&kind!==3&&!g.attributes.aSharedBelly?.getX(i))continue;");p.write_text(s)
print('Private runtime prepared; artwork sources unmodified.')
