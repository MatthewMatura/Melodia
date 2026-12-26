import { newParts, shortName } from './instruments.js';

// The score data model and its MEI export (Verovio draws MEI).
// A score: { title, composer, tempo, key (fifths, -7..7), time:[beats, unit], parts:[part] }
// A part: { name, inst, clef, low, high (written range), trans (see instruments.js), measures:[[event]], grand?/lower? (piano) }
// An event: { p:'F#5' (concert pitch, but octave instruments like double bass keep their written octave) | null (rest), dur: 1|2|4|8|16|32|64, dots:0|1, tie?: true (tied to the next note) }
// or a whole-bar rest: { p:null, bar:true }

export const sampleScore = () => ({
  title: 'Ode to Joy',
  composer: 'L. van Beethoven',
  tempo: 100,
  key: 2,
  time: [4, 4],
  parts: [
    { ...newParts('Violin')[0], measures: bars(
      'F#5:4 F#5:4 G5:4 A5:4 | A5:4 G5:4 F#5:4 E5:4 | D5:4 D5:4 E5:4 F#5:4 | F#5:4. E5:8 E5:2 |' +
      'F#5:4 F#5:4 G5:4 A5:4 | A5:4 G5:4 F#5:4 E5:4 | D5:4 D5:4 E5:4 F#5:4 | E5:4. D5:8 D5:2') },
    { ...newParts('Cello')[0], measures: bars(
      'D3:1 | A2:1 | D3:2 B2:2 | A2:2 A2:2 | D3:1 | A2:1 | D3:2 G2:2 | A2:2 D3:2') },
  ],
});

// 'C#5:4. r:8 | ...' -> measures of events
function bars(src) {
  return src.split('|').map(m => m.trim().split(/\s+/).filter(Boolean).map(tok => {
    const [p, d] = tok.split(':');
    return { p: p === 'r' ? null : p, dur: parseInt(d, 10), dots: d.endsWith('.') ? 1 : 0 };
  }));
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const keySig = f => (f === 0 ? '0' : Math.abs(f) + (f > 0 ? 's' : 'f'));
const ACC = { '-2': 'ff', '-1': 'f', 0: 'n', 1: 's', 2: 'x' };

export const barTicks = s => 128 * s.time[0] / s.time[1];
export const evTicks = (s, ev) => (ev.bar ? barTicks(s) : (ev.dots ? 192 : 128) / ev.dur);
export function pitchParts(p) {
  const [, step, acc, oct] = p.match(/^([A-G])(#{0,2}|b{0,2})(\d)$/);
  return { step, oct: +oct, alter: acc[0] === 'b' ? -acc.length : acc.length };
}
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = p => { const { step, oct, alter } = pitchParts(p); return 12 * (oct + 1) + SEMI[step] + alter; };

// Interval from written pitch to the pitch in the model. Octave instruments are kept as written.
export const concertShift = part => (part.trans[1] % 12 ? part.trans : [0, 0]);
// Low transposing instruments read treble clef but sound in the bass clef
export const viewClef = part => (concertShift(part)[0] <= -8 && part.clef === 'G2' ? 'F4' : part.clef);
// -1 = too low for the instrument, 1 = too high, 0 = fine
export function outOfRange(part, p) {
  const written = midi(p) - concertShift(part)[1];
  return part.low && written < midi(part.low) ? -1 : part.high && written > midi(part.high) ? 1 : 0;
}
export const isCompound = s => s.time[1] === 8 && s.time[0] % 3 === 0;

export const alterInKey = (key, step) =>
  key > 0 && 'FCGDAEB'.indexOf(step) < key ? 1 : key < 0 && 'BEADGCF'.indexOf(step) < -key ? -1 : 0;

// One bar of one part. `inForce` remembers accidentals already shown in the bar.
function barMEI(s, evs, id, tiedIn) {
  const inForce = {};
  const beat = isCompound(s) ? 48 : 128 / s.time[1];
  const odd = s.time[1] === 8 && !isCompound(s); // 7/8 beams as 2+2+3
  let t = 0;
  const out = evs.map((ev, i) => {
    const at = odd ? Math.min(Math.floor(t / 32), Math.floor(s.time[0] / 2) - 1) : Math.floor(t / beat);
    t += evTicks(s, ev);
    const x = `xml:id="${id}-${i}"`;
    if (ev.bar) return { xml: `<mRest ${x}/>` };
    const d = `dur="${ev.dur}"${ev.dots ? ` dots="${ev.dots}"` : ''}`;
    if (!ev.p) return { xml: `<rest ${x} ${d}/>` };
    const { step, oct, alter } = pitchParts(ev.p);
    const now = inForce[step + oct] ?? alterInKey(s.key, step);
    let a = alter ? ` accid.ges="${ACC[alter]}"` : '';
    // A note tied over the barline doesn't repeat its accidental
    if (alter !== now && !(i === 0 && tiedIn)) { a = ` accid="${ACC[alter]}"`; inForce[step + oct] = alter; }
    return { beam: ev.dur >= 8 ? at : null, xml: `<note ${x} pname="${step.toLowerCase()}" oct="${oct}" ${d}${a}/>` };
  });
  // Beam neighbouring short notes that start in the same beat
  let xml = '';
  for (let i = 0; i < out.length;) {
    let j = i + 1;
    while (out[i].beam != null && j < out.length && out[j].beam === out[i].beam) j++;
    const group = out.slice(i, j).map(o => o.xml).join('');
    xml += j - i > 1 ? `<beam>${group}</beam>` : group;
    i = j;
  }
  return xml;
}

export function toMEI(s) {
  const staffDefs = s.parts.map((p, i) => {
    const clef = viewClef(p), names = `<label>${esc(p.name)}</label><labelAbbr>${esc(shortName(p))}</labelAbbr>`;
    const def = `<staffDef n="${i + 1}" lines="5" clef.shape="${clef[0]}" clef.line="${clef[1]}">${p.grand || p.lower ? '' : names}</staffDef>`;
    // A piano's two staves share a brace and one name
    return p.grand ? `<staffGrp symbol="brace" bar.thru="true">${names}${def}` : p.lower ? def + '</staffGrp>' : def;
  }).join('');
  const dotted = isCompound(s); // in 6/8 and the like the beat is a dotted quarter
  const nBars = Math.max(...s.parts.map(p => p.measures.length));
  // Verovio lets the tempo mark touch high notes: lift it by how far bar 1 goes above the staff (in steps)
  const TOP = { G2: 77, F4: 57, C3: 67, C4: 64 }[viewClef(s.parts[0])]; // MIDI of the top line
  const lift = Math.ceil(Math.max(0, ...s.parts[0].measures[0].map(ev => (ev.p ? midi(ev.p) - TOP : 0))) * 7 / 12);
  let section = '';
  for (let m = 0; m < nBars; m++) {
    const staves = s.parts.map((p, i) =>
      `<staff xml:id="s${i}-${m}" n="${i + 1}"><layer n="1">${barMEI(s, p.measures[m], `n${i}-${m}`, !!p.measures[m - 1]?.at(-1).tie)}</layer></staff>`).join('');
    const ties = s.parts.map((p, i) => p.measures[m].map((ev, j) => (!ev.tie ? '' :
      `<tie startid="#n${i}-${m}-${j}" endid="#${j + 1 < p.measures[m].length ? `n${i}-${m}-${j + 1}` : `n${i}-${m + 1}-0`}"/>`)).join('')).join('');
    const tempo = m === 0 ? `<tempo tstamp="1" staff="1" place="above"${lift > 0 ? ` vo="${lift + 1}vu"` : ''} mm="${s.tempo}" mm.unit="4"${dotted ? ' mm.dots="1"' : ''} midi.bpm="${s.tempo * (dotted ? 1.5 : 1)}"><rend glyph.auth="smufl">\uE1D5${dotted ? '\u2009\uE1E7' : ''}</rend> = ${s.tempo}</tempo>` : '';
    section += `<measure n="${m + 1}"${m === nBars - 1 ? ' right="end"' : ''}>${staves}${tempo}${ties}</measure>`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="5.0">
<meiHead><fileDesc><titleStmt><title>${esc(s.title)}</title><composer>${esc(s.composer)}</composer></titleStmt><pubStmt/></fileDesc></meiHead>
<music><body><mdiv><score>
<scoreDef keysig="${keySig(s.key)}" meter.count="${s.time[0]}" meter.unit="${s.time[1]}"><staffGrp symbol="bracket" bar.thru="true">${staffDefs}</staffGrp></scoreDef>
<section>${section}</section>
</score></mdiv></body></music></mei>`;
}
