import * as THREE from 'three';
// Every mark uses immutable model/world coordinates; there is no time or screen-space noise.
export function engravingMaterial(){return new THREE.ShaderMaterial({vertexColors:true,vertexShader:`
attribute vec4 aForm; attribute vec3 aSize;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vTone; varying vec4 vForm; varying vec3 vSize;
void main(){vForm=aForm;vSize=aSize;vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;vNormal=normalize(mat3(modelMatrix)*normal);vTone=color;gl_Position=projectionMatrix*viewMatrix*p;}`,
fragmentShader:`precision highp float;
varying vec3 vWorld; varying vec3 vNormal; varying vec3 vTone; varying vec4 vForm; varying vec3 vSize;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float hatch(float x,float width){
 float footprint=max(fwidth(x),.0001);
 float line=1.-smoothstep(width-footprint*.6,width+footprint*.6,abs(fract(x)-.5));
 // Integrate unresolved marks into their average coverage instead of allowing moire.
 return mix(line,2.*width,smoothstep(.28,.9,footprint));
}
float fineLine(float x,float width){float fw=max(fwidth(x),.0001);return (1.-smoothstep(width-fw*.55,width+fw*.55,abs(x)))*(1.-smoothstep(.4,1.,fw));}
void main(){
 vec3 n=normalize(vNormal);if(!gl_FrontFacing)n=-n;
 vec3 an=abs(n); vec2 uv;
 if(an.y>an.x && an.y>an.z)uv=vWorld.xz;
 else if(an.x>an.z)uv=vec2(vWorld.z,vWorld.y);else uv=vWorld.xy;
 float d=length(cameraPosition-vWorld);
 // Value comes from a few authored shadow reservoirs, never from depth fog alone.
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
 // Near stair undersides form one connected dark mass. Higher crossings remain lighter.
 float stair=(1.-step(.1,abs(vForm.w-1.)));
 float foreground=smoothstep(25.,31.,radial);
 float underside=1.-smoothstep(-.45,.2,n.y);
 shade=max(shade,stair*foreground*(1.-smoothstep(.1,.6,n.y))*mix(.66,.98,underside));
 shade=max(shade,stair*(1.-foreground)*underside*mix(.92,.18,smoothstep(14.,27.,vWorld.y)));
 shade=max(shade,(1.-step(.1,abs(vForm.w-2.)))*(.10+.32*max(0.,-dot(n,normalize(vec3(-.5,.2,-.8))))));
 shade=max(shade,voidInk*.96);
 shade=max(shade,shaft*.96);
 float protectedShadow=max(shaft,voidInk);
 // Coordinates belong to the form. Cylindrical unwraps bend with the drum;
 // column strokes wrap its existing faces without changing the approved geometry.
 bool column=abs(vForm.w-2.)<.1 || (vSize.y>vSize.x*3. && vSize.y>vSize.z*3.);
 bool tread=abs(vForm.w-1.)<.1 && vSize.y<1.0;
 bool drum=radial>39. && !tread;
 vec3 local=vForm.xyz;
 if(column){uv=vec2(atan(local.x,local.z)*max(vSize.x,vSize.z)*.5,vWorld.y);}
 else if(drum){uv=vec2(atan(vWorld.x,vWorld.z)*44.,vWorld.y);}
 else if(tread){uv=n.y>.6?local.xz:vec2(local.x,vWorld.y);}
 float density=drum?5.2:9.5;
 float flow=uv.x+uv.y*.30+.035*sin(uv.y*.8);
 if(drum)flow=uv.y+uv.x*.28+.08*sin(uv.x*.07);
 if(column)flow=uv.x+.04*sin(uv.y*.38);
 if(an.y>.75&&!tread)flow=uv.x-uv.y*.48;
 float h1=hatch(flow*density,.040);
 float h2=hatch((uv.y-uv.x*.23)*density*.91,.033);
 float longitudinal=sin(uv.y*1.1+sin(floor(uv.x*density)*1.7))*.5+.5;
 float ink=h1*smoothstep(.12,.62,shade)*.43;
 ink+=h2*smoothstep(.60,.97,shade)*.20;
 if(column){ink=h1*smoothstep(.1,.60,shade)*smoothstep(.12,.52,longitudinal)*.32;}
 if(tread){
   // Quiet riser fields; fine lateral tool marks replace the striped panels.
   float lateral=hatch(vWorld.y*39.+.06*sin(local.x*1.8),.023);
   ink=lateral*shade*.22;
   if(n.y>.6)ink=0.;
 }
 float tone=1.-shade*.80-ink*.72;
 // Irregular but deterministic stone coursing. Four unequal courses per band,
 // different lengths and offsets per row, and slowly varying individual block widths.
 if(vTone.b>.5 && !tread){
  float band=floor(uv.y/5.6),by=mod(uv.y,5.6);
  float h0=.95+.38*hash(vec2(band,2.));
  float h1=1.14+.46*hash(vec2(band,3.));
  float h2=1.20+.36*hash(vec2(band,4.));
  float row=0.,start=0.,height=h0;
  if(by>=h0){row=1.;start=h0;height=h1;}
  if(by>=h0+h1){row=2.;start=h0+h1;height=h2;}
  if(by>=h0+h1+h2){row=3.;start=h0+h1+h2;height=5.6-start;}
  float id=band*4.+row;
  float len=2.5+1.9*hash(vec2(id,7.));
  float u=uv.x+.42*sin(uv.x*.31+id)+hash(vec2(id,8.))*6.;
  float dx=min(mod(u,len),len-mod(u,len));
  float dy=min(by-start,height-(by-start));
  float broken=smoothstep(-.4,.45,sin(uv.x*.77+hash(vec2(id,9.))*6.));
  float mortar=fineLine(dy,.012)*broken+fineLine(dx,.011)*.60;
  float jointVisibility=(1.-smoothstep(20.,88.,d))*(1.-protectedShadow*.95);
  tone-=min(mortar,1.)*.17*jointVisibility;
  float nearJoint=(1.-smoothstep(.01,.10,min(dx,dy)));
  float chip=pow(max(0.,sin(uv.x*37.+sin(uv.y*15.))*sin(uv.y*23.)),6.);
  tone-=nearJoint*chip*.08*jointVisibility;
 }
 if(tread){
  float nose=n.y>.6?min(vSize.z*.5-local.z,local.z+vSize.z*.5):vSize.y*.5-local.y;
  float edge=fineLine(nose-.016,.007);
  float nick=smoothstep(.74,.98,sin(vWorld.x*21.+sin(vWorld.z*8.))*.5+.5);
  float rim=1.-smoothstep(.016,.11,max(0.,nose));
  float wearFilter=1.-smoothstep(.03,.10,length(fwidth(vWorld)));
  tone-=edge*.18+rim*nick*.13*wearFilter;
 }
 if(column){
  float base=1.-smoothstep(.05,.65,local.y+vSize.y*.5);
  tone-=base*(.07+.06*max(0.,sin(vWorld.x*19.+vWorld.z*13.)))*(1.-protectedShadow);
 }
 // The rope is a quiet continuous volume, with no graphic sleeve pattern.
 if(abs(vForm.w-3.)<.1){tone=.18+.77*smoothstep(-.38,.72,dot(n,normalize(vec3(-.35,.9,-.2))));}
 // Oval metal links keep a light face and a definite shadow side.
 if(abs(vForm.w-4.)<.1){tone=.17+.71*smoothstep(-.3,.65,dot(n,normalize(vec3(-.45,.8,-.3))));}
 float depth=smoothstep(18.,155.,d);
 tone=mix(tone,.985,depth*.86*(1.-protectedShadow));
 tone=clamp(tone,.045,.985);
 gl_FragColor=vec4(vec3(tone),1.);
}`,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});}
// Screen-space stroke width on fixed world-space structural edges.
export function makeContours(edges,normals){
 const src=edges.attributes.position.array,count=src.length/6;
 const starts=new Float32Array(count*3),ends=new Float32Array(count*3),na=new Float32Array(count*3),nb=new Float32Array(count*3);
 for(let i=0;i<count;i++){starts.set(src.subarray(i*6,i*6+3),i*3);ends.set(src.subarray(i*6+3,i*6+6),i*3);na.set(normals.subarray(i*6,i*6+3),i*3);nb.set(normals.subarray(i*6+3,i*6+6),i*3);}
 const g=new THREE.InstancedBufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute([0,-1,0,1,-1,0,0,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3]);
 for(const [name,data] of Object.entries({aStart:starts,aEnd:ends,aNormalA:na,aNormalB:nb}))g.setAttribute(name,new THREE.InstancedBufferAttribute(data,3));g.instanceCount=count;
 const m=new THREE.ShaderMaterial({uniforms:{uViewport:{value:new THREE.Vector2(1920,1080)}},transparent:true,depthWrite:false,vertexShader:`
 attribute vec3 aStart;attribute vec3 aEnd;attribute vec3 aNormalA;attribute vec3 aNormalB;
 uniform vec2 uViewport;varying float vAcross;varying float vAlpha;varying float vWidth;
 float reservoir(vec3 p){float shaft=1.-smoothstep(-25.,-2.,p.y);float b=floor(mod(atan(p.x,p.z)+6.2831853,6.2831853)*18./6.2831853+.5);float l=floor((p.y+8.)/19.);float v=max((1.-step(.1,abs(b-10.)))*(1.-step(.1,abs(l))),(1.-step(.1,abs(b-12.)))*(1.-step(.1,abs(l-1.))));return max(shaft,step(46.5,length(p.xz))*v);}
 void main(){
 vec3 p=mix(aStart,aEnd,position.x),mid=(aStart+aEnd)*.5;
 vec4 a=projectionMatrix*viewMatrix*vec4(aStart,1.),b=projectionMatrix*viewMatrix*vec4(aEnd,1.);
 if(a.w<.1||b.w<.1){gl_Position=vec4(2.,2.,2.,1.);vAlpha=0.;vAcross=0.;vWidth=1.;return;}
 vec3 view=normalize(cameraPosition-mid);float facingA=dot(aNormalA,view),facingB=dot(aNormalB,view);
 float silhouette=1.-smoothstep(-.06,.045,facingA*facingB);
 float d=length(cameraPosition-p),near=1.-smoothstep(9.,65.,d);
 float width=mix(.38,1.75,near)*mix(.58,1.,silhouette);
 vec2 delta=(b.xy/b.w-a.xy/a.w)*uViewport;vec2 perp=normalize(vec2(-delta.y,delta.x));
 vec4 clip=mix(a,b,position.x);clip.xy+=perp*position.y*(width+1.)/uViewport*clip.w;
 gl_Position=clip;vAcross=position.y;vWidth=width;
 vAlpha=mix(.05,.83,near)*mix(.37,1.,silhouette)*(1.-reservoir(p)*.94);
 }`,fragmentShader:`varying float vAcross;varying float vAlpha;varying float vWidth;void main(){float coverage=1.-smoothstep(vWidth/(vWidth+1.),1.,abs(vAcross));gl_FragColor=vec4(vec3(.055),vAlpha*coverage);}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;return mesh;
}
