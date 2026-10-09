import {createLockedArtwork} from '../artwork/locked.js';
import {AdaptiveQuality} from '../../.generated/public/quality.js';
import {RenderMeter} from '../../.generated/public/meter.js';

// Presentation adapter only: no input handlers, route copy, look offset or RAF.
export async function createAdapter({mount, signal, onFatal}) {
  const artwork = await createLockedArtwork({signal, onFatal});
  const {scene} = artwork, renderer = scene.renderer, canvas = renderer.domElement;
  const gl = renderer.getContext(), quality = new AdaptiveQuality();
  const originalSize = renderer.setSize.bind(renderer), draw = scene.renderAt.bind(scene);
  let size = null, active = false, disposed = false, generation = 0, submitted = false, sizing = false;
  canvas.setAttribute('aria-hidden', 'true'); canvas.setAttribute('inert', '');
  canvas.tabIndex = -1; mount.append(canvas);
  const buffer = () => ({width: Math.max(1, Math.round(size.width * quality.scale)), height: Math.max(1, Math.round(size.height * quality.scale))});
  renderer.setSize = function(width, height, updateStyle) {
    if (!sizing) return originalSize(width, height, updateStyle);
    const b = buffer(); return originalSize(b.width, b.height, false);
  };
  const meter = new RenderMeter(gl, sample => {
    if (sample.needsFallback && sample.generation === generation && active && quality.phase === 'monitoring') {
      quality.record(sample.submitMs + sample.gpuMs, performance.now(), sample.sceneTime);
    }
  });
  const reset = reason => { generation++; meter.clear(); quality.reset(reason); };
  return {
    resize(next) {
      size = next;
      canvas.style.width = next.width + 'px'; canvas.style.height = next.height + 'px';
      reset('viewport change');
    },
    setActive(next) { if (next !== active) { active = next; reset(next ? 'resume' : 'paused'); } },
    renderAt(time, {now, intervalMs}) {
      if (!active || disposed || !size) return;
      artwork.assertHealthy();
      const probe = quality.shouldSample(now) ? meter.begin({at: now, sceneTime: time, scale: quality.scale, viewport: size, buffer: buffer(), generation, frameIntervalMs: intervalMs}) : null;
      sizing = true;
      try { draw(time, size.width, size.height); }
      finally { sizing = false; }
      artwork.assertHealthy(); submitted = true;
      if (probe) { const sample = meter.end(probe); if (sample.completedMs !== null) quality.record(sample.completedMs, now, time); }
    },
    completeFirstFrame() {
      artwork.assertHealthy();
      if (!submitted || !canvas.width || !canvas.height) throw new Error('No artwork frame submitted');
      // Reading the actual framebuffer blocks until the real GPU draw completes.
      // A non-uniform opaque image rejects a clear-only / blank first frame.
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw new Error('First frame readback failed');
      let low = 255, high = 0, opaque = 0;
      for (let i = 0; i < pixels.length; i += 64) { low = Math.min(low, pixels[i]); high = Math.max(high, pixels[i]); if (pixels[i + 3] === 255) opaque++; }
      if (high - low < 16 || opaque < pixels.length / 64 * .99) throw new Error('First frame has no valid architectural image');
    },
    dispose() {
      if (disposed) return;
      disposed = true; active = false; meter.clear(); renderer.setSize = originalSize; artwork.dispose();
    }
  };
}
