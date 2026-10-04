// Studio-only edits to clones of the locked material. The live material,
// geometry, line renderer and scene are not edited or copied.
export const PRESETS={CURRENT:{strength:0},A:{strength:.45},B:{strength:.75}};
export function parityMaterial(original,role,strength){
 const m=original.clone();let src=m.fragmentShader;
 function replace(from,to){if(!src.includes(from))throw Error('Locked shader marker missing: '+from);src=src.replace(from,to);}
 replace('uniform float markDensity,strokeWeight,maxInkDensity,distanceRetention;',`uniform float markDensity,strokeWeight,maxInkDensity,distanceRetention;\n const float parityStrength=${strength.toFixed(5)};`);
 // Only the existing selected half-shade receives stronger coverage/retention.
 // Lit stone stays at zero; recessed/deep fields and authored light stay fixed.
 replace(' float depth=smoothstep(18.,155.,d);',`
 bool parityHalf=stone&&shade>=.24&&shade<.52;
 if(parityHalf){
  shade=mix(shade,max(shade,.49),parityStrength);
  protectedShadow=max(protectedShadow,.25*parityStrength);
 }
 float depth=smoothstep(18.,155.,d);`);
 if(role==='3B'){
  replace('bool stableStone;', 'bool stableStone; float parityLocalWeight;');
  replace('))*strokeWeight;', '))*strokeWeight*parityLocalWeight;');
  // Local quality correction, identical in A/B: paired, equally spaced diagonal
  // families across the left arcade's vertical planes. Keep its recess shade;
  // alter only the local stroke distribution, never a screen-space pattern.
  replace(' // One hatch for mid-values;',`
 bool parityLeftArcade=hp.x>37.&&hp.x<61.&&hp.z>=0.&&hp.z<=132.&&abs(n.y)<.45&&!column;
 if(parityLeftArcade)crossFlow=uv.y-uv.x*.56;
 // One hatch for mid-values;`);
  replace('crossFlow*density*.97,', 'crossFlow*density*(parityLeftArcade?1.:.97),');
  // Preserve the amount of ink while distributing it over the retained world
  // lines, avoiding low-frequency bundles caused by independent sparse families.
  // The original stride/footprint filter still removes unresolved members.
  replace('vec4 markFootprints=fwidth(phases);', `vec4 markFootprints=fwidth(phases);
 parityLocalWeight=1.;
 if(parityLeftArcade&&value>=.52&&value<.82){
  parityLocalWeight=max(.2,retention);
  keep1=1.;keep2=1.;
 }`);
 }
 if(role==='return'){
  replace('bool stableStone;', 'bool stableStone; bool parityFineStone;');
  replace('))*strokeWeight;', '))*strokeWeight*(parityFineStone?.65:1.);');
  // The close return wall uses a finer member of the same world-space family.
  // A fixed architectural mask (not camera distance) keeps every mark anchored.
  replace(' // One hatch for mid-values;',`
 bool parityReturnWall=hp.x< -60.&&hp.x> -121.&&hp.z>54.&&hp.z<119.&&stone&&!column&&abs(n.y)<.45&&vSize.y>6.&&max(vSize.x,vSize.z)>6.;
 parityFineStone=shade<.82&&(parityReturnWall||(hp.x< -60.&&hp.x> -121.&&hp.z>54.&&hp.z<119.&&stone&&!column&&n.y<-.55&&vSize.x>6.&&vSize.z>4.));
 if(parityFineStone)density*=2.;
 // One hatch for mid-values;`);
  replace('if(vTone.b>.5&&!tread&&!rope&&!chain&&!column&&abs(n.y)<.45){','if((vTone.b>.5||parityReturnWall)&&!tread&&!rope&&!chain&&!column&&abs(n.y)<.45){');
  replace('float mortar=fineLine(dy,.012)*broken+fineLine(dx,.011)*.60;', 'float mortar=fineLine(dy,parityReturnWall?.006:.012)*broken+fineLine(dx,parityReturnWall?.0055:.011)*.60; if(parityReturnWall&&vTone.b<.5)mortar*=.45;');
 }
 m.fragmentShader=src;m.needsUpdate=true;return m;
}
