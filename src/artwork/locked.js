import {finishRemediatedScene} from '../../study/remediation/scene.js';
import {installAntialias} from '../../study/integration/antialias.js';

// Both presentation shells use this one artwork module and the same finish.
// The ambient shell owns its clock; this module creates no animation loop.
export async function createLockedArtwork({signal, onFatal = () => {}} = {}) {
  const {loop: scene} = await import('../../.generated/stage2-final/renderer.js');
  const renderer = scene.renderer, canvas = renderer.domElement;
  let antialias, disposed = false, shaderFailure = null;
  const lost = event => { event.preventDefault(); if (!disposed) onFatal(new Error('WebGL context lost')); };
  canvas.addEventListener('webglcontextlost', lost);
  renderer.debug.onShaderError = () => { shaderFailure = new Error('Artwork shader failed'); };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    canvas.removeEventListener('webglcontextlost', lost);
    antialias?.dispose();
    scene.disposeVisibility?.();
    const seen = new Set(), release = item => {
      if (!item || seen.has(item)) return;
      seen.add(item); item.dispose?.();
    };
    for (const owner of [scene.tower, ...scene.assembly.rooms, scene.opened, scene.range, scene.walk, scene.early, scene.collar, scene.threshold, scene.sharedStair]) {
      owner.scene.traverse(object => {
        release(object.geometry);
        for (const material of [object.material].flat().filter(Boolean)) {
          for (const uniform of Object.values(material.uniforms || {})) if (uniform.value?.isTexture) release(uniform.value);
          release(material);
        }
      });
    }
    for (const auxiliary of [scene.portalScene, scene.clearScene,...(scene.visibilityApertures||[])]) auxiliary?.traverse(object => {
      release(object.geometry); for (const material of [object.material].flat().filter(Boolean)) release(material);
    });
    for (const owner of [scene.tower, ...scene.assembly.rooms, scene.opened, scene.range, scene.walk, scene.early, scene.collar, scene.threshold, scene.sharedStair]) release(owner.contours?.material);
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  };
  try {
    signal?.throwIfAborted();
    await finishRemediatedScene(scene, {assetsBase: new URL(__TOWER_LIGHT_BASE__, location.origin)});
    signal?.throwIfAborted();
    antialias = await installAntialias(scene);
    signal?.throwIfAborted();
    return {scene, dispose, assertHealthy() {
      if (shaderFailure) throw shaderFailure;
      if (disposed || renderer.getContext().isContextLost()) throw new Error('Artwork context unavailable');
    }};
  } catch (error) { dispose(); throw error; }
}
