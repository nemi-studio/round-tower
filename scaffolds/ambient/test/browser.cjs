const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const root = path.resolve(__dirname, '..'), snippet = fs.readFileSync(path.join(root, 'webflow-embed.html'), 'utf8');
const host = 'https://nemi-ambient-scaffold.example.invalid', child = 'https://tower-ambient-scaffold.example.invalid';
const engine = process.argv.includes('--webkit') ? 'webkit' : 'chrome';
const results = {engine, kind: 'Non-rendering scaffold only; no artwork or performance qualification', checks: [], errors: []};
const check = (name, value) => { assert.ok(value, name); results.checks.push(name); };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
(async () => {
  const browser = await (engine === 'webkit' ? webkit.launch() : chromium.launch({channel: 'chrome'}));
  async function fixture(spec = {}) {
    const c = await browser.newContext({viewport: {width: spec.width || 1280, height: 900},
      hasTouch: !!spec.touch, isMobile: !!spec.touch, reducedMotion: spec.reduced ? 'reduce' : 'no-preference'});
    await c.addInitScript(spec => {
      const q = window.__fixture = {canvas: 0, contexts: 0, raf: new Set(), inputs: []};
      const create = Document.prototype.createElement, get = HTMLCanvasElement.prototype.getContext;
      Document.prototype.createElement = function(name, ...rest) { if (name.toLowerCase() === 'canvas') q.canvas++; return create.call(this, name, ...rest); };
      HTMLCanvasElement.prototype.getContext = function(type, ...rest) { if (/webgl/.test(type)) q.contexts++; return get.call(this, type, ...rest); };
      const request = window.requestAnimationFrame, cancel = window.cancelAnimationFrame;
      if (!spec.nativeRAF) {
        window.requestAnimationFrame = fn => { const id = request(now => { q.raf.delete(id); fn(now); }); q.raf.add(id); return id; };
        window.cancelAnimationFrame = id => { q.raf.delete(id); cancel(id); };
      }
      const add = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function(type, ...rest) { if (/^(pointer|mouse|touch|wheel|key)/.test(type)) q.inputs.push(type); return add.call(this, type, ...rest); };
      const conn = new EventTarget(); conn.saveData = !!spec.saveData;
      Object.defineProperty(navigator, 'connection', {value: conn, configurable: true});
      if (spec.noWebGL) Object.defineProperty(window, 'WebGL2RenderingContext', {value: undefined, configurable: true});
      if (spec.noObserver) Object.defineProperty(window, 'IntersectionObserver', {value: undefined, configurable: true});
    }, spec);
    const requests = [], page = await c.newPage();
    page.on('request', r => requests.push(r.url()));
    page.on('pageerror', e => results.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') results.errors.push(m.text()); });
    await c.route(child + '/**', async route => {
      const name = new URL(route.request().url()).pathname.slice(1);
      if (spec.noHandshake && name === 'frame.html') return route.fulfill({contentType: 'text/html', body: '<!doctype html><title>Silent test double</title>'});
      const file = path.join(root, name);
      assert.ok(['frame.html', 'frame.css', 'frame-entry.mjs', 'shell.mjs', 'clock.mjs', 'stub-adapter.mjs'].includes(name), 'No artwork or unexpected module request');
      let body = fs.readFileSync(file);
      if (spec.delayAdapter && name === 'stub-adapter.mjs') await sleep(500);
      if (spec.adapterFails && name === 'stub-adapter.mjs') body = Buffer.from("export async function createAdapter(){throw new Error('Simulated adapter failure')}");
      await route.fulfill({contentType: name.endsWith('.mjs') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html', body});
    });
    await c.route(host + '/', route => route.fulfill({contentType: 'text/html', body:
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><style>body{margin:0}</style><a id="before" href="#after">Before artwork</a>' +
      (spec.offscreen ? '<div style="height:1800px"></div>' : '') + snippet + '<a id="after" href="#before">After artwork</a><div style="height:1800px"></div>'}));
    await page.goto(host + '/');
    return {c, page, requests};
  }
  try {
    for (const spec of [{name: '390px touch', width: 390, touch: true}, {name: '844px landscape touch', width: 844, touch: true},
      {name: '700px fine pointer', width: 700}, {name: '767px breakpoint', width: 767}, {name: 'reduced motion', reduced: true},
      {name: 'Save-Data', saveData: true}, {name: 'missing WebGL2 API', noWebGL: true}, {name: 'missing observer', noObserver: true}]) {
      const {c, page, requests} = await fixture(spec); await sleep(150);
      check(spec.name + ': poster, no iframe or child requests', await page.locator('iframe').count() === 0 && !requests.some(x => x.startsWith(child)) && await page.locator('img').evaluate(i => i.complete && i.naturalWidth === 1920));
      check(spec.name + ': zero canvas / GPU context', await page.evaluate(() => __fixture.canvas === 0 && __fixture.contexts === 0));
      await page.setViewportSize({width: 1440, height: 900}); await sleep(100);
      check(spec.name + ': initial refusal remains poster-only until reload', await page.locator('iframe').count() === 0);
      await c.close();
    }
    const f = await fixture({offscreen: true}); await sleep(100);
    check('Offscreen initial mount makes no child request', !f.requests.some(x => x.startsWith(child)));
    await f.page.locator('[data-tower-ambient]').scrollIntoViewIfNeeded();
    await f.page.waitForFunction(() => document.querySelector('iframe')?.style.opacity === '1', null, {polling: 20});
    const frame = f.page.frames().find(x => x.url().startsWith(child));
    const info = () => frame.evaluate(() => ({time: +document.querySelector('#ambient').dataset.time, draws: +document.querySelector('#ambient').dataset.draws,
      pending: __fixture.raf.size, canvas: __fixture.canvas, contexts: __fixture.contexts, inputs: __fixture.inputs}));
    let a = await info(); await sleep(80); let b = await info();
    check('Trusted cross-origin handshake starts one time-only adapter', b.draws > a.draws && await f.page.locator('iframe').count() === 1);
    check('Test route imports no artwork and creates zero GPU/canvas resources', b.canvas === 0 && b.contexts === 0 && f.requests.every(x => x.startsWith(host) || x.startsWith(child)));
    check('Child installs no public input handlers', b.inputs.length === 0);
    check('Iframe is decorative and non-interactive', await f.page.locator('iframe').evaluate(e => e.tabIndex === -1 && e.inert && e.getAttribute('aria-hidden') === 'true' && getComputedStyle(e).pointerEvents === 'none' && e.referrerPolicy === 'strict-origin-when-cross-origin'));
    check('Only the surrounding page has focusable controls', await f.page.locator('a,button,input').count() === 2 && await frame.locator('a,button,input,canvas').count() === 0);
    check('Poster retains an uncropped 16:9 rectangle', await f.page.locator('img').evaluate(e => Math.abs(e.clientWidth / e.clientHeight - 16/9) < .01 && getComputedStyle(e).objectFit === 'contain'));
    await f.page.evaluate(() => scrollTo(0, 0)); await sleep(180); a = await info(); await sleep(140); b = await info();
    check('Offscreen: exact time retained, zero pending RAF', a.time === b.time && a.draws === b.draws && b.pending === 0);
    await frame.evaluate(() => dispatchEvent(new MessageEvent('message', {origin: 'https://evil.example', source: parent, data: {type: 'tower-ambient:visibility', version: 1, visible: true}})));
    await frame.evaluate(() => dispatchEvent(new MessageEvent('message', {origin: document.referrer.slice(0,-1), source: window, data: {type: 'tower-ambient:visibility', version: 1, visible: true}})));
    await sleep(100); check('Forged visibility messages cannot start a paused child', (await info()).draws === b.draws);
    await f.page.locator('[data-tower-ambient]').scrollIntoViewIfNeeded(); await sleep(200); b = await info();
    check('Re-entry resumes without hidden-time jump or iframe navigation', b.time > a.time && b.time - a.time < .5 && f.requests.filter(x => x === child + '/frame.html').length === 1);
    await f.page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(100); a = await info(); await sleep(100); b = await info();
    check('Parent tab-hidden contract freezes child and scheduling', a.time === b.time && b.pending === 0);
    await f.page.evaluate(() => { Object.defineProperty(document, 'hidden', {value: false, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(100);
    await frame.evaluate(() => { Object.defineProperty(document, 'hidden', {value: true, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(80); a = await info(); await sleep(100); b = await info();
    check('Child independently respects document visibility', a.time === b.time && b.pending === 0);
    await frame.evaluate(() => { Object.defineProperty(document, 'hidden', {value: false, configurable: true}); document.dispatchEvent(new Event('visibilitychange')); });
    await f.page.evaluate(() => dispatchEvent(new MessageEvent('message', {origin: 'https://tower-ambient-scaffold.example.invalid', source: window, data: {type: 'tower-ambient:error', version: 1}})));
    check('Parent rejects messages from a different frame/window', await f.page.locator('iframe').count() === 1);
    await f.page.evaluate(() => dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true}))); await sleep(100); a = await info();
    check('BFCache pagehide pauses without removing iframe', a.pending === 0 && await f.page.locator('iframe').count() === 1);
    await f.page.evaluate(() => dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}))); await sleep(100);
    check('BFCache pageshow resumes the same instance', (await info()).draws > a.draws);
    await f.page.setViewportSize({width: 1000, height: 900}); await sleep(100);
    check('Host resize reaches adapter at canonical aspect', await frame.locator('#ambient').evaluate(e => { const s = JSON.parse(e.dataset.size); return Math.abs(s.width/s.height-16/9)<1e-9 && s.width === 1000; }));
    await f.page.emulateMedia({reducedMotion: 'reduce'}); await sleep(100);
    check('Preference invalidation removes iframe and keeps poster', await f.page.locator('iframe').count() === 0 && await f.page.locator('img').isVisible());
    await f.page.emulateMedia({reducedMotion: 'no-preference'}); await sleep(100);
    check('No automatic retry after invalidation', await f.page.locator('iframe').count() === 0);
    await f.c.close();
    const slow = await fixture({offscreen: true, delayAdapter: true});
    await slow.page.locator('[data-tower-ambient]').scrollIntoViewIfNeeded();
    while (!slow.requests.some(x => x.endsWith('/stub-adapter.mjs'))) await sleep(10);
    await slow.page.evaluate(() => scrollTo(0, 0)); await sleep(650);
    const delayedFrame = slow.page.frames().find(x => x.url().startsWith(child));
    check('Late module load while hidden does not initialize the adapter', await delayedFrame.locator('#ambient').evaluate(e => !e.dataset.scaffoldOnly));
    check('Late hidden load schedules no RAF', await delayedFrame.evaluate(() => __fixture.raf.size === 0));
    await slow.page.locator('[data-tower-ambient]').scrollIntoViewIfNeeded();
    await delayedFrame.waitForFunction(() => document.querySelector('#ambient').dataset.draws > 0, null, {polling: 20});
    check('Resume initializes the already-loaded module once', slow.requests.filter(x => x.endsWith('/stub-adapter.mjs')).length === 1);
    await slow.c.close();
    for (const type of ['data', 'width', 'dispose', 'failure']) {
      const f = await fixture({adapterFails: type === 'failure'});
      if (type === 'failure') { await sleep(350); check('Adapter import/init failure keeps poster and removes frame', await f.page.locator('iframe').count() === 0 && f.requests.filter(x => x === child + '/frame.html').length === 1); }
      else {
        await f.page.waitForFunction(() => document.querySelector('iframe')?.style.opacity === '1', null, {polling: 20});
        if (type === 'data') await f.page.evaluate(() => { navigator.connection.saveData = true; navigator.connection.dispatchEvent(new Event('change')); });
        if (type === 'width') await f.page.setViewportSize({width: 700, height: 900});
        if (type === 'dispose') await f.page.locator('[data-tower-ambient]').dispatchEvent('tower-ambient:dispose');
        await sleep(100); check(type + ' teardown removes frame, preserves poster', await f.page.locator('iframe').count() === 0 && await f.page.locator('img').count() === 1);
      }
      await f.c.close();
    }
    const silent = await fixture({noHandshake: true});
    await silent.page.waitForSelector('iframe'); await silent.page.clock.install();
    // Timers installed before clock installation are deliberately not used: restart a fresh page.
    await silent.page.reload(); await silent.page.waitForSelector('iframe'); await silent.page.clock.runFor(30100);
    check('Missing readiness times out once and leaves poster', await silent.page.locator('iframe').count() === 0);
    await silent.c.close();
    const direct = await fixture({offscreen: true});
    await direct.page.goto(child + '/frame.html'); await sleep(100);
    check('Direct test-frame visit cannot load or start an adapter', !direct.requests.some(x => x.endsWith('/stub-adapter.mjs')) && await direct.page.locator('#ambient').evaluate(e => !e.dataset.scaffoldOnly));
    check('Direct frame remains input-free and GPU-free', await direct.page.evaluate(() => __fixture.canvas === 0 && __fixture.contexts === 0 && __fixture.raf.size === 0));
    await direct.c.close();
    const native = await fixture({nativeRAF: true});
    await native.page.waitForFunction(() => document.querySelector('iframe')?.style.opacity === '1', null, {polling: 20});
    const nativeChild = native.page.frames().find(x => x.url().startsWith(child));
    check('Native unwrapped browser RAF initializes and advances', await nativeChild.locator('#ambient').evaluate(e => Number(e.dataset.draws) > 0));
    await native.c.close();
    check('No uncaught errors or console errors', results.errors.length === 0);
  } finally {
    fs.writeFileSync(path.join(root, 'test', engine + '-results.json'), JSON.stringify(results, null, 2));
    await browser.close();
  }
  console.log(JSON.stringify({engine, checks: results.checks.length, errors: results.errors}));
})().catch(error => { console.error(error); process.exitCode = 1; });
