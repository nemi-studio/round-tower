// Locked P1.5 Tower colour computation, with unreachable engraving code removed.
// Broad value calibration and lightmap sampling are unchanged.
export const towerVertex = `attribute vec3 aFineLight; attribute float aDepthPriority; varying vec3 vFineLight;attribute vec2 aLightUV; varying vec2 vLightUV;attribute float aRevised; varying float vRevised;

attribute vec4 aForm; attribute vec3 aSize;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vTone; varying vec4 vForm; varying vec3 vSize;
void main(){vLightUV=aLightUV;vFineLight=aFineLight;vRevised=aRevised;vForm=aForm;vSize=aSize;vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;vNormal=normalize(mat3(modelMatrix)*normal);vTone=color;gl_Position=projectionMatrix*viewMatrix*p;gl_Position.z-=aDepthPriority*2e-7*gl_Position.w;}`;
export const towerFragment = `precision highp float;
varying vec3 vWorld,vNormal,vTone,vSize; varying vec4 vForm;
uniform sampler2D uPhysicalLight,uFineLight,uRetainedRail;
varying vec2 vLightUV; varying vec3 vFineLight; varying float vRevised;
void main(){
 vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
 vec3 an=abs(n); vec2 uv;
 if(an.y>an.x && an.y>an.z)uv=vWorld.xz;
 else if(an.x>an.z)uv=vec2(vWorld.z,vWorld.y);else uv=vWorld.xy;
 float d=length(cameraPosition-vWorld);
 
 float radial=length(vWorld.xz);
 float shaft=1.-smoothstep(-25.,-2.,vWorld.y);
 float recessA=exp(-pow((vWorld.x+18.)/11.,4.)-pow((vWorld.z+50.)/12.,4.)-pow((vWorld.y-2.)/9.,4.));
 float recessB=exp(-pow((vWorld.x+43.)/10.,4.)-pow((vWorld.z+24.)/12.,4.)-pow((vWorld.y-22.)/10.,4.));
 float bay=floor(mod(atan(vWorld.x,vWorld.z)+6.2831853,6.2831853)*18./6.2831853+.5);
 float storey=floor((vWorld.y+8.)/19.);
 float bayA=(1.-step(.1,abs(bay-10.)))*(1.-step(.1,abs(storey)));
 float bayB=(1.-step(.1,abs(bay-12.)))*(1.-step(.1,abs(storey-1.)));
 float voidInk=step(46.5,radial)*max(bayA,bayB);
 float illumination=.76+.26*dot(n,normalize(vec3(-.45,.85,-.3)));
 float shade=clamp((1.-illumination)*.8,0.,.42);
 
 float stair=(1.-step(.1,abs(vForm.w-1.)));
 float foreground=smoothstep(25.,31.,radial);
 float underside=1.-smoothstep(-.45,.2,n.y);
 shade=max(shade,stair*foreground*(1.-smoothstep(.1,.6,n.y))*mix(.66,.98,underside));
 shade=max(shade,stair*(1.-foreground)*underside*mix(.92,.18,smoothstep(14.,27.,vWorld.y)));
 shade=max(shade,(1.-step(.1,abs(vForm.w-2.)))*(.10+.32*max(0.,-dot(n,normalize(vec3(-.5,.2,-.8))))));
 shade=max(shade,voidInk*.96);
 shade=max(shade,shaft*.96);
 float protectedShadow=max(shaft,voidInk);
 
 
 bool column=abs(vForm.w-2.)<.1 || (vSize.y>vSize.x*3. && vSize.y>vSize.z*3.);
 bool tread=abs(vForm.w-1.)<.1 && vSize.y<1.0;
 bool drum=radial>39. && !tread;
 vec3 local=vForm.xyz;
 if(column){uv=vec2(atan(local.x,local.z)*max(vSize.x,vSize.z)*.5,vWorld.y);}
 else if(drum){uv=vec2(atan(vWorld.x,vWorld.z)*44.,vWorld.y);}
 else if(tread){uv=n.y>.6?local.xz:vec2(local.x,vWorld.y);}


 
 const vec3 archProjectionEye=vec3(22.140071882122772,13.15,24.7397901578497);
 
 bool rope=abs(vForm.w-3.)<.1,chain=abs(vForm.w-4.)<.1;
 bool stone=abs(vForm.w-1.)>.1&&!rope&&!chain;
 if(rope)shade=1.-(.18+.77*smoothstep(-.38,.72,dot(n,normalize(vec3(-.35,.9,-.2)))));
 if(chain)shade=1.-(.17+.71*smoothstep(-.3,.65,dot(n,normalize(vec3(-.45,.8,-.3)))));
 
 
 if(stone){
  bool shadedFace=illumination<.76;
  bool aroundA=bay>=9.&&bay<=11.&&storey>=-1.&&storey<=1.;
  bool aroundB=bay>=11.&&bay<=13.&&storey>=0.&&storey<=2.;
  float adjacent=max(recessA,recessB);
  
  
  if(shadedFace&&radial>39.&&radial<53.&&(aroundA||aroundB))
   shade=max(shade,.44+.055*smoothstep(.12,.7,adjacent));
  
  
  bool mainColumn=column&&abs(vWorld.x+24.)<3.&&(abs(vWorld.z-8.)<4.||abs(vWorld.z+28.)<4.);
  if(mainColumn&&shadedFace){
   float faceShade=smoothstep(.06,.40,-dot(n,normalize(vec3(-.45,.85,-.3))));
   shade=max(shade,mix(.40,.50,faceShade));
  }
  if(n.y<-.5&&radial>39.&&(aroundA||aroundB)&&storey>=0.&&storey<=1.)
   shade=max(shade,.49);
  
  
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
  
  
  if(vWorld.y< -8.5&&vWorld.y> -25.&&abs(vWorld.z+12.)<3.4&&abs(vWorld.x)<30.&&n.y<.15)
   shade=max(shade,.94*(1.-smoothstep(-20.,7.,vWorld.y)));
 }
float surfaceValue=clamp(shade,0.,1.);
 if(voidInk>.5){
  float aboveSpring=mod(vWorld.y+8.,19.)-9.5;
  
  
  float angle=bay*6.2831853/18.;
  vec2 normalBay=vec2(sin(angle),cos(angle));
  vec2 tangentBay=vec2(cos(angle),-sin(angle));
  vec3 ray=vWorld-archProjectionEye;
  float t=(41.4-dot(archProjectionEye.xz,normalBay))/dot(ray.xz,normalBay);
  vec3 portal=archProjectionEye+ray*t;
  float px=dot(portal.xz,tangentBay),py=portal.y-(storey*19.+1.5);
  if(py>0. && px*px+py*py>49.){surfaceValue=illumination<.76?.44:0.;}
 }
if(vRevised>.5)surfaceValue=0.; vec3 physical=texture2D(uPhysicalLight,vLightUV).rgb;if(vFineLight.z>1.5)physical=texture2D(uRetainedRail,vFineLight.xy).rgb;else if(vFineLight.z>.5)physical=texture2D(uFineLight,vFineLight.xy).rgb;float constraint=1.-.88*pow(clamp((surfaceValue-.10)/.90,0.,1.),1.55);gl_FragColor=vec4(vec3(dot(physical,vec3(.2126,.7152,.0722))*constraint),1.);
 }`;
export const surfaceVertex = `attribute float aDepthPriority; attribute vec2 aLightUV; varying vec2 vLightUV; void main(){vLightUV=aLightUV;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);gl_Position.z-=aDepthPriority*2e-7*gl_Position.w;}`;
export const surfaceFragment = `uniform sampler2D uPhysicalLight; varying vec2 vLightUV;void main(){vec3 physical=texture2D(uPhysicalLight,vLightUV).rgb;gl_FragColor=vec4(vec3(dot(physical,vec3(.2126,.7152,.0722))),1.);}`;
