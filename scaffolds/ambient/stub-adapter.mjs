/** NON-ARTWORK TEST DOUBLE. Never include this file in an ambient release. */
export async function createAdapter({mount, signal, initialQuality}) {
  if (signal.aborted) throw new Error('Cancelled');
  mount.dataset.scaffoldOnly = 'true';
  mount.dataset.initialQuality = String(initialQuality);
  mount.dataset.draws = '0';
  return {
    renderAt(seconds) {
      // Observable test records only: no canvas, texture, camera or visual animation.
      mount.dataset.time = String(seconds);
      mount.dataset.draws = String(Number(mount.dataset.draws) + 1);
    },
    completeFirstFrame() { return Promise.resolve(); }, // Does NOT certify a GPU frame.
    resize(size) { mount.dataset.size = JSON.stringify(size); },
    setActive(active) { mount.dataset.active = String(active); },
    dispose() { mount.dataset.active = 'false'; mount.dataset.disposed = 'true'; }
  };
}
