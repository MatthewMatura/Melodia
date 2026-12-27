// Decides, like a teacher would, what mattered most in what was just played, and what to do next.
import { follow } from './follow.js';

const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const name = p => p.replace(/\d/, '').replace('##', ' double sharp').replace('#', '♯').replace(/(?<=.)bb/, ' double flat').replace(/(?<=.)b/, '♭');
const heardName = (m, flats) => (flats ? FLATS : SHARPS)[((Math.round(m) % 12) + 12) % 12];

// bpm = the metronome they played with, if any. fixedPitch = piano: the player can't be out of tune
export function diagnose(music, heard, bpm = 0, fixedPitch = false) {
  const f = follow(music, heard);
  if (!f || heard.length < 3) return { kind: 'silent', say: 'I couldn’t hear you. Move closer to the microphone and play it again.', troubles: [] };
  const hits = f.path.map((p, i) => ({ ...p, i, ...heard[i] })).filter(h => h.at != null);
  const right = hits.filter(h => Math.abs(h.off) < 0.5);
  if (right.length < heard.length * 0.45) {
    return { kind: 'lost', say: 'I lost track of where you were. Start from the top, a bit slower.', troubles: [], follow: f };
  }

  // Judge notes against the player's own tuning
  const tuning = median(right.map(h => h.off));
  const troubles = [];
  const add = (at, kind, weight, extra = {}) => troubles.push({ at: Math.min(at, music.length - 1), kind, weight, ...extra });

  const flats = music.some(n => /^.b/.test(n.p));
  const wrong = hits.filter(h => Math.abs(h.off - tuning) >= 0.6 && h.end - h.start > 0.1);
  for (const h of wrong) add(h.at, 'wrong', 3, { heard: heardName(music[h.at].midi + h.off - tuning, flats) });
  if (!fixedPitch) for (const h of hits) {
    const c = Math.round((h.off - tuning) * 100);
    if (Math.abs(c) >= 28 && Math.abs(c) < 60 && h.end - h.start > 0.2) add(h.at, c > 0 ? 'sharp' : 'flat', 1 + Math.abs(c) / 60, { cents: c });
  }
  // A wrong try that was fixed straight away
  f.path.forEach((p, i) => {
    const nx = f.path[i + 1];
    if (p.at == null && nx?.at != null && heard[i].end - heard[i].start > 0.1) add(nx.at, 'fixed', 1.5);
  });

  // Moves from one note to the next: timing, stops, going back, skipping
  const moves = [], joinedMoves = [];
  let last = null;
  for (const h of hits) {
    if (last) {
      const gap = h.start - last.end;
      if (h.at === last.at) {
        if (gap >= 0.25) add(h.at + 1, 'stop', 1.5);
        last = { ...h, start: last.start, clean: false }; // one note in two bows
        continue;
      }
      if (h.at < last.at) add(last.at + 1, 'back', 3, { to: h.at });
      else {
        const between = music.slice(last.at + 1, h.at);
        const joined = between.every(n => n.midi === music[last.at].midi);
        // Two equal notes heard as one: either run together, or one was left out (then it is too short)
        joinedMoves.push(...(joined && between.length ? [{ at: last.at + 1, n: between.length, pace: (h.start - last.start) / (music[h.at].start - music[last.at].start) }] : []));
        if (!joined) add(last.at + 1, 'skip', 2.5, { n: between.length });
        else moves.push({ from: last.at, to: h.at, pace: (h.start - last.start) / (music[h.at].start - music[last.at].start), secs: h.start - last.start });
      }
    }
    last = { ...h };
  }
  const paces = moves.map(m => m.pace);
  const pace = paces.length ? median(paces.slice(0, 8)) : 0; // seconds per tick, as they set off
  for (const m of joinedMoves) if (m.pace < pace * 0.7) add(m.at, 'skip', 2.5, { n: m.n });
  for (const m of moves) {
    const late = m.secs - pace * (music[m.to].start - music[m.from].start);
    if (m.pace > pace * 1.5 && late > 0.35) add(m.to, 'stop', Math.min(3, 1.5 + late / 2), { secs: late });
  }
  // Not with the metronome from the start
  const played = pace ? Math.round(60 / (pace * 32)) : 0;
  if (bpm && moves.length >= 4) {
    if (played > bpm * 1.12) add(moves[0].from, 'ahead', 3);
    else if (played < bpm * 0.88) add(moves[0].from, 'behind', 3);
  }
  // Rushing: four moves in a row clearly faster than the starting speed
  let rush = null;
  for (let i = 0; i + 4 <= moves.length; i++) {
    const r = mean(moves.slice(i, i + 4).map(m => m.pace)) / pace;
    if (r < 0.8 && (!rush || r < rush.r)) rush = { r, from: rush && rush.end >= i ? rush.from : moves[i].from, at: moves[i].from, end: i + 4 };
  }
  if (rush) add(rush.from, 'rush', 2 + (0.8 - rush.r) * 8, { r: rush.r });
  // Stopped before the end
  const end = hits.at(-1).at, left = music.slice(end + 1);
  const finished = left.every(n => n.midi === music[end].midi);
  if (!finished) add(end + 1, 'gaveup', 3);

  // The same note wrong in the same way each time is one problem, not many
  const groups = new Map();
  for (const t of troubles) {
    const pitched = ['wrong', 'sharp', 'flat'].includes(t.kind);
    const key = pitched ? `${t.kind}${music[t.at].midi % 12}${t.heard || ''}` : ['ahead', 'behind'].includes(t.kind) ? t.kind : `spot${t.at}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  // Problems right next to each other add up: that is where the music falls apart
  const score = g => g.reduce((s, t) => s + t.weight, 0) +
    0.5 * troubles.filter(t => !g.includes(t) && Math.abs(t.at - g[0].at) <= 1).reduce((s, t) => s + t.weight, 0);
  const top = [...groups.values()].sort((a, b) => score(b) - score(a))[0];

  const out = { follow: f, troubles: troubles.sort((a, b) => a.at - b.at), bpm: played, tuning: Math.round(tuning * 100), finished };
  const spread = paces.length > 5 ? mean(paces.map(p => Math.abs(Math.log(p / pace)))) : 1;
  out.praise = spread < 0.12 ? 'Nice steady beat.' : !wrong.length && !troubles.some(t => t.kind === 'skip') ? 'You know your notes.' : finished ? 'Good, you got to the end.' : 'Good start.';

  if (!top || score(top) < 1.5) {
    return { ...out, kind: 'clean', from: 0, to: music.length - 1,
      next: !fixedPitch && Math.abs(out.tuning) > 30 ? `Your strings are a little ${out.tuning > 0 ? 'high' : 'low'}. Tune up, then play it once more.` : 'That was clean. Again from the top, just a little faster.' };
  }
  // The clearest thing to say at that spot
  const t = top.find(x => x.kind === 'fixed') || [...top].sort((a, b) => b.weight - a.weight)[0];
  const n = music[t.at], many = top.length > 1;
  const around = (a, b) => ({ from: Math.max(0, t.at - a), to: Math.min(music.length - 1, t.at + b) });
  const top0 = { from: 0, to: music.length - 1 };
  const plan = {
    ahead: () => ['You played faster than the metronome.', top0],
    behind: () => ['You played slower than the metronome.', top0],
    wrong: () => [`${many ? `The ${name(n.p)} notes keep` : `In bar ${n.bar}, the ${name(n.p)}`} ${many ? 'coming' : 'came'} out as ${t.heard}.`, around(1, 1), 'slowly'],
    sharp: () => [`${many ? `Your ${name(n.p)} notes are` : `In bar ${n.bar}, the ${name(n.p)} is`} a little high.`, around(1, 1), 'slowly, and listen to it'],
    flat: () => [`${many ? `Your ${name(n.p)} notes are` : `In bar ${n.bar}, the ${name(n.p)} is`} a little low.`, around(1, 1), 'slowly, and listen to it'],
    fixed: () => [`In bar ${n.bar}, you had to hunt for the ${name(n.p)}.`, around(2, 1), 'slowly'],
    stop: () => [`You got stuck going into the ${name(n.p)} in bar ${n.bar}.`, around(2, 2), 'much slower'],
    back: () => [`It fell apart in bar ${n.bar}, at the ${name(n.p)}.`, around(2, 2), 'much slower'],
    skip: () => [`You skipped ${t.n > 1 ? 'some notes' : `the ${name(n.p)}`} in bar ${n.bar}.`, around(1, t.n + 1), 'slowly'],
    rush: () => [`You sped up from bar ${n.bar}.`, around(0, 7), 'slower, with an even beat'],
    gaveup: () => [`You stopped in bar ${n.bar}, before the ${name(n.p)}.`, around(3, 2), 'much slower'],
  }[t.kind]();
  const [what, span, how] = plan;
  if (span === top0) return { ...out, kind: t.kind, ...top0, what, next: t.kind === 'ahead' ? 'Again from the top. Wait for each click.' : 'Set the metronome slower, then play it again from the top.' };
  // At least three different notes, so there is something to play
  while (new Set(music.slice(span.from, span.to + 1).map(x => x.midi)).size < 3 && (span.from > 0 || span.to < music.length - 1)) {
    if (span.to < music.length - 1) span.to++; else span.from--;
  }
  if (span.to - span.from >= 5) { // too long to name note by note: use whole bars
    span.from = music.findIndex(x => x.bar === music[span.from].bar);
    span.to = music.findLastIndex(x => x.bar === music[span.to].bar);
  }
  const notes = music.slice(span.from, span.to + 1);
  const spot = notes.length <= 5 ? `just these notes: ${notes.map(x => name(x.p)).join(', ')}` : `bars ${notes[0].bar} to ${notes.at(-1).bar}`;
  return { ...out, kind: t.kind, ...span, what, next: `Play ${spot}. ${how[0].toUpperCase() + how.slice(1)}.` };
}

const LABEL = {
  wrong: t => `wrong note (sounded like ${t.heard})`, sharp: t => `${t.cents} cents sharp`, flat: t => `${-t.cents} cents flat`,
  fixed: () => 'wrong try, then fixed', stop: t => (t.secs ? `hesitated ${t.secs.toFixed(1)} s` : 'stopped, then replayed the note'),
  back: () => 'broke off and went back', skip: t => `skipped ${t.n} note${t.n > 1 ? 's' : ''}`,
  rush: t => `sped up (${Math.round(100 / t.r - 100)}% faster than the start)`, gaveup: () => 'stopped here',
  ahead: () => 'faster than the metronome', behind: () => 'slower than the metronome',
};
export const describe = (t, music) => `Bar ${music[t.at].bar}, ${name(music[t.at].p)}: ${LABEL[t.kind](t)}`;
