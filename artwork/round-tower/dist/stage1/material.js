import * as THREE from 'three';
// Reuse the current material's vertex inputs and authored value/coordinate field.
// Only construction of ink is replaced. No scene, light or camera is created here.
export function makeStage1Material(current){
 const source=current.fragmentShader;
 const fields=source.slice(source.indexOf('void main(){'),source.indexOf(' float density='));
 const course=source.slice(source.indexOf('  float band='),source.indexOf('  float jointVisibility='));
 const uniforms={markDensity:{value:1},strokeWeight:{value:1},maxInkDensity:{value:.82},distanceRetention:{value:1.55}};
 return new THREE.ShaderMaterial({vertexShader:current.vertexShader,vertexColors:true,side:current.side,polygonOffset:current.polygonOffset,polygonOffsetFactor:current.polygonOffsetFactor,polygonOffsetUnits:current.polygonOffsetUnits,uniforms,fragmentShader:`precision highp float;
 varying vec3 vWorld;varying vec3 vNormal;varying vec3 vTone;varying vec4 vForm;varying vec3 vSize;
 uniform float markDensity,strokeWeight,maxInkDensity,distanceRetention;
 bool stableStone;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 // Nested subsets retain their exact original world-space line locations.
 // An unresolved family loses members; there is no average-grey mip tail.
 bool motionStone(){
  if(abs(vForm.w-1.)<.1||abs(vForm.w-3.)<.1||abs(vForm.w-4.)<.1)return false;
  float radius=length(vWorld.xz);
  float b=floor(mod(atan(vWorld.x,vWorld.z)+6.2831853,6.2831853)*18./6.2831853+.5);
  float level=floor((vWorld.y+8.)/19.);
  bool arcades=radius>39.&&((b>=9.&&b<=11.&&level>=-1.&&level<=1.)||(b>=11.&&b<=13.&&level>=0.&&level<=2.));
  bool columns=abs(vForm.w-2.)<.1&&abs(vWorld.x+24.)<3.&&(abs(vWorld.z-8.)<4.||abs(vWorld.z+28.)<4.);
  bool lower=vWorld.y< -8.5&&vWorld.y> -25.&&abs(vWorld.z+12.)<3.4&&abs(vWorld.x)<30.;
  return arcades||columns||lower;
 }
 float strokeAtStride(float phase,float fw,float duty,float keep,float salt,float stride){
  float q=phase/stride;
  float id=floor(q+.5);
  float rank=hash(vec2(id,salt));
  float alive=stableStone?smoothstep(max(0.,rank-.018),min(1.,rank+.018),keep):step(rank,keep);
  float delta=q-id;
  float footprint=fw/stride;
  float depth=smoothstep(18.,105.,length(cameraPosition-vWorld));
  float widthLimit=mix(.85,.28,depth)+smoothstep(.13,.175,duty)*1.3;
  float halfWidth=min(.34,min(duty,footprint*widthLimit*.5))*strokeWeight;
  halfWidth*=.88+.24*hash(vec2(id,salt+7.));
  float a=max(-halfWidth,delta-footprint*.5);
  float b=min(halfWidth,delta+footprint*.5);
  return alive*clamp((b-a)/footprint,0.,1.);
 }
 float line(float phase,float duty,float keep,float salt,float footprint){
  float fw=max(footprint,.00001);
  float level=log2(max(1.,fw*2.5/distanceRetention));
  if(!stableStone)return strokeAtStride(phase,fw,duty,keep,salt,exp2(ceil(level)));
  // Fade retiring world-anchored strokes across the existing LOD threshold.
  // The density, coverage target and distance-retention settings are unchanged.
  float lower=floor(level),blend=smoothstep(0.,.16,fract(level));
  float fine=strokeAtStride(phase,fw,duty,keep,salt,exp2(lower));
  float coarse=strokeAtStride(phase,fw,duty,keep,salt,exp2(lower+1.));
  return mix(fine,coarse,blend);
 }

 float fineLine(float x,float width){float fw=max(fwidth(x),.00001);float a=min(fw*.5,width*.85);return (1.-smoothstep(width*strokeWeight-a,width*strokeWeight+a,abs(x)))*(1.-step(width*12.*distanceRetention,fw));}
 ${fields}
 stableStone=motionStone();
 // Bake the approved t=15 arch projection into world space; it must not follow the camera.
 const vec3 archProjectionEye=vec3(22.140071882122772,13.15,24.7397901578497);
 // Keep the approved rope/link value field, but express it exclusively in strokes.
 bool rope=abs(vForm.w-3.)<.1,chain=abs(vForm.w-4.)<.1;
 bool stone=abs(vForm.w-1.)>.1&&!rope&&!chain;
 if(rope)shade=1.-(.18+.77*smoothstep(-.38,.72,dot(n,normalize(vec3(-.35,.9,-.2)))));
 if(chain)shade=1.-(.17+.71*smoothstep(-.3,.65,dot(n,normalize(vec3(-.45,.8,-.3)))));
 // Visible half-shade in the selected architectural depth groups only.
 // D's mark spacing, strokes, distance response and all non-stone surfaces stay fixed.
 if(stone){
  bool shadedFace=illumination<.76;
  bool aroundA=bay>=9.&&bay<=11.&&storey>=-1.&&storey<=1.;
  bool aroundB=bay>=11.&&bay<=13.&&storey>=0.&&storey<=2.;
  float adjacent=max(recessA,recessB);
  // Recess returns, piers and springings around the selected openings.
  // Lit faces and remote bays receive no additional tone.
  if(shadedFace&&radial>39.&&radial<53.&&(aroundA||aroundB))
   shade=max(shade,.44+.055*smoothstep(.12,.7,adjacent));
  // The shaded faces of the two main columns establish a legible middle value.
  // Their form, hatch direction and light-facing planes are unaltered.
  bool mainColumn=column&&abs(vWorld.x+24.)<3.&&(abs(vWorld.z-8.)<4.||abs(vWorld.z+28.)<4.);
  if(mainColumn&&shadedFace){
   float faceShade=smoothstep(.06,.40,-dot(n,normalize(vec3(-.45,.85,-.3))));
   shade=max(shade,mix(.40,.50,faceShade));
  }
  if(n.y<-.5&&radial>39.&&(aroundA||aroundB)&&storey>=0.&&storey<=1.)
   shade=max(shade,.49);
  // Both neighbours of each deepest arch carry visible, unequal hatch values.
  // Selected openings above and below continue the progression into depth.
  float recessTone=0.;
  if(bay==13.&&storey==1.)recessTone=.51;
  if(bay==11.&&storey==1.)recessTone=.47;
  if(bay==12.&&storey==0.)recessTone=.51;
  if(bay==12.&&storey==2.)recessTone=.40;
  if(bay==13.&&storey==2.)recessTone=.37;
  if(bay==9.&&storey==0.)recessTone=.46;
  if(bay==11.&&storey==0.)recessTone=.50;
  if(bay==10.&&storey==1.)recessTone=.42;
  if(bay==10.&&storey==-1.)recessTone=.73;
  if(radial>46.5&&recessTone>0.&&shadedFace){
   float angle=bay*6.2831853/18.;
   vec2 bn=vec2(sin(angle),cos(angle)),bt=vec2(cos(angle),-sin(angle));
   vec3 ray=vWorld-archProjectionEye;
   float t=(41.4-dot(archProjectionEye.xz,bn))/dot(ray.xz,bn);
   vec3 portal=archProjectionEye+ray*t;
   float px=dot(portal.xz,bt),py=portal.y-(storey*19.+1.5);
   if(py<=0.||px*px+py*py<49.)shade=max(shade,recessTone);
  }
  // Join shaft and existing stair shade through the bridge body and arch springings.
  // Upper faces, railings and all stair materials are excluded.
  if(vWorld.y< -8.5&&vWorld.y> -25.&&abs(vWorld.z+12.)<3.4&&abs(vWorld.x)<30.&&n.y<.15)
   shade=max(shade,.94*(1.-smoothstep(-20.,7.,vWorld.y)));
 }
 float depth=smoothstep(18.,155.,d);
 float retention=clamp((1.-depth*.86*(1.-protectedShadow))*distanceRetention,0.,1.);
 float density=(drum||column?5.2:28.2)*markDensity;
 float flow=uv.x+uv.y*.30+.035*sin(uv.y*.8);
 float crossFlow=uv.y-uv.x*.23;
 if(drum)flow=uv.y+uv.x*.28+.08*sin(uv.x*.07);
 if(column)flow=uv.x+.04*sin(uv.y*.38);
 if(an.y>.75&&!tread)flow=uv.x-uv.y*.48;
 bool riser=tread&&abs(n.y)<.6;
 if(riser){density=117.*markDensity;flow=vWorld.y+.0006*sin(local.x*23.);crossFlow=flow+.5/density;}
 if(rope){
  float phi=atan(vWorld.x,vWorld.z),r=radial<33.?30.15:36.25;
  float centreY=16.-(phi-.43)*9.5-1.9+1.05;
  float round=atan(vWorld.y-centreY,radial-r)*.075;
  uv=vec2(phi*r,round);density=28.2*markDensity;
  flow=round;crossFlow=round+uv.x*.12;
 }
 // Stone directions belong to physical planes, never individual blocks or
 // dominant-axis texture patches. Coplanar pieces share the same world phase.
 // Established column unwraps remain; smooth curved surfaces retain D's wrap.
 if(stone&&!column){
  bool curved=length(dFdx(n))+length(dFdy(n))>.0001;
  if(!curved){
   vec3 uAxis=abs(n.y)>.95?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),n));
   vec3 vAxis=normalize(cross(n,uAxis));
   uv=vec2(dot(vWorld,uAxis),dot(vWorld,vAxis));
   flow=abs(n.y)>.95?uv.x-uv.y*.48:uv.y+uv.x*.28;
   crossFlow=abs(n.y)>.95?uv.y+uv.x*.30:uv.y-uv.x*.23;
  }
  // One architectural mark scale avoids radial-zone density seams on a plane.
  // This only removes marks from formerly finer small stone fields.
  density=5.2*markDensity;
 }
 // One hatch for mid-values; additional families belong only to the dark masses.
 // Strokes use edge antialiasing; retiring stone marks blend briefly at LOD boundaries.
 float value=clamp(shade,0.,1.);
 float darkest=smoothstep(.82,.96,value);
 float baseDuty=(1.-pow(1.-.82,.25))*.5;
 float maxDuty=(1.-pow(1.-maxInkDensity,.25))*.5;
 float duty=clamp(value*.40,.018,.27);
 duty=mix(duty,mix(baseDuty,maxDuty,darkest),smoothstep(.68,.96,value));
 float keep1=retention*smoothstep(.035,.14,value);
 float keep2=retention*smoothstep(.70,.86,value);
 float keep3=retention*smoothstep(.76,.94,value);
 float keep4=retention*smoothstep(.87,.96,value);
 // Light chooses hatch count/density; form chooses direction. No added grain.
 // Stairs, rope and chains retain every D mark equation above unchanged.
 if(stone){
  keep1=retention*step(.24,value);
  keep2=retention*step(.52,value);
  keep3=retention*smoothstep(.82,.94,value);
  keep4=retention*smoothstep(.87,.96,value);
 }
 // Evaluate all derivatives before any per-pixel hatch-family/arch mask branch.
 // Conditional derivative evaluation produced nondeterministic MSAA edge pixels.
 vec4 phases=vec4(flow*density,crossFlow*density*.97,(uv.x+uv.y*.81)*density*.89+.31,(uv.x-uv.y*.74)*density*1.09+.19);
 vec4 markFootprints=fwidth(phases);
 float nickFootprint=fwidth((vWorld.x+vWorld.z*.31)*17.);
 float ink=line(phases.x,duty,keep1,3.,markFootprints.x);
 ink=max(ink,line(phases.y,duty,keep2,19.,markFootprints.y));
 if(!riser){
  ink=max(ink,line(phases.z,duty,keep3,31.,markFootprints.z));
  ink=max(ink,line(phases.w,duty,keep4,47.,markFootprints.w));
 }
 // The dark gallery's awkward upper-corner fragments are left open with sparse
 // marks; the recess and its value field stay in the same place.
 if(voidInk>.5){
  float aboveSpring=mod(vWorld.y+8.,19.)-9.5;
  // Classify the visible opening against the existing arch's front plane.
  // This removes exposed spandrel corners without cutting into the arch void.
  float angle=bay*6.2831853/18.;
  vec2 normalBay=vec2(sin(angle),cos(angle));
  vec2 tangentBay=vec2(cos(angle),-sin(angle));
  vec3 ray=vWorld-archProjectionEye;
  float t=(41.4-dot(archProjectionEye.xz,normalBay))/dot(ray.xz,normalBay);
  vec3 portal=archProjectionEye+ray*t;
  float px=dot(portal.xz,tangentBay),py=portal.y-(storey*19.+1.5);
  if(py>0. && px*px+py*py>49.){ink=illumination<.76?line(phases.x,.18,retention,3.,markFootprints.x):0.;}
 }
 // Existing irregular courses, expressed as line masks rather than shaded stone.
 if(vTone.b>.5&&!tread&&!rope&&!chain){
 ${course}
  float jointKeep=step(hash(vec2(id,17.)),(1.-smoothstep(20.,88.,d))*distanceRetention);
  ink=max(ink,min(1.,mortar)*jointKeep*(1.-step(.7,protectedShadow)));
 }
 if(tread){
  float nose=n.y>.6?min(vSize.z*.5-local.z,local.z+vSize.z*.5):vSize.y*.5-local.y;
  float edge=fineLine(nose-.016,.007);
  float nickPhase=(vWorld.x+vWorld.z*.31)*17.;
  float nicks=line(nickPhase,.035,.16,63.,nickFootprint)*step(.008,nose)*step(nose,.09);
  ink=max(ink,max(edge*.75,nicks));
 }
 // Paper plus ink; no diffuse term, grey base, fog blend, AO or wear smudge.
 gl_FragColor=vec4(vec3(mix(.985,.055,clamp(ink,0.,1.))),1.);
 }`});
}
