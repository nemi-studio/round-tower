/** Presentation clock only. The adapter owns canonical route normalization and state. */
export class ActiveRouteClock {
  constructor(draw, {startSeconds = 0, request = callback => requestAnimationFrame(callback), cancel = id => cancelAnimationFrame(id)} = {}) {
    if (!Number.isFinite(startSeconds) || startSeconds < 0) throw new Error('Invalid internal start offset');
    this.draw = draw; this.request = request; this.cancel = cancel;
    this.time = startSeconds; this.origin = startSeconds;
    this.epoch = null; this.last = null; this.handle = null; this.active = false;
  }
  setActive(active) {
    if (active === this.active) return;
    this.active = active;
    if (!active) {
      if (this.handle !== null) this.cancel(this.handle);
      this.handle = null; this.epoch = null; this.last = null;
    } else {
      this.origin = this.time; this.epoch = null;
      this.handle = this.request(this.frame);
    }
  }
  frame = now => {
    this.handle = null;
    if (!this.active) return;
    if (this.epoch === null) this.epoch = now;
    this.time = this.origin + (now - this.epoch) / 1000;
    const intervalMs = this.last === null ? null : now - this.last;
    this.last = now;
    this.draw(this.time, {now, intervalMs});
    if (this.active) this.handle = this.request(this.frame);
  };
  stop() { this.setActive(false); }
}
