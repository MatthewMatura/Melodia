// Note-entry edits on the score model. No DOM here.
// Time is counted in ticks: 128 to a whole note. A position is { bar, t } (t = ticks from the barline).
// Every bar always adds up to exactly one bar: writing a note overwrites what it covers and fills gaps with rests.
import { barTicks, evTicks, pitchParts, alterInKey, midi, viewClef } from './score.js';

const STEPS = 'CDEFGAB';
const ALTER = { '-2': 'bb', '-1': 'b', 0: '', 1: '#', 2: '##' };
const makePitch = (dia, alter) => STEPS[((dia % 7) + 7) % 7] + ALTER[alter] + Math.floor(dia / 7);
export const diatonic = p => { const { step, oct } = pitchParts(p); return oct * 7 + STEPS.indexOf(step); };

export const barRest = () => ({ p: null, bar: true });
export const nBars = s => s.parts[0].measures.length;

// The event that covers a position: { ev, i, t } (t = where it starts)
export function eventAt(s, part, pos) {
  const bar = s.parts[part].measures[pos.bar];
  if (!bar) return null;
  let t = 0;
  for (let i = 0; i < bar.length; i++) {
    const n = evTicks(s, bar[i]);
    if (pos.t < t + n) return { ev: bar[i], i, t };
    t += n;
  }
  return null;
}
export const startOf = (s, part, bar, i) =>
  ({ bar, t: s.parts[part].measures[bar].slice(0, i).reduce((n, ev) => n + evTicks(s, ev), 0) });

export const cmp = (a, b) => a.bar - b.bar || a.t - b.t;
export function next(s, part, pos) {
  const e = eventAt(s, part, pos);
  if (!e) return null;
  const t = e.t + evTicks(s, e.ev);
  return t < barTicks(s) ? { bar: pos.bar, t } : { bar: pos.bar + 1, t: 0 };
}
export function prev(s, part, pos) {
  if (pos.t > 0) return { bar: pos.bar, t: eventAt(s, part, { bar: pos.bar, t: pos.t - 1 }).t };
  return pos.bar > 0 ? { bar: pos.bar - 1, t: eventAt(s, part, { bar: pos.bar - 1, t: barTicks(s) - 1 }).t } : null;
}
// All events from a to b (inclusive), in order: [{ bar, t, ev }]
export function range(s, part, a, b) {
  const out = [];
  for (let p = a; p && p.bar < nBars(s) && cmp(p, b) <= 0; p = next(s, part, p)) out.push({ ...p, ev: eventAt(s, part, p).ev });
  return out;
}

// A length in ticks -> written values. One value if possible, otherwise split where the beats fall.
function values(len, start, single) {
  if (single) for (let dur = 1; dur <= 64; dur *= 2) {
    if (128 / dur === len) return [{ dur, dots: 0 }];
    if (192 / dur === len && dur < 64) return [{ dur, dots: 1 }];
  }
  const out = [];
  while (len > 0) {
    let v = 128;
    while (v > len || start % v) v /= 2;
    out.push({ dur: 128 / v, dots: 0 });
    len -= v; start += v;
  }
  return out;
}
const rests = (len, start) => values(len, start, false).map(v => ({ p: null, ...v }));

// Write a note (or a rest, p = null) of `len` ticks at a position. Long notes run over the barline with ties.
// Returns the position just after it.
export function write(s, part, pos, p, len, tie = false) {
  const full = barTicks(s);
  let { bar, t } = pos;
  while (len > 0) {
    if (bar >= nBars(s)) addBar(s, nBars(s));
    const take = Math.min(len, full - t), end = t + take;
    const old = s.parts[part].measures[bar], out = [];
    len -= take;
    let at = 0, done = false;
    const put = () => {
      if (!p && take === full) out.push(barRest());
      else {
        const vs = values(take, t, true);
        vs.forEach((v, k) => out.push({ p, ...v, ...(p && (k < vs.length - 1 || len > 0 || tie) ? { tie: true } : {}) }));
      }
      done = true;
    };
    for (const ev of old) {
      const a = at, b = at + evTicks(s, ev);
      at = b;
      if (b <= t) { out.push(ev); continue; }
      if (!done) put();
      if (a >= end) out.push(ev);
      else if (b > end) out.push(...rests(b - end, end));
    }
    s.parts[part].measures[bar] = out;
    t = end;
    if (t === full) { bar++; t = 0; }
  }
  fixTies(s);
  return { bar, t };
}

// A tie only holds between two neighbouring notes of the same pitch
function fixTies(s) {
  for (const part of s.parts) {
    const all = part.measures.flat();
    all.forEach((ev, i) => { if (ev.tie && !(ev.p && all[i + 1]?.p === ev.p)) delete ev.tie; });
  }
}

export function erase(s, part, a, b) {
  const evs = range(s, part, a, b);
  for (const { ev } of evs) { ev.p = null; delete ev.tie; }
  for (const bar of new Set(evs.map(e => e.bar))) {
    if (s.parts[part].measures[bar].every(ev => !ev.p)) s.parts[part].measures[bar] = [barRest()];
  }
  fixTies(s);
}

export const addBar = (s, at) => s.parts.forEach(p => p.measures.splice(at, 0, [barRest()]));
export function deleteBars(s, from, to) {
  s.parts.forEach(p => {
    p.measures.splice(from, to - from + 1);
    if (!p.measures.length) p.measures.push([barRest()]);
  });
  fixTies(s);
}

// The accidental a plain note gets: one already used in this bar, or the key signature's
function alterFor(s, part, pos, dia) {
  let alter = alterInKey(s.key, STEPS[((dia % 7) + 7) % 7]), t = 0;
  for (const ev of s.parts[part].measures[pos.bar] || []) {
    if (t >= pos.t) break;
    if (ev.p && diatonic(ev.p) === dia) alter = pitchParts(ev.p).alter;
    t += evTicks(s, ev);
  }
  return alter;
}
const LOW = 0, HIGH = 9 * 7 + 6; // C0 to B9
export const pitchFor = (s, part, pos, dia) => {
  const d = Math.min(HIGH, Math.max(LOW, dia));
  return makePitch(d, alterFor(s, part, pos, d));
};

// Bottom staff line of a clef, as a diatonic number
export function clefBottom(clef) {
  const ref = { G: 4 * 7 + 4, F: 3 * 7 + 3, C: 4 * 7 }[clef[0]];
  return ref - 2 * (clef[1] - 1);
}

// A typed letter goes in the octave nearest to the note before it (or the middle of the staff)
export function pitchForLetter(s, part, pos, letter) {
  let near = clefBottom(viewClef(s.parts[part])) + 4;
  for (let p = prev(s, part, pos); p; p = prev(s, part, p)) {
    const { ev } = eventAt(s, part, p);
    if (ev.p) { near = diatonic(ev.p); break; }
  }
  let d = STEPS.indexOf(letter) + 7 * Math.floor(near / 7);
  if (d - near > 3) d -= 7;
  if (near - d > 3) d += 7;
  return pitchFor(s, part, pos, d);
}

// Change the pitch of the selected notes; notes tied to them follow. fn(pitch, pos) -> pitch
export function repitch(s, part, a, b, fn) {
  const all = range(s, part, { bar: 0, t: 0 }, { bar: nBars(s), t: 0 });
  const done = new Set();
  all.forEach((e, i) => {
    if (!e.ev.p || done.has(i) || cmp(e, a) < 0 || cmp(e, b) > 0) return;
    let from = i, to = i;
    while (from > 0 && all[from - 1].ev.tie) from--;
    while (all[to].ev.tie && all[to + 1]) to++;
    const p = fn(all[from].ev.p, all[from]);
    for (let k = from; k <= to; k++) { all[k].ev.p = p; done.add(k); }
  });
  fixTies(s);
}
export const shift = (s, part, steps) => (p, pos) => {
  const d = diatonic(p) + steps;
  if (d < LOW || d > HIGH) return p;
  return steps % 7 ? pitchFor(s, part, pos, d) : makePitch(d, pitchParts(p).alter);
};
export const setAlter = alter => p => makePitch(diatonic(p), alter);

// Move a pitch by an interval [steps, semitones]
export function transpose(p, [steps, semis]) {
  const d = diatonic(p) + steps;
  const alter = midi(p) + semis - midi(makePitch(d, 0));
  if (Math.abs(alter) <= 2) return makePitch(d, alter);
  // Too many sharps or flats: spell it from the neighbouring step
  const d2 = d + Math.sign(alter);
  return makePitch(d2, midi(p) + semis - midi(makePitch(d2, 0)));
}

export function setKey(s, key, moveNotes) {
  const fifths = key - s.key;
  s.key = key;
  if (!fifths || !moveNotes) return;
  // The shorter way, up or down
  let semis = ((fifths * 7) % 12 + 12) % 12;
  if (semis > 6) semis -= 12;
  let steps = ((fifths * 4) % 7 + 7) % 7;
  if (Math.abs(steps - 7 - semis * 7 / 12) < Math.abs(steps - semis * 7 / 12)) steps -= 7;
  for (const part of s.parts) for (const ev of part.measures.flat()) if (ev.p) ev.p = transpose(ev.p, [steps, semis]);
}

// Change the time signature and flow the music into bars of the new length
export function setTime(s, time) {
  const old = barTicks(s), total = old * nBars(s);
  const runs = s.parts.map(part => {
    const out = [];
    let tied = false;
    for (const ev of part.measures.flat()) {
      const len = evTicks(s, ev), last = out.at(-1);
      if (last && (tied || (!ev.p && !last.p))) last.len += len;
      else out.push({ p: ev.p, len });
      tied = !!ev.tie;
    }
    if (out.length && !out.at(-1).p) out.pop(); // the new bars start out empty anyway
    return out;
  });
  s.time = time;
  if (barTicks(s) === old) return;
  for (const part of s.parts) part.measures = Array.from({ length: Math.ceil(total / barTicks(s)) }, () => [barRest()]);
  runs.forEach((run, i) => {
    let pos = { bar: 0, t: 0 };
    for (const { p, len } of run) pos = write(s, i, pos, p, len);
  });
}
