// Mojo Studios: MusicXML export (score, or one part when Part view is on).
// Notes go out in written pitch, each transposing part with a <transpose> element,
// so notation apps show the same part the player reads and can switch to concert pitch.
import { CmpSheet } from '../../notation/sheet.js';
import { instOf, partView, abs, fifths } from '../../notation/instruments.js';
import { Cmp, extend } from '../../app/cmp.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TYPE = { 1: 'whole', 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th', 32: '32nd', 64: '64th' };
const CLEF = { treble: ['G', 2], bass: ['F', 4], alto: ['C', 3], tenor: ['C', 4] };
const KIND = { maj: 'major', min: 'minor', '7': 'dominant', maj7: 'major-seventh', m7: 'minor-seventh', dim: 'diminished', aug: 'augmented', sus4: 'suspended-fourth' };
// Chord root spelled on the circle of fifths, so it can follow a transposing part
const ROOT_F = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 };
export function rootIn(root, semis) {
  const m = /^([A-G])([#b♯♭]?)/.exec(root || 'C'); if (!m) return { step: 'C', alter: 0 };
  let f = ROOT_F[m[1]] + (/[#♯]/.test(m[2]) ? 7 : /[b♭]/.test(m[2]) ? -7 : 0);
  let sh = ((semis * 7) % 12 + 12) % 12; if (sh > 6) sh -= 12; f += sh;
  const alter = Math.floor((f + 1) / 7), base = f - alter * 7;
  return { step: 'FCGDAEB'[base + 1], alter };
}

extend(Cmp, {
  exportMusicXML() {
    if (!this.ts || !this.parts || !this.parts.length) return;
    const solo = this._partView != null ? this._partView : null;
    const idxs = solo != null ? [solo] : this.parts.map((_, i) => i);
    const ts = this.ts, total = this.totalMeasures, pickup = this._pickup8 || 0;
    const title = (document.getElementById('c-title')?.value || '').trim() || 'Untitled';
    const dv = 24; // divisions per quarter note: eighth = 12, triplet eighth = 8, 16th = 6, 32nd = 3
    const dur = d8 => Math.max(1, Math.round(d8 * dv / 2));
    const harm = (this._harmonies || []).reduce((o, h) => (o[h.measure] = h, o), {});
    let list = '', body = '';
    idxs.forEach((pi, k) => {
      const p = this.parts[pi], inst = instOf(p), id = 'P' + (k + 1);
      const cClef = p.clef || this._legacyClef || 'treble', cKey = p.keysig || this._legacyKeysig || { acc: 0, type: '#', major: true };
      const v = partView(p, cClef, cKey, true);
      const clef = v.clef || cClef, key = v.keysig || cKey;
      const name = p.name || (inst ? inst.name : 'Part ' + (pi + 1));
      list += `<score-part id="${id}"><part-name>${esc(name)}</part-name>${inst ? `<score-instrument id="${id}-I1"><instrument-name>${esc(inst.name)}</instrument-name></score-instrument>` : ''}</score-part>`;
      const ms = CmpSheet._getMeasures(v.notes, ts.cap, total, ts, pickup);
      const xs = v.transposed ? inst.x.s : 0, xd = v.transposed ? inst.x.d : 0;
      let out = `<part id="${id}">`;
      ms.forEach((m, mi) => {
        const num = pickup ? mi : mi + 1;
        out += `<measure number="${num}"${pickup && mi === 0 ? ' implicit="yes"' : ''}>`;
        if (mi === 0) {
          const [sign, line] = CLEF[clef] || CLEF.treble;
          let tr = '';
          if (xs) { const o = Math.trunc(xs / 12); tr = `<transpose><diatonic>${-(xd - 7 * o)}</diatonic><chromatic>${-(xs - 12 * o)}</chromatic>${o ? `<octave-change>${-o}</octave-change>` : ''}</transpose>`; }
          out += `<attributes><divisions>${dv}</divisions><key><fifths>${fifths(key)}</fifths><mode>${key.major === false ? 'minor' : 'major'}</mode></key>`
            + `<time><beats>${ts.b}</beats><beat-type>${ts.v}</beat-type></time><clef><sign>${sign}</sign><line>${line}</line></clef>${tr}</attributes>`;
          if (k === 0) out += `<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${Math.round(this.tempo || 100)}</per-minute></metronome></direction-type><sound tempo="${Math.round(this.tempo || 100)}"/></direction>`;
        }
        const h = k === 0 && harm[mi];
        if (h) { const r = rootIn(h.root, xs); out += `<harmony><root><root-step>${r.step}</root-step>${r.alter ? `<root-alter>${r.alter}</root-alter>` : ''}</root><kind text="${esc(h.label && h.label.replace(/^[A-G][#b♯♭]?/, '') || '')}">${KIND[h.quality] || 'major'}</kind></harmony>`; }
        m.forEach((n, j) => {
          const next = m[j + 1] || (ms[mi + 1] || [])[0];
          const full = !!n.rest && Math.abs(n.dur8 - ts.cap) < 0.01 && m.length === 1;
          let x = '<note>';
          if (n.rest) x += full ? '<rest measure="yes"/>' : '<rest/>';
          else {
            const a = abs(n, clef, key), L = 'CDEFGAB'[((a.st % 7) + 7) % 7], oct = Math.floor(a.st / 7);
            const alt = a.midi - ((oct + 1) * 12 + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[L]);
            x += `<pitch><step>${L}</step>${alt ? `<alter>${alt}</alter>` : ''}<octave>${oct}</octave></pitch>`;
          }
          x += `<duration>${dur(n.dur8)}</duration>`;
          const tieStart = !n.rest && next && next.tied && !next.rest, tieStop = !n.rest && n.tied;
          if (tieStop) x += '<tie type="stop"/>';
          if (tieStart) x += '<tie type="start"/>';
          if (!full) x += `<type>${TYPE[n.d] || 'quarter'}</type>${n.dot ? '<dot/>' : ''}`;
          if (!n.rest && typeof n.acc === 'number') x += `<accidental>${{ '-2': 'flat-flat', '-1': 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' }[n.acc] || 'natural'}</accidental>`;
          if (n.triplet) x += '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>';
          let nt = '';
          if (tieStop) nt += '<tied type="stop"/>';
          if (tieStart) nt += '<tied type="start"/>';
          if (n.triplet && n.tripletPos === 0) nt += '<tuplet type="start" bracket="yes"/>';
          else if (n.triplet && !(m[j + 1] && m[j + 1].triplet && m[j + 1].tripletPos !== 0)) nt += '<tuplet type="stop"/>';
          if (nt) x += `<notations>${nt}</notations>`;
          out += x + '</note>';
        });
        if (mi === ms.length - 1) out += '<barline location="right"><bar-style>light-heavy</bar-style></barline>';
        out += '</measure>';
      });
      body += out + '</part>';
    });
    const xml = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n'
      + '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">\n'
      + `<score-partwise version="4.0"><work><work-title>${esc(title)}</work-title></work>`
      + `<identification><encoding><software>Mojo Studios</software><encoding-date>${new Date().toISOString().slice(0, 10)}</encoding-date></encoding></identification>`
      + `<part-list>${list}</part-list>${body}</score-partwise>\n`;
    const sub = solo != null ? ' - ' + (this.parts[solo].name || instOf(this.parts[solo])?.name || 'Part ' + (solo + 1)) : '';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xml], { type: 'application/vnd.recordare.musicxml+xml' }));
    a.download = (title + sub).replace(/[\\/:*?"<>|]+/g, '').trim() + '.musicxml';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return xml;
  },
});
