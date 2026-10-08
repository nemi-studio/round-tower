import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ActiveRouteClock} from '../clock.mjs';

function driver(startSeconds = 0) {
  let id = 0;
  const pending = new Map(), draws = [];
  const clock = new ActiveRouteClock((time, frame) => draws.push({time, ...frame}), {
    startSeconds, request: fn => { pending.set(++id, fn); return id; }, cancel: id => pending.delete(id)
  });
  const at = now => { const jobs = [...pending.values()]; pending.clear(); jobs.forEach(fn => fn(now)); };
  return {clock, draws, pending, at};
}
test('pause cancels scheduling; resume retains the exact route point without hidden-time catch-up', () => {
  const d = driver(15);
  d.clock.setActive(true); d.at(100); d.at(1100);
  assert.equal(d.draws.at(-1).time, 16);
  d.clock.stop(); assert.equal(d.pending.size, 0);
  d.at(901100); assert.equal(d.draws.length, 2);
  d.clock.setActive(true); d.at(901200);
  assert.equal(d.draws.at(-1).time, 16); assert.equal(d.draws.at(-1).intervalMs, null);
  d.at(902200); assert.equal(d.draws.at(-1).time, 17);
});
test('repeated visibility events retain one scheduler and normal physical pace', () => {
  const d = driver();
  for (let i = 0; i < 20; i++) d.clock.setActive(true);
  assert.equal(d.pending.size, 1);
  d.at(0); d.at(500); assert.equal(d.draws.at(-1).time, .5);
  assert.equal(d.pending.size, 1);
  d.clock.stop(); d.clock.stop(); assert.equal(d.pending.size, 0);
});
test('the presentation clock does not fork, shorten, clamp or normalize the canonical route', () => {
  const d = driver(43);
  d.clock.setActive(true); d.at(100); d.at(600100);
  assert.equal(d.draws.at(-1).time, 643);
  assert.equal(d.draws.at(-1).intervalMs, 600000);
});
test('invalid internal start offsets are rejected', () => {
  for (const value of [NaN, -1, Infinity]) assert.throws(() => driver(value));
});
test('a draw that stops the clock does not schedule another frame', () => {
  const d = driver(); d.clock.draw = () => d.clock.stop();
  d.clock.setActive(true); d.at(0); assert.equal(d.pending.size, 0);
});
