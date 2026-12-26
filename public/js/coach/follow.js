// Works out where in the music each heard note belongs, even when the player stops, goes back, skips or adds notes.
import { evTicks, midi } from '../score.js';

// The notes of one part, in order, with tied notes joined: [{ p, midi, start, len (ticks), bar, id }]
export function partNotes(score, part = 0) {
  const out = [];
  let t = 0, tied = false;
  score.parts[part].measures.forEach((evs, bar) => evs.forEach((ev, i) => {
    const len = evTicks(score, ev);
    if (ev.p) {
      if (tied) out.at(-1).len += len;
      else out.push({ p: ev.p, midi: midi(ev.p), start: t, len, bar: bar + 1, id: `n${part}-${bar}-${i}` });
    }
    tied = !!ev.tie;
    t += len;
  }));
  return out;
}

const pitchCost = (d, octaveOff) => {
  const a = Math.abs(d);
  return (a < 0.5 ? 0 : a < 1.5 ? 1 : 1.6) + (octaveOff ? 0.5 : 0);
};
const EXTRA = 1.3; // a heard note that isn't in the music

function run(music, heard, shift) {
  const J = music.length, N = heard.length;
  // How far note j is from what was heard, in semitones; the ear can be an octave off
  const diff = (i, j) => {
    const d = heard[i].midi - music[j].midi - shift, oct = Math.round(d / 12);
    return { d: d - 12 * oct, oct };
  };
  const step = (i, j, k) => {
    const gap = heard[i].start - heard[i - 1].end;
    if (k === j + 1) return 0;
    if (k === j) return gap < 0.25 && Math.abs(heard[i].midi - heard[i - 1].midi) < 0.6 ? 0.3 : 0.9;
    if (k > j) {
      // Repeated notes can run together into one long sound
      let same = true;
      for (let q = j + 1; q < k; q++) same &&= music[q].midi === music[j].midi;
      return same ? 0.3 * (k - j - 1) : Math.min(5, 1.2 + 0.5 * (k - j - 2));
    }
    return (gap > 0.5 ? 1.1 : 1.8) + 0.02 * (j - k);
  };
  let cost = new Array(J), back = [];
  for (let i = 0; i < N; i++) {
    const c = new Array(J), b = new Array(J);
    for (let k = 0; k < J; k++) {
      const { d, oct } = diff(i, k), pc = pitchCost(d, oct);
      let best = Infinity, from = null;
      if (!i) { best = pc + (k ? 1 + 0.1 * k : 0); from = { j: -1, hit: true }; if (EXTRA + 0.1 * k < best && !k) { best = EXTRA; from = { j: -1, hit: false }; } }
      else {
        for (let j = 0; j < J; j++) { const v = cost[j] + step(i, j, k) + pc; if (v < best) { best = v; from = { j, hit: true }; } }
        if (cost[k] + EXTRA < best) { best = cost[k] + EXTRA; from = { j: k, hit: false }; }
      }
      c[k] = best; b[k] = from;
    }
    cost = c; back.push(b);
  }
  let k = cost.indexOf(Math.min(...cost));
  const total = cost[k], path = [];
  for (let i = N - 1; i >= 0; i--) {
    const { j, hit } = back[i][k];
    path[i] = hit ? { at: k, off: diff(i, k).d } : { at: null, near: k };
    k = j;
  }
  return { total, path, shift };
}

// Returns { path, shift, total }: path[i] = { at: index in music, off: semitones sharp/flat } or { at: null } for an extra note.
// Works in any octave, so a cello can play a violin line.
export function follow(music, heard, shifts = [0, 12, -12, 24, -24]) {
  if (!heard.length) return null;
  return shifts.map(s => run(music, heard, s)).reduce((a, b) => (b.total < a.total - 1e-6 ? b : a));
}
