// Mojo Studios: MusicXML import (.musicxml, .xml or compressed .mxl).
// Each staff becomes a part (piano = RH + LH). Notes are stored in concert pitch,
// using <transpose> to undo written pitch. Kept per staff: the first voice, and the
// top note of a chord. Uses the first key and time signature; a pickup bar is padded with rests.
import { CmpSheet } from '../../notation/sheet.js';
import { INSTRUMENTS, center } from '../../notation/instruments.js';
import { storeClef, MAX_PARTS } from './ensembles.js';
import { rootIn } from './musicxml.js';
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';

const LET = 'CDEFGAB', SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const TYPE_D = { whole: 1, half: 2, quarter: 4, eighth: 8, '16th': 16, '32nd': 32, '64th': 64 };
const QUAL = { major: 'maj', minor: 'min', dominant: '7', 'major-seventh': 'maj7', 'minor-seventh': 'm7', diminished: 'dim', augmented: 'aug', 'suspended-fourth': 'sus4' };
const VALS = [[12, 1, 1], [8, 1, 0], [6, 2, 1], [4, 2, 0], [3, 4, 1], [2, 4, 0], [1.5, 8, 1], [1, 8, 0], [0.75, 16, 1], [0.5, 16, 0], [0.25, 32, 0]];
const norm = f => { f = ((f % 12) + 12) % 12; return f > 6 ? f - 12 : f; };
const kid = (el, tag) => el && [...el.children].find(c => c.tagName === tag);
const txt = (el, path) => { for (const t of path.split('/')) el = kid(el, t); return el ? el.textContent.trim() : null; };
const num = (el, path, d = 0) => { const v = parseFloat(txt(el, path)); return isNaN(v) ? d : v; };
const mkRest = dur8 => { const v = VALS.find(([x]) => Math.abs(x - dur8) < 0.01) || [dur8, 4, 0];
  return { p: 'REST', d: v[1], dot: !!v[2], dur8, rest: true, triplet: false, tripletPos: null, tied: false, current: false }; };
const rests = len => { const o = []; let r = len, g = 0; while (r > 0.01 && g++ < 32) { const v = VALS.find(([x]) => x <= r + 0.01) || [r]; o.push(mkRest(v[0])); r -= v[0]; } return o; };

// Pick an instrument from the part's name (longest match wins; ties go to the matching transposition)
function findInst(text, semis) {
  const t = (text || '').toLowerCase().replace(/♭/g, 'b').replace(/saxophone/g, 'sax').replace(/contrabass|string bass/g, 'double bass').replace(/violoncello/g, 'cello').replace(/\bbari\b/g, 'baritone');
  let best = null;
  for (const [id, I] of Object.entries(INSTRUMENTS)) {
    const base = I.name.toLowerCase().replace(/\s*\(.*\)/, '').replace(/\s+in\s+.*$/, '');
    if (!t.includes(base)) continue;
    const sc = base.length * 10 + (I.x.s === semis ? 5 : 0);
    if (!best || sc > best.sc) best = { id, sc };
  }
  return best && best.id;
}

async function unzip(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), dec = new TextDecoder();
  let e = buf.byteLength - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const files = {}; let o = dv.getUint32(e + 16, true);
  for (let i = 0, n = dv.getUint16(e + 10, true); i < n; i++) {
    const nl = dv.getUint16(o + 28, true), name = dec.decode(u8.subarray(o + 46, o + 46 + nl));
    files[name] = { m: dv.getUint16(o + 10, true), size: dv.getUint32(o + 20, true), off: dv.getUint32(o + 42, true) };
    o += 46 + nl + dv.getUint16(o + 30, true) + dv.getUint16(o + 32, true);
  }
  const read = async name => {
    const f = files[name], lo = f.off, st = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true), data = u8.subarray(st, st + f.size);
    if (f.m === 0) return dec.decode(data);
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  let root = null;
  if (files['META-INF/container.xml']) root = (/full-path="([^"]+)"/.exec(await read('META-INF/container.xml')) || [])[1];
  if (!root || !files[root]) root = Object.keys(files).find(n => !n.startsWith('META-INF') && /\.(xml|musicxml)$/i.test(n));
  if (!root) throw new Error('no score in zip');
  return read(root);
}

export function parseMusicXML(xml, KEYS, TIME_SIGS) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const sp = doc.querySelector('score-partwise');
  if (!sp) throw new Error(doc.querySelector('score-timewise') ? 'timewise' : 'not MusicXML');
  const title = txt(kid(sp, 'work'), 'work-title') || txt(sp, 'movement-title') || '';
  const names = {}; doc.querySelectorAll('part-list > score-part').forEach(s => { names[s.getAttribute('id')] = [txt(s, 'part-name') || '', txt(s, 'score-instrument/instrument-name') || '']; });
  let ts = null, tempo = null, total = 0, skipped = 0, keyF = null, minor = false;
  const parts = [], harmonies = {};
  for (const part of sp.querySelectorAll(':scope > part')) {
    const [pname, iname] = names[part.getAttribute('id')] || ['', ''];
    let div = 1, staves = 1, tr = { d: 0, s: 0 }, wKeyF = 0, pMinor = false, cap = null;
    const clefs = {}, staffNotes = {}, tcount = {};
    const measures = [...part.querySelectorAll(':scope > measure')];
    measures.forEach((m, mi) => {
      const cur = {}; // staff -> notes in this measure
      const voiceOf = {};
      for (const el of m.children) {
        if (el.tagName === 'attributes') {
          if (kid(el, 'divisions')) div = num(el, 'divisions', 1);
          if (kid(el, 'staves')) staves = num(el, 'staves', 1);
          const k = kid(el, 'key'); if (k && mi === 0) { wKeyF = num(k, 'fifths'); pMinor = txt(k, 'mode') === 'minor'; }
          const t = kid(el, 'time'); if (t && !ts) { const b = num(t, 'beats', 4), v = num(t, 'beat-type', 4);
            ts = TIME_SIGS.find(x => !x.placeholder && x.b === b && x.v === v) || { label: 'Custom', sub: `${b}/${v}`, b, v, cap: b * 8 / v, beatUnit: v, bul: '♩' }; }
          [...el.children].filter(c => c.tagName === 'clef').forEach(c => { const s = +(c.getAttribute('number') || 1); if (clefs[s]) return;
            const sign = txt(c, 'sign'), line = num(c, 'line', 0);
            clefs[s] = sign === 'F' ? 'bass' : sign === 'C' ? (line === 4 ? 'tenor' : 'alto') : 'treble'; });
          const x = kid(el, 'transpose'); if (x && mi === 0) { const o = num(x, 'octave-change'); tr = { d: num(x, 'diatonic') + 7 * o, s: num(x, 'chromatic') + 12 * o }; }
        } else if (el.tagName === 'direction' || el.tagName === 'sound') {
          const snd = el.tagName === 'sound' ? el : kid(el, 'sound');
          if (snd && snd.getAttribute('tempo') && tempo == null) tempo = Math.round(+snd.getAttribute('tempo'));
        } else if (el.tagName === 'harmony') {
          if (harmonies[mi] || !kid(el, 'root')) continue;
          const st = txt(el, 'root/root-step'), al = num(el, 'root/root-alter');
          const r = rootIn(st + (al > 0 ? '#' : al < 0 ? 'b' : ''), tr.s);
          harmonies[mi] = { measure: mi, root: r.step + (r.alter > 0 ? '#' : r.alter < 0 ? 'b' : ''), quality: QUAL[txt(el, 'kind')] || 'maj' };
        } else if (el.tagName === 'note') {
          if (kid(el, 'grace') || kid(el, 'cue')) continue;
          const s = +(txt(el, 'staff') || 1), v = txt(el, 'voice') || '1';
          if (voiceOf[s] == null) voiceOf[s] = v;
          if (v !== voiceOf[s]) { skipped++; continue; }
          const list = cur[s] || (cur[s] = []);
          const pitch = kid(el, 'pitch');
          let pc = null;
          if (pitch) { const L = txt(pitch, 'step'), oc = num(pitch, 'octave', 4), al = Math.round(num(pitch, 'alter'));
            pc = { st: oc * 7 + LET.indexOf(L) + tr.d, midi: (oc + 1) * 12 + SEMI[L] + al + tr.s }; }
          if (kid(el, 'chord')) { const last = list[list.length - 1]; skipped++;
            if (pc && last && last._pc && pc.midi > last._pc.midi) last._pc = pc; continue; }
          const dur8 = num(el, 'duration') / div * 2;
          const tm = kid(el, 'time-modification'), trip = !!tm && num(tm, 'actual-notes') === 3 && num(tm, 'normal-notes') === 2;
          if (trip) tcount[s] = (tcount[s] || 0) + 1; else tcount[s] = 0;
          const type = TYPE_D[txt(el, 'type')];
          const d = type || (VALS.find(([x]) => Math.abs(x - dur8 * (trip ? 1.5 : 1)) < 0.01) || [0, 4])[1];
          const dot = !!kid(el, 'dot');
          if (kid(el, 'rest') || !pc) { const r = mkRest(dur8); r.d = d; r.dot = dot; list.push(r); continue; }
          const tied = [...el.children].some(c => c.tagName === 'tie' && c.getAttribute('type') === 'stop');
          list.push({ d, dot, dur8, rest: false, triplet: trip, tripletPos: trip ? (tcount[s] - 1) % 3 : null, tied, current: false, pitched: true, _pc: pc });
        }
      }
      if (cap == null) cap = (ts || { cap: 8 }).cap;
      for (let s = 1; s <= staves; s++) {
        const list = cur[s] || [], len = list.reduce((a, n) => a + n.dur8, 0);
        const pad = len < cap - 0.01 ? rests(cap - len) : [];
        (staffNotes[s] || (staffNotes[s] = [])).push(...(mi === 0 ? pad.concat(list) : list.concat(pad)));
      }
    });
    total = Math.max(total, measures.length);
    if (keyF == null) { keyF = norm(wKeyF + tr.s * 7); minor = pMinor; }
    const instId = (findInst(pname, tr.s) || findInst(iname, tr.s)), inst = instId && INSTRUMENTS[instId];
    for (let s = 1; s <= staves && parts.length < MAX_PARTS; s++) {
      const cf = norm(wKeyF + tr.s * 7), K = KEYS[cf >= 0 ? cf : 12 + cf];
      const keysig = { idx: cf >= 0 ? cf : 12 + cf, name: pMinor ? K.rel : K.name, major: !pMinor, acc: K.acc, type: K.type };
      const wc = clefs[s] || 'treble';
      const clef = (tr.s && inst) ? storeClef(inst) : wc;
      const notes = (staffNotes[s] || []).map(n => {
        if (n.rest) return n;
        const { st, midi } = n._pc, L = LET[((st % 7) + 7) % 7], oct = Math.floor(st / 7), eff = midi - ((oct + 1) * 12 + SEMI[L]);
        const acc = eff === CmpSheet._keyAccForLetter(L, keysig) ? null : eff;
        const { _pc, ...rest } = n;
        return { ...rest, p: L + (eff > 0 ? '#'.repeat(eff) : 'b'.repeat(-eff)) + oct, staffPos: st - center(clef), acc };
      });
      const nm = staves > 1 ? `${pname || 'Part'} ${s === 1 ? 'RH' : s === 2 ? 'LH' : s}` : (pname || null);
      parts.push({ notes, clef, keysig, tone: inst ? inst.tone : 'piano', inst: instId || null, name: nm, wclef: inst && wc !== inst.clef ? wc : null, mute: false, solo: false });
    }
  }
  if (!parts.length) throw new Error('no parts');
  const QL = Cmp._CHORD_QUALITY_LABELS || {};
  const _harmonies = Object.values(harmonies).map(h => ({ ...h, label: h.root + (QL[h.quality] || '') }));
  return { title, ts: ts || TIME_SIGS[1], totalMeasures: Math.max(1, total), tempo: tempo || 100, parts, _tab: 'melody', _harmonies, skipped };
}

extend(Cmp, {
  importMusicXML() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.musicxml,.mxl,.xml,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml';
    inp.onchange = () => { const f = inp.files && inp.files[0]; if (f) this._importMusicXMLFile(f); };
    inp.click();
  },
  async _importMusicXMLFile(f) {
    let s;
    try {
      const buf = await f.arrayBuffer(), u = new Uint8Array(buf, 0, 2);
      const xml = (u[0] === 0x50 && u[1] === 0x4b) ? await unzip(buf) : new TextDecoder().decode(buf);
      s = parseMusicXML(xml, this.KEYS, this.TIME_SIGS);
    } catch (e) {
      Toast.show({ ic: '⚠', title: 'Could not import', sub: e.message === 'timewise' ? 'This MusicXML is "timewise"; export it as partwise.' : 'That file is not a MusicXML score.', type: 'e' });
      return;
    }
    if (!s.title) s.title = f.name.replace(/\.(musicxml|mxl|xml)$/i, '');
    this._currentSaveId = null;
    this._openComp(s, 'Imported');
    this._harmonies = s._harmonies; this._updateHarmonyUI && this._updateHarmonyUI(); this.render();
    if (s.skipped) Toast.show({ ic: '📂', title: 'Imported', sub: `"${s.title}". Kept the first voice per staff and the top note of chords.` });
  },
});
