import {ActiveRouteClock} from './clock.mjs';

/** No artwork import, UI, input listeners, quality decisions or alternate route. */
export function mountAmbientShell({mount, allowedParentOrigins, loadAdapter, startSeconds = 0}) {
  let parentOrigin;
  try { parentOrigin = new URL(document.referrer).origin; } catch { return () => {}; }
  if (parent === window || !allowedParentOrigins.includes(parentOrigin)) return () => {};
  const events = new AbortController();
  let parentVisible = false, intersecting = false, suspended = false, ended = false;
  let loading = false, adapterModule = null, mounting = false, adapter = null;
  let clock = null, firstSubmitted = false, ready = false, adapterActive = null;
  let size = null, sizeDirty = true;
  // The locked lighting payload measured 58.5 s on a protected cold preview.
  // Bound active loading to 75 s; hidden/offscreen time does not spend this budget.
  let deadline = null, timerStarted = null, remaining = 75000;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const post = type => parent.postMessage({type: 'tower-ambient:' + type, version: 1}, parentOrigin);
  const active = () => !ended && !suspended && parentVisible && intersecting && !document.hidden &&
    !motion.matches && connection?.saveData !== true;
  const applySize = () => {
    if (adapter && size && sizeDirty && active()) { adapter.resize(size); sizeDirty = false; }
  };
  const dispose = () => {
    if (ended) return;
    ended = true; clock?.stop(); events.abort(); clearTimeout(deadline);
    observer.disconnect(); sizes.disconnect(); adapter?.dispose(); adapter = null;
  };
  const fail = () => { if (!ended) post('error'); dispose(); };
  const sync = () => {
    if (ended) return;
    if (motion.matches || connection?.saveData === true) { fail(); return; }
    const running = active();
    if (running && !ready && deadline === null) {
      timerStarted = performance.now(); deadline = setTimeout(fail, Math.max(0, remaining));
    } else if (!running || ready) {
      clearTimeout(deadline); deadline = null;
      if (timerStarted !== null) remaining -= performance.now() - timerStarted;
      timerStarted = null;
    }
    if (adapter) {
      applySize();
      if (adapterActive !== running) { adapterActive = running; adapter.setActive(running); }
      clock.setActive(running);
    } else if (running && size && size.width > 0 && size.height > 0 && !mounting) {
      if (!adapterModule) {
        if (!loading) {
          loading = true;
          Promise.resolve().then(loadAdapter).then(module => {
            if (ended) return;
            loading = false; adapterModule = module; sync();
          }).catch(fail);
        }
        return;
      }
      mounting = true;
      Promise.resolve().then(() => adapterModule.createAdapter({mount, signal: events.signal, initialQuality: 1, onFatal: fail})).then(instance => {
        if (!instance) return;
        if (ended) { instance.dispose(); return; }
        adapter = instance;
        clock = new ActiveRouteClock((time, frame) => {
          try {
            adapter.renderAt(time, frame);
            if (!firstSubmitted) {
              firstSubmitted = true;
              Promise.resolve(adapter.completeFirstFrame()).then(() => {
                if (!ended && !ready) { ready = true; clearTimeout(deadline); deadline = null; post('ready'); }
              }, fail);
            }
          } catch { fail(); }
        }, {startSeconds});
        sync();
      }).catch(fail);
    }
  };
  const observer = new IntersectionObserver(entries => {
    intersecting = entries.some(e => e.isIntersecting && e.intersectionRatio > 0); sync();
  });
  const sizes = new ResizeObserver(entries => {
    const {width, height} = entries[0].contentRect;
    // Defensive contain: never crop if a containing layout violates 16:9.
    const fittedWidth = Math.min(width, height * 16 / 9);
    const next = {width: fittedWidth, height: fittedWidth * 9 / 16, devicePixelRatio: devicePixelRatio || 1};
    if (JSON.stringify(next) !== JSON.stringify(size)) { size = next; sizeDirty = true; }
    sync();
  });
  const signal = events.signal;
  addEventListener('message', event => {
    if (event.source !== parent || event.origin !== parentOrigin || event.data?.version !== 1) return;
    if (event.data.type === 'tower-ambient:abort') { fail(); return; }
    if (event.data.type === 'tower-ambient:visibility' && typeof event.data.visible === 'boolean') {
      parentVisible = event.data.visible; sync();
    }
  }, {signal});
  document.addEventListener('visibilitychange', sync, {signal});
  motion.addEventListener('change', sync, {signal});
  connection?.addEventListener('change', sync, {signal});
  addEventListener('pagehide', event => {
    suspended = true; sync();
    if (!event.persisted) dispose();
  }, {signal});
  addEventListener('pageshow', () => { suspended = false; post('request-visibility'); sync(); }, {signal});
  observer.observe(mount); sizes.observe(mount);
  post('request-visibility');
  return dispose;
}
