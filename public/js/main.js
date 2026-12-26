import createVerovioModule from '../vendor/verovio/verovio-module.mjs';
import { VerovioToolkit } from '../vendor/verovio/verovio.mjs';
import { sampleScore, toMEI, evTicks, outOfRange, viewClef } from './score.js';
import * as E from './edit.js';
import { openSetup } from './setup.js';

const $ = id => document.getElementById(id);
const el = $('score');
let score = sampleScore();

const SCALE = 42; // Verovio zoom (%): staff size on screen
let tk, width = 0;

// Selection: events a..b of one part (null = nothing selected).
// While writing, `caret` is where the next note goes and a..b is the note just written.
let sel = null; // { part, a, b, caret }
let dur = 4, dots = 0; // length of the next note
let clip = [];
const undo = [], redo = [];

/* ---------- drawing ---------- */
function render() {
  // Verovio works in its own units: page width = px * 100 / scale
  width = el.clientWidth;
  tk.setOptions({
    pageWidth: Math.round(Math.max(320, width) * 100 / SCALE), scale: SCALE,
    pageMarginLeft: 40, pageMarginRight: 10, pageMarginTop: 0, pageMarginBottom: 0,
    pageHeight: 60000, adjustPageHeight: true, breaks: 'auto', condense: 'none', svgViewBox: true, footer: 'none', header: 'auto',
  });
  tk.loadData(toMEI(score));
  let svg = '';
  for (let p = 1; p <= tk.getPageCount(); p++) svg += tk.renderToSVG(p);
  el.innerHTML = svg + '<div class="caret" id="caret" hidden></div><div class="ghost" id="ghost" hidden></div>';
  $('doc-title').textContent = score.title || 'Untitled score';
  score.parts.forEach((p, i) => p.measures.forEach((evs, m) => evs.forEach((ev, j) => {
    if (ev.p && outOfRange(p, ev.p)) $(`n${i}-${m}-${j}`).classList.add('out');
  })));
  measure();
  paint();
}

// Where every staff and note is, in px from the top left of the score
let staves = [];
function measure() {
  const o = el.getBoundingClientRect();
  const box = n => { const r = n.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top }; };
  staves = [];
  score.parts.forEach((p, part) => p.measures.forEach((evs, bar) => {
    const g = $(`s${part}-${bar}`);
    const lines = [...g.querySelectorAll(':scope > path')].map(box);
    const top = lines[0].t, bottom = lines.at(-1).b;
    const evBox = evs.map((ev, i) => { const n = $(`n${part}-${bar}-${i}`); return box(n.querySelector('.notehead') || n); });
    const head = Math.max(lines[0].l, ...[...g.querySelectorAll('.clef,.keySig,.meterSig')].map(n => box(n).r));
    staves.push({ part, bar, evBox, l: lines[0].l, r: lines[0].r, top, bottom, half: (bottom - top) / 8, head });
  }));
  // A whole-bar rest is drawn mid-bar, but its note goes on beat 1
  for (const s of staves) {
    s.x = s.evBox.map(b => (b.l + b.r) / 2);
    if (score.parts[s.part].measures[s.bar][0].bar) {
      const other = staves.find(q => q.bar === s.bar && !score.parts[q.part].measures[q.bar][0].bar);
      s.x[0] = other ? (other.evBox[0].l + other.evBox[0].r) / 2 : s.head + s.half * 5;
    }
  }
}

function paint(follow) {
  el.querySelectorAll('.sel').forEach(n => n.classList.remove('sel'));
  const caret = $('caret');
  caret.hidden = !sel?.caret;
  if (sel) {
    for (const e of E.range(score, sel.part, sel.a, sel.b)) {
      const n = $(`n${sel.part}-${e.bar}-${E.eventAt(score, sel.part, e).i}`);
      n?.classList.add('sel');
      if (follow && !sel.caret) keepInView(n);
    }
    if (sel.caret) {
      const c = E.eventAt(score, sel.part, sel.caret);
      const s = staves.find(q => q.part === sel.part && q.bar === (c ? sel.caret.bar : E.nBars(score) - 1));
      const w = s.half * 4, x = c ? s.x[c.i] - w / 2 : s.r + 2;
      Object.assign(caret.style, { left: x + 'px', width: (c ? w : w / 2) + 'px', top: s.top - s.half * 3 + 'px', height: s.bottom - s.top + s.half * 6 + 'px' });
      if (follow) keepInView(caret);
    }
  }
  const one = sel && !sel.caret && E.cmp(sel.a, sel.b) === 0 ? E.eventAt(score, sel.part, sel.a)?.ev : null;
  if (one?.p) ({ dur, dots } = one);
  const last = sel && E.eventAt(score, sel.part, sel.a)?.ev;
  document.querySelectorAll('[data-do]').forEach(b => {
    const k = b.dataset.do;
    if (k.startsWith('dur')) b.ariaPressed = String(k === 'dur' + dur);
    if (k === 'dot') b.ariaPressed = String(!!dots);
    if (k === 'tie') b.ariaPressed = String(!!last?.tie);
    if (k === 'undo') b.disabled = !undo.length;
    if (k === 'redo') b.disabled = !redo.length;
    if (['delete', 'delbar', 'sharp', 'flat', 'natural', 'tie'].includes(k)) b.disabled = !sel;
  });
}
function keepInView(n) {
  const r = n.getBoundingClientRect();
  if (r.top < 100) scrollBy(0, r.top - 140);
  else if (r.bottom > innerHeight - 20) scrollBy(0, r.bottom - innerHeight + 60);
}

let toastT;
function toast(msg) {
  $('toast').textContent = msg;
  $('toast').classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => $('toast').classList.remove('on'), 2200);
}

/* ---------- edits ---------- */
const snap = () => JSON.stringify({ score, sel });
function edit(fn) {
  const before = snap();
  fn();
  if (JSON.stringify(score) !== JSON.stringify(JSON.parse(before).score)) {
    undo.push(before);
    if (undo.length > 200) undo.shift();
    redo.length = 0;
    render();
  }
  paint(true);
}
function travel(from, to) {
  if (!from.length) return;
  to.push(snap());
  ({ score, sel } = JSON.parse(from.pop()));
  render();
  paint(true);
}

const len = () => evTicks(score, { dur, dots });
const select = (part, a, b = a) => { sel = { part, a, b, caret: null }; };
const lo = () => (E.cmp(sel.a, sel.b) <= 0 ? sel.a : sel.b);
// Keep a..b in order for the edits that need it
const span = () => { const a = lo(); return [a, a === sel.a ? sel.b : sel.a]; };

function put(part, pos, pitch) {
  edit(() => { sel = { part, a: pos, b: pos, caret: E.write(score, part, pos, pitch, len()) }; });
  checkRange();
}
function checkRange() {
  const part = score.parts[sel.part], p = E.eventAt(score, sel.part, sel.a)?.ev.p;
  const out = p && outOfRange(part, p);
  if (out) toast(`Too ${out < 0 ? 'low' : 'high'} for ${part.name}`);
}
function needSel() {
  if (!sel) sel = { part: 0, a: { bar: 0, t: 0 }, b: { bar: 0, t: 0 }, caret: null };
  return sel.caret || lo();
}
function typeLetter(letter) {
  const pos = needSel();
  put(sel.part, pos, E.pitchForLetter(score, sel.part, pos, letter));
}
function setLength(d, dt) {
  if (d === 64) dt = 0;
  const single = sel && !sel.caret && E.cmp(sel.a, sel.b) === 0;
  const ev = single && E.eventAt(score, sel.part, sel.a).ev;
  if (sel && !sel.caret && !single) return toast('Select one note to change its length');
  dur = d; dots = dt;
  if (ev?.p) edit(() => E.write(score, sel.part, sel.a, ev.p, len()));
  else paint();
}
function pitchEdit(fn) {
  if (!sel) return;
  edit(() => E.repitch(score, sel.part, ...span(), fn));
  checkRange();
}
function tie() {
  if (!sel) return;
  const at = span()[1], { ev } = E.eventAt(score, sel.part, at);
  if (!ev.p) return toast('Select a note to tie');
  if (sel.caret) { // writing: add the same note again, tied
    return edit(() => {
      const pos = sel.caret;
      const end = E.write(score, sel.part, pos, ev.p, len());
      E.eventAt(score, sel.part, E.prev(score, sel.part, pos)).ev.tie = true;
      sel = { part: sel.part, a: pos, b: pos, caret: end };
    });
  }
  const nx = E.eventAt(score, sel.part, E.next(score, sel.part, at));
  if (nx?.ev.p !== ev.p) return toast('A tie needs the same note next');
  edit(() => { if (ev.tie) delete ev.tie; else ev.tie = true; });
}
function erase() {
  if (!sel) return;
  edit(() => {
    const [a, b] = span();
    E.erase(score, sel.part, a, b);
    const at = { bar: a.bar, t: E.eventAt(score, sel.part, a).t };
    // While writing, step back so the next note goes where the deleted one was
    sel = { part: sel.part, a: at, b: at, caret: null };
  });
}
function copy() {
  if (!sel) return false;
  clip = E.range(score, sel.part, ...span()).map(({ ev }) => ({ p: ev.p, tie: !!ev.tie, len: evTicks(score, ev) }));
  return true;
}
function paste() {
  if (!clip.length) return;
  const start = needSel();
  edit(() => {
    let pos = start;
    for (const c of clip) pos = E.write(score, sel.part, pos, c.p, c.len, false);
    // Ties last: each one needs its next note in place
    let t = start;
    clip.forEach((c, i) => {
      let left = c.len;
      while (left > 0) {
        const { ev } = E.eventAt(score, sel.part, t);
        left -= evTicks(score, ev);
        if (!left && c.tie && clip[i + 1]?.p === c.p) ev.tie = true;
        t = E.next(score, sel.part, t);
      }
    });
    select(sel.part, start, E.prev(score, sel.part, pos));
  });
}
function move(dir, extend) {
  if (!sel) { needSel(); return paint(true); }
  const { part } = sel;
  if (sel.caret) {
    const c = sel.caret;
    if (dir < 0 || !E.eventAt(score, part, c)) sel.caret = null;
    else select(part, c);
  } else {
    // b is the end that moves
    const from = extend ? sel.b : dir < 0 ? lo() : span()[1];
    const to = dir < 0 ? E.prev(score, part, from) : E.next(score, part, from);
    const at = to && E.eventAt(score, part, to) ? to : from;
    if (extend) sel.b = at; else select(part, at);
  }
  paint(true);
}
function bars(add) {
  edit(() => {
    if (add) {
      const at = sel ? Math.min(span()[1].bar + 1, E.nBars(score)) : E.nBars(score);
      E.addBar(score, at);
      select(sel?.part ?? 0, { bar: at, t: 0 });
    } else if (sel) {
      const [a, b] = span();
      E.deleteBars(score, a.bar, b.bar);
      select(sel.part, { bar: Math.min(a.bar, E.nBars(score) - 1), t: 0 });
    }
  });
}

function act(k) {
  if (k.startsWith('dur')) return setLength(+k.slice(3), dots);
  ({
    dot: () => setLength(dur, dots ? 0 : 1),
    rest: () => { const pos = needSel(); put(sel.part, pos, null); },
    sharp: () => pitchEdit(E.setAlter(1)),
    flat: () => pitchEdit(E.setAlter(-1)),
    natural: () => pitchEdit(E.setAlter(0)),
    tie, delete: erase,
    undo: () => travel(undo, redo),
    redo: () => travel(redo, undo),
    addbar: () => bars(true),
    delbar: () => bars(false),
    setup: () => openSetup(score, s => edit(() => { score = s; sel = null; })),
    help: () => $('help').showModal(),
  })[k]();
}

/* ---------- mouse and touch ---------- */
// What is under the pointer: an event to select, or a place to write a note
function hit(e) {
  const o = el.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top;
  let s = null, best = Infinity;
  for (const q of staves) {
    if (x < q.l || x > q.r) continue;
    const d = Math.max(q.top - y, y - q.bottom, 0);
    if (d < best && d < q.half * 11) { best = d; s = q; }
  }
  if (!s) return null;
  const evs = score.parts[s.part].measures[s.bar];
  let i = 0;
  s.x.forEach((c, k) => { if (Math.abs(c - x) < Math.abs(s.x[i] - x)) i = k; });
  const b = s.evBox[i], pos = E.startOf(score, s.part, s.bar, i);
  const onGlyph = x > b.l - 3 && x < b.r + 3 && y > b.t - 2 && y < b.b + 2;
  if (evs[i].p || onGlyph) return { part: s.part, pos };
  const step = Math.round((s.bottom - y) / s.half);
  return { part: s.part, pos, dia: E.clefBottom(viewClef(score.parts[s.part])) + step, x: s.x[i], y: s.bottom - step * s.half, half: s.half };
}
el.addEventListener('click', e => {
  const h = hit(e);
  if (!h) { sel = null; return paint(); }
  if (h.dia != null && !e.shiftKey) return put(h.part, h.pos, E.pitchFor(score, h.part, h.pos, h.dia));
  if (e.shiftKey && sel?.part === h.part) { sel.b = h.pos; sel.caret = null; } else select(h.part, h.pos);
  paint();
});
el.addEventListener('pointermove', e => {
  const g = $('ghost');
  if (!g || e.pointerType === 'touch') return;
  const h = hit(e);
  g.hidden = h?.dia == null;
  el.style.cursor = h ? 'pointer' : '';
  if (!g.hidden) Object.assign(g.style, { left: h.x + 'px', top: h.y + 'px', width: h.half * 2.6 + 'px', height: h.half * 1.9 + 'px' });
});
el.addEventListener('pointerleave', () => { if ($('ghost')) $('ghost').hidden = true; });
document.querySelector('.bar').addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (b && tk) act(b.dataset.do);
});

/* ---------- keyboard ---------- */
addEventListener('keydown', e => {
  if (!tk || document.querySelector('dialog[open]') || e.altKey || e.target.closest?.('input,textarea,[contenteditable]')) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  let run;
  if (e.ctrlKey || e.metaKey) {
    run = {
      z: () => act(e.shiftKey ? 'redo' : 'undo'),
      y: () => act('redo'),
      c: copy,
      x: () => copy() && erase(),
      v: paste,
      a: () => { const part = sel?.part ?? 0; select(part, { bar: 0, t: 0 }, E.prev(score, part, { bar: E.nBars(score), t: 0 })); paint(); },
      ArrowUp: () => pitchEdit(E.shift(score, sel?.part, 7)),
      ArrowDown: () => pitchEdit(E.shift(score, sel?.part, -7)),
    }[k];
  } else if (/^[a-g]$/.test(k)) run = () => typeLetter(k.toUpperCase());
  else if (/^[1-7]$/.test(k)) run = () => act('dur' + 2 ** (k - 1));
  else {
    const oct = e.shiftKey ? 7 : 1;
    run = {
      r: () => act('rest'), 0: () => act('rest'), '.': () => act('dot'),
      '#': () => act('sharp'), '+': () => act('sharp'), '=': () => act('sharp'), '-': () => act('flat'), n: () => act('natural'),
      t: tie, '?': () => act('help'),
      ArrowUp: () => pitchEdit(E.shift(score, sel?.part, oct)),
      ArrowDown: () => pitchEdit(E.shift(score, sel?.part, -oct)),
      ArrowLeft: () => move(-1, e.shiftKey), ArrowRight: () => move(1, e.shiftKey),
      Backspace: erase, Delete: erase,
      Escape: () => { sel = null; paint(); },
    }[k];
    // With nothing selected, up and down scroll the page as usual
    if (!sel && /^Arrow(Up|Down)$/.test(k)) run = null;
  }
  if (run) { e.preventDefault(); run(); }
});

(async () => {
  try {
    tk = new VerovioToolkit(await createVerovioModule());
    render();
    let t;
    new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (el.clientWidth !== width) render(); }, 120); }).observe(el);
  } catch (e) {
    tk = null;
    el.innerHTML = '<p class="loading">The score couldn’t load. Try reloading the page.</p>';
    console.error(e);
  }
})();
