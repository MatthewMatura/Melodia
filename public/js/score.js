// The score data model and its MEI export (Verovio draws MEI).
// A score: { title, composer, tempo, key (fifths, -7..7), time:[beats, unit], parts:[{ name, clef, measures:[[event]] }] }
// An event: { p:'F#5' | null (rest), dur: 1|2|4|8|16|32, dots:0|1 }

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
const ACC = { '#': 's', b: 'f', '##': 'x', bb: 'ff', n: 'n' };

function noteMEI(ev, id) {
  const dots = ev.dots ? ` dots="${ev.dots}"` : '';
  if (!ev.p) return `<rest xml:id="${id}" dur="${ev.dur}"${dots}/>`;
  const [, step, acc, oct] = ev.p.match(/^([A-G])(#{1,2}|b{1,2}|n)?(\d)$/);
  // accid.ges = sounding accidental; Verovio shows it only when the key signature doesn't cover it
  const a = acc ? ` accid.ges="${ACC[acc]}"` : '';
  return `<note xml:id="${id}" pname="${step.toLowerCase()}" oct="${oct}" dur="${ev.dur}"${dots}${a}/>`;
}

export function toMEI(s) {
  const staffDefs = s.parts.map((p, i) =>
    `<staffDef n="${i + 1}" lines="5" clef.shape="${p.clef[0]}" clef.line="${p.clef[1]}"><label>${esc(p.name)}</label></staffDef>`).join('');
  const nBars = Math.max(...s.parts.map(p => p.measures.length));
  let section = '';
  for (let m = 0; m < nBars; m++) {
    const staves = s.parts.map((p, i) =>
      `<staff n="${i + 1}"><layer n="1">${(p.measures[m] || []).map((ev, j) => noteMEI(ev, `n${i}-${m}-${j}`)).join('')}</layer></staff>`).join('');
    const tempo = m === 0 ? `<tempo tstamp="1" staff="1" mm="${s.tempo}" mm.unit="4" midi.bpm="${s.tempo}">♩ = ${s.tempo}</tempo>` : '';
    section += `<measure n="${m + 1}"${m === nBars - 1 ? ' right="end"' : ''}>${staves}${tempo}</measure>`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<mei xmlns="http://www.music-encoding.org/ns/mei" meiversion="5.0">
<meiHead><fileDesc><titleStmt><title>${esc(s.title)}</title><composer>${esc(s.composer)}</composer></titleStmt><pubStmt/></fileDesc></meiHead>
<music><body><mdiv><score>
<scoreDef keysig="${keySig(s.key)}" meter.count="${s.time[0]}" meter.unit="${s.time[1]}"><staffGrp symbol="bracket" bar.thru="true">${staffDefs}</staffGrp></scoreDef>
<section>${section}</section>
</score></mdiv></body></music></mei>`;
}
