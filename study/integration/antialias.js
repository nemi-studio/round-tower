import * as THREE from 'three';
import {SMAAPass} from './vendor/postprocessing/SMAAPass.js';

// Spatial SMAA after the existing MSAA resolve. Copying the completed canvas
// preserves its color encoding and the original depth/stencil portal pipeline.
// Every intermediate is cleared each frame; there is no jitter or history.
export async function installAntialias(loop){
 const renderer=loop.renderer,original=loop.renderAt;
 const pass=new SMAAPass(1,1),savedColor=new THREE.Color();
 await Promise.all([pass.areaTexture.image.decode(),pass.searchTexture.image.decode()]);
 pass.areaTexture.needsUpdate=pass.searchTexture.needsUpdate=true;
 pass.clear=true;pass.renderToScreen=true;
 for(const material of [pass.materialEdges,pass.materialWeights,pass.materialBlend]){
  material.depthTest=false;material.depthWrite=false;material.toneMapped=false;
 }
 let texture=null,w=0,h=0;
 loop.renderAt=function(...args){
  const result=original.apply(this,args),canvas=renderer.domElement;
  if(w!==canvas.width||h!==canvas.height){
   w=canvas.width;h=canvas.height;texture?.dispose();
   texture=new THREE.FramebufferTexture(w,h);
   texture.minFilter=texture.magFilter=THREE.LinearFilter;
   texture.generateMipmaps=false;texture.colorSpace=THREE.NoColorSpace;
   pass.setSize(w,h);
  }
  renderer.copyFramebufferToTexture(texture);
  renderer.getClearColor(savedColor);const alpha=renderer.getClearAlpha();
  renderer.setClearColor(0,0);
  try{pass.render(renderer,null,{texture});}
  finally{renderer.setRenderTarget(null);renderer.setClearColor(savedColor,alpha);}
  return result;
 };
 return {dispose(){loop.renderAt=original;texture?.dispose();pass.dispose();}};
}
