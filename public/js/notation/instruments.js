// Mojo Studios: instrument library (transposition, written clef, range) and the
// concert -> written transform used by the Transposed score view.
// The score is always stored in concert pitch; this only changes what is drawn.
import { CmpSheet } from './sheet.js';

// x = written minus concert: d = diatonic steps, s = semitones (B♭ clarinet: written a M2 up).
// r = playable concert range [low, high] in MIDI; e = comfortable range (outside it = "hard").
const I = (name, tone, clef, r, e, d = 0, s = 0) => ({ name, tone, clef, r, e, x: { d, s } });
export const INSTRUMENTS = {
  piano:       I('Piano', 'piano', 'treble', [21, 108], [21, 108]),
  violin:      I('Violin', 'violin', 'treble', [55, 103], [55, 88]),
  viola:       I('Viola', 'viola', 'alto', [48, 91], [48, 81]),
  cello:       I('Cello', 'cello', 'bass', [36, 81], [36, 69]),
  dbass:       I('Double Bass', 'dbass', 'bass', [28, 67], [28, 55], 7, 12),
  dbass_pizz:  I('Double Bass (pizzicato)', 'dbass_pizz', 'bass', [28, 67], [28, 55], 7, 12),
  guitar:      I('Guitar', 'guitar', 'treble', [40, 83], [40, 76], 7, 12),
  flute:       I('Flute', 'flute', 'treble', [60, 96], [62, 91]),
  piccolo:     I('Piccolo', 'piccolo', 'treble', [74, 108], [74, 103], -7, -12),
  oboe:        I('Oboe', 'oboe', 'treble', [58, 91], [60, 84]),
  english_horn:I('English Horn in F', 'english_horn', 'treble', [52, 81], [55, 77], 4, 7),
  clarinet:    I('Clarinet in B♭', 'clarinet', 'treble', [50, 91], [52, 84], 1, 2),
  clarinet_a:  I('Clarinet in A', 'clarinet', 'treble', [49, 90], [51, 83], 2, 3),
  bass_clarinet:I('Bass Clarinet in B♭', 'clarinet', 'treble', [34, 77], [36, 72], 8, 14),
  bassoon:     I('Bassoon', 'bassoon', 'bass', [34, 75], [36, 70]),
  soprano_sax: I('Soprano Sax in B♭', 'soprano_sax', 'treble', [56, 88], [58, 84], 1, 2),
  alto_sax:    I('Alto Sax in E♭', 'alto_sax', 'treble', [49, 81], [51, 77], 5, 9),
  tenor_sax:   I('Tenor Sax in B♭', 'tenor_sax', 'treble', [44, 76], [46, 72], 8, 14),
  bari_sax:    I('Baritone Sax in E♭', 'bari_sax', 'treble', [36, 69], [38, 65], 12, 21),
  horn:        I('Horn in F', 'horn', 'treble', [35, 77], [41, 72], 4, 7),
  trumpet:     I('Trumpet in B♭', 'trumpet', 'treble', [52, 82], [55, 77], 1, 2),
  trumpet_c:   I('Trumpet in C', 'trumpet', 'treble', [54, 84], [57, 79]),
  trombone:    I('Trombone', 'trombone', 'bass', [40, 72], [41, 67]),
  euphonium:   I('Euphonium (bass clef)', 'trombone', 'bass', [40, 70], [41, 65]),
  euphonium_tc:I('Euphonium in B♭ (treble clef)', 'trombone', 'treble', [40, 70], [41, 65], 8, 14),
  tuba:        I('Tuba', 'tuba', 'bass', [28, 65], [33, 58]),
  soprano:     I('Soprano', 'voice', 'treble', [60, 81], [62, 79]),
  alto_voice:  I('Alto', 'voice', 'treble', [53, 74], [55, 72]),
  tenor_voice: I('Tenor', 'voice', 'treble', [48, 69], [50, 67], 7, 12),
  bass_voice:  I('Bass', 'voice', 'bass', [40, 62], [43, 60]),
  marimba:     I('Marimba', 'marimba', 'treble', [45, 96], [45, 96]),
  xylophone:   I('Xylophone', 'xylophone', 'treble', [65, 108], [65, 108], -7, -12),
  glock:       I('Glockenspiel', 'glock', 'treble', [79, 108], [79, 108], -14, -24),
};
export const INST_GROUPS = [
  ['Keyboard & strings', ['piano', 'violin', 'viola', 'cello', 'dbass', 'dbass_pizz', 'guitar']],
  ['Woodwinds', ['flute', 'piccolo', 'oboe', 'english_horn', 'clarinet', 'clarinet_a', 'bass_clarinet', 'bassoon', 'soprano_sax', 'alto_sax', 'tenor_sax', 'bari_sax']],
  ['Brass', ['horn', 'trumpet', 'trumpet_c', 'trombone', 'euphonium', 'euphonium_tc', 'tuba']],
  ['Voices', ['soprano', 'alto_voice', 'tenor_voice', 'bass_voice']],
  ['Mallets', ['marimba', 'xylophone', 'glock']],
];
export const instOptionsHtml = () => INST_GROUPS.map(([g, ids]) =>
  `<optgroup label="${g}">${ids.map(id => `<option value="${id}">${INSTRUMENTS[id].name}</option>`).join('')}</optgroup>`).join('');

// Old saves only have p.tone; those whose sound matches an instrument id count as that instrument.
export const instOf = p => INSTRUMENTS[p && (p.inst || p.tone)] || null;

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const center = clef => ((clef === 'bass' || clef === 'tenor') ? 3 : 4) * 7 + CmpSheet.LETTER_STEP[CmpSheet.CLEF_CENTER[clef]];
// staffPos + acc in a clef/key -> absolute diatonic step (C0 = 0) and MIDI number
export function abs(n, clef, keysig) {
  const st = center(clef) + n.staffPos, L = 'CDEFGAB'[((st % 7) + 7) % 7];
  const eff = typeof n.acc === 'number' ? n.acc : CmpSheet._keyAccForLetter(L, keysig);
  return { st, midi: (Math.floor(st / 7) + 1) * 12 + SEMI[L] + eff };
}
// Key as circle-of-fifths number (+ sharps, - flats), and back to a keysig object
export const fifths = k => (k && k.acc ? (k.type === '#' ? k.acc : -k.acc) : 0);
const MAJ = ['C♭', 'G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯'];
const MIN = ['A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'A♯'];
export function transposeKey(k, semis) {
  let sh = ((semis * 7) % 12 + 12) % 12; if (sh > 6) sh -= 12;
  let f = fifths(k) + sh; if (f > 7) f -= 12; if (f < -7) f += 12;
  const major = !k || k.major !== false;
  return { ...(k || {}), acc: Math.abs(f), type: f < 0 ? 'b' : '#', major, name: (major ? MAJ : MIN)[f + 7] };
}

// Concert note -> written note (staffPos/acc in the written clef and key)
export function toWritten(n, cClef, cKey, inst, wClef, wKey) {
  const a = abs(n, cClef, cKey), st = a.st + inst.x.d, midi = a.midi + inst.x.s;
  const L = 'CDEFGAB'[((st % 7) + 7) % 7], eff = midi - ((Math.floor(st / 7) + 1) * 12 + SEMI[L]);
  return { staffPos: st - center(wClef), acc: eff === CmpSheet._keyAccForLetter(L, wKey) ? null : eff, L, eff, oct: Math.floor(st / 7) };
}

// What to draw for a part. written = Transposed view or Part view. Clef: the part's own choice
// (p.wclef), else the instrument's clef in written views, else the clef the notes are stored in.
const X0 = { x: { d: 0, s: 0 } };
export function partView(p, clef, keysig, written) {
  const inst = instOf(p);
  if (!clef || !keysig || (!inst && !p.wclef)) return { notes: p.notes, clef, keysig };
  const xp = !!(written && inst && inst.x.s !== 0);
  const wClef = p.wclef || (written && inst ? inst.clef : clef), wKey = xp ? transposeKey(keysig, inst.x.s) : keysig;
  const move = xp || wClef !== clef;
  const notes = p.notes.map(n => {
    if (n.rest || typeof n.staffPos !== 'number') return n;
    const c = { ...n };
    if (inst) { const m = abs(n, clef, keysig).midi; c._rng = (m < inst.r[0] || m > inst.r[1]) ? 'out' : (m < inst.e[0] || m > inst.e[1]) ? 'hard' : null; }
    if (move) { const w = toWritten(n, clef, keysig, xp ? inst : X0, wClef, wKey); c.staffPos = w.staffPos; c.acc = w.acc; }
    return c;
  });
  return { notes, clef: wClef, keysig: wKey, transposed: xp };
}

// Written letter name for a concert pitch-button (so the buttons match the staff in Transposed view)
export function writtenLabel(sp, acc, clef, keysig, inst) {
  const wKey = transposeKey(keysig, inst.x.s), w = toWritten({ staffPos: sp, acc }, clef, keysig, inst, inst.clef, wKey);
  return w.L + ({ '-2': '♭♭', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' }[w.eff] || '');
}
