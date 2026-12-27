// Turns microphone sound into notes: [{ start, end (seconds), midi (fractional), level }]. No DOM, nothing is stored.
// For one note at a time (strings, winds, voice). Feed it blocks of samples with push().
const HOP = 0.01;            // seconds between pitch readings
const LOW = 60, HIGH = 2000; // Hz
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];

// Low-pass filter that takes the metronome click (4500 Hz) out of the microphone sound
function lowpass(rate, hz = 1500) {
  const w = 2 * Math.PI * hz / rate, k = Math.sin(w) / Math.SQRT2, c = Math.cos(w), a0 = 1 + k;
  const b = (1 - c) / 2 / a0, a1 = -2 * c / a0, a2 = (1 - k) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => {
    const y = b * (x + 2 * x1 + x2) - a1 * y1 - a2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

export class Hearing {
  // struck = piano: every note starts with a jump in level and then dies away
  constructor(sampleRate, struck = false) {
    this.struck = struck;
    this.step = Math.max(1, Math.round(sampleRate / 24000)); // work at about 24 kHz
    this.rate = sampleRate / this.step;
    this.maxLag = Math.ceil(this.rate / LOW);
    this.minLag = Math.floor(this.rate / HIGH);
    this.win = Math.round(this.rate * 0.035);
    this.size = this.win + this.maxLag + 1;
    this.hop = Math.round(this.rate * HOP);
    this.buf = new Float32Array(0);
    this.lp1 = lowpass(sampleRate); this.lp2 = lowpass(sampleRate);
    this.acc = 0; this.accN = 0;
    this.pos = 0;        // time of buf[0], in samples
    this.floor = 0.01;   // room noise
    this.notes = [];     // finished notes
    this.cur = null;     // the note sounding now
    this.lastSound = 0;
  }
  get time() { return (this.pos + this.buf.length) / this.rate; }

  push(block) {
    const out = new Float32Array(this.buf.length + Math.ceil(block.length / this.step) + 1);
    out.set(this.buf);
    let n = this.buf.length;
    for (const x of block) {
      this.acc += this.lp2(this.lp1(x));
      if (++this.accN === this.step) { out[n++] = this.acc / this.step; this.acc = 0; this.accN = 0; }
    }
    let at = 0;
    while (at + this.size <= n) { this.frame(out.subarray(at, at + this.size), (this.pos + at + this.size / 2) / this.rate); at += this.hop; }
    this.buf = out.slice(at, n);
    this.pos += at;
  }

  frame(x, t) {
    let e = 0;
    const mid = this.maxLag >> 1;
    for (let i = mid; i < mid + this.win; i++) e += x[i] * x[i];
    const level = Math.sqrt(e / this.win);
    this.floor = Math.min(this.floor * 1.0005, Math.max(level, 0.0003));
    const gate = Math.min(0.012, Math.max(0.0025, this.floor * 3));
    this.track(t, level, level > gate ? this.pitch(x) : null);
  }

  // YIN pitch detection; null when there is no clear pitch
  pitch(x) {
    const { win, maxLag, minLag } = this, d = this.d ||= new Float32Array(maxLag + 1);
    let sum = 0, best = 0;
    for (let lag = 1; lag <= maxLag; lag++) {
      let s = 0;
      for (let i = 0; i < win; i++) { const v = x[i] - x[i + lag]; s += v * v; }
      sum += s;
      d[lag] = sum ? s * lag / sum : 1;
    }
    for (let lag = minLag; lag < maxLag; lag++) {
      if (d[lag] < 0.15) { while (lag + 1 < maxLag && d[lag + 1] < d[lag]) lag++; best = lag; break; }
    }
    if (!best) {
      for (let lag = minLag; lag < maxLag; lag++) if (!best || d[lag] < d[best]) best = lag;
      if (d[best] > 0.3) return null;
    }
    const a = d[best - 1], b = d[best], c = d[best + 1], den = a - 2 * b + c;
    const lag = best + (den > 0 ? (a - c) / (2 * den) : 0);
    return 69 + 12 * Math.log2(this.rate / lag / 440);
  }

  // Group pitch readings into notes
  track(t, level, m) {
    const c = this.cur;
    if (m == null) {
      if (c && ++c.gap > 4) this.finish();
      return;
    }
    this.lastSound = t;
    if (!c) { this.cur = this.fresh(t, level, m); return; }
    c.gap = 0;
    const centre = median(c.m.slice(-15));
    if (Math.abs(m - centre) > 0.6) {
      // A new pitch counts once it holds for a few readings
      c.away.push([t, level, m]);
      if (c.away.length >= 4) {
        const away = c.away;
        this.finish(away[0][0]);
        const settled = median(away.map(a => a[2]));
        this.cur = this.fresh(away[0][0], level, settled);
      }
      return;
    }
    c.away = [];
    if (this.struck) {
      const low = Math.min(...c.recent);
      c.recent.push(level);
      if (c.recent.length > 6) c.recent.shift();
      if (t - c.start > 0.12 && level > low * 1.35) {
        this.finish(t - 0.02);
        this.cur = this.fresh(t - 0.02, level, m);
        return;
      }
      c.m.push(m); c.end = t; c.level = Math.max(c.level, level);
      return;
    }
    // The same pitch played again: the sound dips, then comes back
    c.recent.push(level);
    if (c.recent.length > 6) c.recent.shift();
    c.peak = Math.max(c.peak * 0.995, level);
    if (level < c.peak * 0.45) { if (!c.dip || level < c.dip.level) c.dip = { t, level }; }
    else if (c.dip && level > c.dip.level * 1.8 && level > c.peak * 0.6 && t - c.start > 0.1) {
      const at = c.dip.t;
      this.finish(at);
      this.cur = this.fresh(at, level, m);
      return;
    }
    c.m.push(m); c.end = t; c.level = Math.max(c.level, level);
  }
  fresh(t, level, m) { return { start: t, end: t, m: [m], level, peak: level, recent: [], away: [], gap: 0, dip: null }; }
  finish(end) {
    const n = this.make(this.cur, end);
    if (n) this.notes.push(n);
    this.cur = null;
  }
  make(c, end = c.end) {
    if (end - c.start < 0.07 || c.m.length < 5) return null;
    // Judge the pitch on the middle of the note, not on the slide into it
    const k = Math.floor(c.m.length * 0.2);
    return { start: c.start, end, midi: median(c.m.slice(k, c.m.length - k)), level: c.level };
  }
  // Everything heard so far, including the note still sounding
  all() {
    const now = this.cur && this.make(this.cur);
    return now ? [...this.notes, now] : [...this.notes];
  }
}
