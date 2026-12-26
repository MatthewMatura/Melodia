// The score data model and its MEI export (Verovio draws MEI).
// A score: { title, composer, tempo, key (fifths, -7..7), time:[beats, unit], parts:[{ name, clef, measures:[[event]] }] }
// An event: { p:'F#5' (sounding pitch) | null (rest), dur: 1|2|4|8|16|32|64, dots:0|1, tie?: true (tied to the next note) }
// or a whole-bar rest: { p:null, bar:true }

export const sampleScore = () => ({
  title: 'Ode to Joy',
  composer: 'L. van Beethoven',
  tempo: 100,
  key: 2,
  time: [4, 4],
  parts: [
    { name: 'Violin', clef: 'G2', measures: bars(
      'F#5:4 F#5:4 G5:4 A5:4 | A5:4 G5:4 F#5:4 E5:4 | D5:4 D5:4 E5:4 F#5:4 | F#5:4. E5:8 E5:2 |' +
      'F#5:4 F#5:4 G5:4 A5:4 | A5:4 G5:4 F#5:4 E5:4 | D5:4 D5:4 E5:4 F#5:4 | E5:4. D5:8 D5:2') },
    { name: 'Cello', clef: 'F4', measures: bars(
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
export const alterInKey = (key, step) =>
  key > 0 && 'FCGDAEB'.indexOf(step) < key ? 1 : key < 0 && 'BEADGCF'.indexOf(step) < -key ? -1 : 0;

// One bar of one part. `inForce` remembers accidentals already shown in the bar.
function barMEI(s, evs, id, tiedIn) {
  const inForce = {};
  const compound = s.time[1] === 8 && s.time[0] % 3 === 0;
  const beat = compound ? 48 : 128 / s.time[1];
  let t = 0;
  const out = evs.map((ev, i) => {
    const at = Math.floor(t / beat);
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
  const staffDefs = s.parts.map((p, i) =>
    `<staffDef n="${i + 1}" lines="5" clef.shape="${p.clef[0]}" clef.line="${p.clef[1]}"><label>${esc(p.name)}</label></staffDef>`).join('');
  const nBars = Math.max(...s.parts.map(p => p.measures.length));
  let section = '';
  for (let m = 0; m < nBars; m++) {
    const staves = s.parts.map((p, i) =>
      `<staff xml:id="s${i}-${m}" n="${i + 1}"><layer n="1">${barMEI(s, p.measures[m], `n${i}-${m}`, !!p.measures[m - 1]?.at(-1).tie)}</layer></staff>`).join('');
    const ties = s.parts.map((p, i) => p.measures[m].map((ev, j) => (!ev.tie ? '' :
      `<tie startid="#n${i}-${m}-${j}" endid="#${j + 1 < p.measures[m].length ? `n${i}-${m}-${j + 1}` : `n${i}-${m + 1}-0`}"/>`)).join('')).join('');
    const tempo = m === 0 ? `<tempo tstamp="1" staff="1" mm="${s.tempo}" mm.unit="4" midi.bpm="${s.tempo}">♩ = ${s.tempo}</tempo>` : '';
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
