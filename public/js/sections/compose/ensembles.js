// Mojo Studios: Compose ensembles and part setup: start from an ensemble, name / reorder parts,
// and transpose the whole score to a new key. Methods of the main app object (Cmp); `this` is Cmp.
import { Toast } from '../../ui/toast.js';
import { Cmp, extend } from '../../app/cmp.js';
import { INSTRUMENTS, instOf, fifths, toWritten } from '../../notation/instruments.js';

// [instrument id, part name, optional written clef]
const ENSEMBLES = {
  piano:          ['Piano (grand staff)', [['piano', 'Piano RH'], ['piano', 'Piano LH', 'bass']]],
  string_quartet: ['String quartet', [['violin', 'Violin I'], ['violin', 'Violin II'], ['viola', 'Viola'], ['cello', 'Cello']]],
  string_orch:    ['String orchestra', [['violin', 'Violin I'], ['violin', 'Violin II'], ['viola', 'Viola'], ['cello', 'Cello'], ['dbass', 'Double Bass']]],
  piano_trio:     ['Piano trio', [['violin', 'Violin'], ['cello', 'Cello'], ['piano', 'Piano RH'], ['piano', 'Piano LH', 'bass']]],
  wind_quintet:   ['Wind quintet', [['flute', 'Flute'], ['oboe', 'Oboe'], ['clarinet', 'Clarinet in B♭'], ['horn', 'Horn in F'], ['bassoon', 'Bassoon']]],
  brass_quintet:  ['Brass quintet', [['trumpet', 'Trumpet I'], ['trumpet', 'Trumpet II'], ['horn', 'Horn in F'], ['trombone', 'Trombone'], ['tuba', 'Tuba']]],
  concert_band:   ['Concert band', [['flute', 'Flute'], ['oboe', 'Oboe'], ['clarinet', 'Clarinet I'], ['clarinet', 'Clarinet II'], ['bass_clarinet', 'Bass Clarinet'],
    ['alto_sax', 'Alto Sax'], ['tenor_sax', 'Tenor Sax'], ['bari_sax', 'Baritone Sax'], ['trumpet', 'Trumpet I'], ['trumpet', 'Trumpet II'],
    ['horn', 'Horn in F'], ['trombone', 'Trombone'], ['euphonium', 'Euphonium'], ['tuba', 'Tuba']]],
  satb:           ['Choir (SATB)', [['soprano', 'Soprano'], ['alto_voice', 'Alto'], ['tenor_voice', 'Tenor'], ['bass_voice', 'Bass']]],
};
export const MAX_PARTS = 16;
export const ensembleOptionsHtml = () => Object.entries(ENSEMBLES).map(([id, [n]]) => `<option value="${id}">${n}</option>`).join('');

// Concert clef the notes are stored in: low instruments in bass clef, viola stays in alto.
export const storeClef = (inst, wclef) => {
  if (wclef) return wclef;
  if (inst.clef === 'alto') return 'alto';
  return (inst.e[0] + inst.e[1]) / 2 < 57 ? 'bass' : 'treble';
};

const LET = 'CDEFGAB', PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MAJ_L = { '-5': 'D', '-4': 'A', '-3': 'E', '-2': 'B', '-1': 'F', 0: 'C', 1: 'G', 2: 'D', 3: 'A', 4: 'E', 5: 'B', 6: 'F' };
const norm = f => { f = ((f % 12) + 12) % 12; return f > 6 ? f - 12 : f; };           // -5..6, as in Cmp.KEYS
const keyIdx = f => (f >= 0 ? f : 12 + f);
const tonicLetter = k => { const L = MAJ_L[norm(fifths(k))]; return k && k.major === false ? LET[(LET.indexOf(L) + 5) % 7] : L; };
const tonicPc = k => ((fifths(k) * 7) % 12 + 12 + (k && k.major === false ? 9 : 0)) % 12;

extend(Cmp, {
  ensembleOptionsHtml,
  applyEnsemble(id) {
    const e = ENSEMBLES[id]; if (!e) return;
    const hasNotes = this.parts.some(p => p.notes && p.notes.some(n => !n.rest));
    if (hasNotes && !confirm(`Start a ${e[0]} score? This replaces the current parts and their notes (Undo brings them back).`)) return;
    this._pushUndo();
    const key = this._keysig || { idx: 0, name: 'C', major: true, acc: 0, type: '#' };
    this.parts = e[1].map(([inst, name, wclef]) => {
      const I = INSTRUMENTS[inst];
      return { notes: [], clef: storeClef(I, wclef), keysig: { ...key }, tone: I.tone, inst, name, wclef: wclef || null };
    });
    this._activePart = 0; this._partView = null;
    this._updatePickLabels && this._updatePickLabels();
    if (this._tab === 'melody' && this._buildPitchButtons) this._buildPitchButtons();
    this.render();
    Toast.show({ ic: '🎻', title: e[0], sub: `${e[1].length} parts ready.` });
  },

  partName(i) { const p = this.parts[i]; return (p && (p.name || (instOf(p) || {}).name)) || `Part ${i + 1}`; },
  renamePart(i) {
    const p = this.parts[i]; if (!p) return;
    const v = prompt('Part name', this.partName(i)); if (v === null) return;
    p.name = v.trim().slice(0, 40) || null; this.render();
  },
  movePart(i, dir) {
    const j = i + dir; if (!this.parts[i] || !this.parts[j]) return;
    this._pushUndo();
    [this.parts[i], this.parts[j]] = [this.parts[j], this.parts[i]];
    if (this._activePart === i) this._activePart = j; else if (this._activePart === j) this._activePart = i;
    if (this._partView === i) this._partView = j; else if (this._partView === j) this._partView = i;
    this.render();
  },

  // Transpose every part (notes, key signatures and chord symbols) so the active part lands in Cmp.KEYS[idx].
  transposeScore(idx) {
    const tk = this.KEYS[idx], cur = this._keysig; if (!tk) return;
    if (!cur) { Toast.show({ ic: '🎼', title: 'Pick a key first', sub: '', type: 'e' }); return; }
    const major = cur.major !== false;
    const target = { idx, name: major ? tk.name : tk.rel, major, acc: tk.acc, type: tk.type };
    let s = (tonicPc(target) - tonicPc(cur) + 12) % 12; if (s > 6) s -= 12;
    if (s === 0) { Toast.show({ ic: '🎼', title: 'Already in that key', sub: '' }); return; }
    const dl = (LET.indexOf(tonicLetter(target)) - LET.indexOf(tonicLetter(cur)) + 7) % 7;
    const d = Math.abs(dl - s * 7 / 12) <= Math.abs(dl - 7 - s * 7 / 12) ? dl : dl - 7;
    this._pushUndo();
    const shift = { x: { d, s } };
    this.parts.forEach(p => {
      const ok = p.keysig || { acc: 0, type: '#', major };
      const nf = norm(fifths(ok) + s * 7), K = this.KEYS[keyIdx(nf)], mj = ok.major !== false;
      const nk = { ...ok, idx: keyIdx(nf), name: mj ? K.name : K.rel, major: mj, acc: K.acc, type: K.type };
      if (p.clef) p.notes.forEach(n => {
        if (n.rest || typeof n.staffPos !== 'number') return;
        const w = toWritten(n, p.clef, ok, shift, p.clef, nk);
        n.staffPos = w.staffPos; n.acc = w.acc;
        if (typeof n.p === 'string' && /^[A-G][#b]?-?\d+$/.test(n.p)) n.p = w.L + (w.eff === 1 ? '#' : w.eff === -1 ? 'b' : '') + w.oct;
      });
      p.keysig = nk;
    });
    (this._harmonies || []).forEach(h => {
      const m = /^([A-G])(#|b)?/.exec(h.root || ''); if (!m) return;
      const L = LET[(LET.indexOf(m[1]) + d + 70) % 7], pc = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + s + 24) % 12;
      let a = pc - PC[L]; if (a > 6) a -= 12; if (a < -6) a += 12;
      const r = L + (a === 1 ? '#' : a === -1 ? 'b' : a === 2 ? '##' : a === -2 ? 'bb' : '');
      if (h.label && h.label.startsWith(h.root)) h.label = r + h.label.slice(h.root.length);
      h.root = r;
    });
    this._updatePickLabels && this._updatePickLabels();
    if (this._tab === 'melody' && this._buildPitchButtons) this._buildPitchButtons();
    if (this._updateHarmonyUI) this._updateHarmonyUI();
    this.render();
    Toast.show({ ic: '🎼', title: `Transposed to ${target.name}`, sub: `${s > 0 ? 'Up' : 'Down'} ${Math.abs(s)} semitone${Math.abs(s) > 1 ? 's' : ''}. Undo to go back.` });
  },
  // Fill the Parts tab's ensemble and transpose menus (transpose follows the active part's mode)
  _refreshPartsTools() {
    const es = document.getElementById('cmp-ens-sel');
    if (es && es.options.length < 2) es.insertAdjacentHTML('beforeend', ensembleOptionsHtml());
    const ts = document.getElementById('cmp-trans-sel'); if (!ts) return;
    const mode = this._keysig && this._keysig.major === false ? 'minor' : 'major';
    if (ts.dataset.mode !== mode) { ts.dataset.mode = mode; ts.innerHTML = '<option value="">Transpose score…</option>' + this.transposeOptionsHtml(); }
  },
  // Transpose options: the 12 keys in the active part's mode
  transposeOptionsHtml() {
    const minor = this._keysig && this._keysig.major === false;
    return this.KEYS.map((k, i) => `<option value="${i}">${minor ? k.rel : k.name}${minor ? '' : ' major'}</option>`).join('');
  },
});
