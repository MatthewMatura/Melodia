// Mojo Studios: Home ("Chroma" bento): Mojo, the hero wave and the live tiles.
// Tile art is drawn once; the wave and the Sight-Read playhead animate only while Home is on screen.
import { Cmp } from './cmp.js';
import { U } from '../core/storage.js';

const NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (t, a, p) => { const e = document.createElementNS(NS, t); for(const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const P = i => `var(--p${((i % 12) + 12) % 12})`;
let built = false, lines = [], notes = [], head = null, raf = 0, t0 = 0;

function build(){
  const W = document.getElementById('hm-wave'); if(!W) return false;
  W.setAttribute('viewBox', '0 0 1000 140');
  const g = el('linearGradient', { id: 'hm-spec', x1: 0, x2: 1 }, el('defs', {}, W));
  [8, 10, 0, 2, 4, 6].forEach((p, i) => el('stop', { offset: i / 5, 'stop-color': P(p) }, g));
  lines = [0, 1, 2, 3, 4].map(i => el('path', { fill: 'none', stroke: 'url(#hm-spec)', 'stroke-width': 1.2, opacity: .35 + i * .1 }, W));
  // Sight-Read: notes light up in pitch colour as the playhead passes
  const S = document.getElementById('hm-staff'), gap = 12, bot = 96;
  for(let i = 0; i < 5; i++) el('line', { x1: 0, x2: 640, y1: bot - i * gap, y2: bot - i * gap, stroke: 'var(--line-2)' }, S);
  const seq = [['G4',7],['B4',11],['D5',2],['G5',7],['F#5',6],['D5',2],['C5',0],['A4',9],['B4',11],['G4',7],['A4',9],['F#4',6],['G4',7]];
  const step = { C: -2, D: -1, E: 0, F: 1, G: 2, A: 3, B: 4 };
  notes = seq.map(([n, pc], i) => {
    const st = step[n[0]] + (+n.slice(-1) - 4) * 7, y = bot - st * gap / 2, x = 30 + i * 46, up = st < 4;
    const gg = el('g', { style: 'color:var(--ink);transition:color .25s' }, S);
    el('ellipse', { cx: x, cy: y, rx: 7.2, ry: 5.2, transform: `rotate(-20 ${x} ${y})`, fill: 'currentColor' }, gg);
    el('line', { x1: up ? x + 6.5 : x - 6.5, x2: up ? x + 6.5 : x - 6.5, y1: y, y2: up ? y - 34 : y + 34, stroke: 'currentColor', 'stroke-width': 1.4 }, gg);
    return { g: gg, x, pc };
  });
  head = el('rect', { x: 0, y: 30, width: 2, height: 76, rx: 1, fill: 'var(--ink)', opacity: .5 }, S);
  // Learn: circle of fifths
  const C = document.getElementById('hm-cof'), names = ['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F'];
  el('circle', { cx: 100, cy: 100, r: 70, fill: 'none', stroke: 'var(--line-2)' }, C);
  names.forEach((n, i) => {
    const a = i / 12 * 2 * Math.PI - Math.PI / 2, x = 100 + 70 * Math.cos(a), y = 100 + 70 * Math.sin(a);
    el('circle', { cx: x, cy: y, r: 13, fill: P(i * 7) }, C);
    el('text', { x, y: y + 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: '#0b0b0c', 'font-family': 'Geist,system-ui' }, C).textContent = n;
  });
  el('text', { x: 100, y: 108, 'text-anchor': 'middle', 'font-size': 26, 'font-style': 'italic', fill: 'var(--ink)', 'font-family': 'Instrument Serif,serif' }, C).textContent = 'G';
  // Compose: a little three-part score
  const SC = document.getElementById('hm-score');
  [0, 1, 2].forEach(s => { const b = 10 + s * 26;
    for(let i = 0; i < 5; i++) el('line', { x1: 0, x2: 300, y1: b + i * 4, y2: b + i * 4, stroke: 'var(--line-2)', 'stroke-width': .8 }, SC);
    for(let k = 0; k < 9; k++) el('ellipse', { cx: 18 + k * 32, cy: b + ((k * 3 + s * 5) % 9) * 2, rx: 3.6, ry: 2.6, fill: P([4,7,11,0,2,4,9,7,4][(k + s * 3) % 9]) }, SC);
  });
  // Reps: G major scale ladder
  const L = document.getElementById('hm-ladder');
  [7, 9, 11, 0, 2, 4, 6, 7].forEach((pc, i) => { const d = document.createElement('i'); d.style.cssText = `height:${22 + i * 10}%;background:${P(pc)}`; L.appendChild(d); });
  // Transcribe: sound bars
  const B = document.getElementById('hm-bars');
  for(let i = 0; i < 34; i++){ const d = document.createElement('i'); d.style.cssText = `height:${30 + Math.abs(Math.sin(i * 1.7)) * 70}%;animation-delay:${-i * .11}s;background:${P(9 + Math.round(i / 34 * 4))}`; B.appendChild(d); }
  return true;
}

function wave(t){
  lines.forEach((l, i) => { let d = ''; for(let x = 0; x <= 1000; x += 20){ const y = 40 + i * 14 + Math.sin(x / 140 + t + i * .5) * 6 * Math.sin(x / 1000 * Math.PI); d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1); } l.setAttribute('d', d); });
}

function frame(now){
  const v = document.getElementById('view-home');
  if(!v || !v.classList.contains('active')){ raf = 0; return; }
  const t = (now - t0) / 1000; wave(t * .8);
  const x = ((t * 110) % 700) - 20; head.setAttribute('x', x);
  notes.forEach(n => { n.g.style.color = x >= n.x - 8 ? P(n.pc) : 'var(--ink)'; });
  raf = requestAnimationFrame(frame);
}

Cmp.renderHome = function(){
  try { const m = document.getElementById('home-mascot'); if(m && this._mojoPreviewMarkup) m.innerHTML = this._mojoPreviewMarkup(184); } catch(e) {}
  if(!built) built = build();
  if(!built) return;
  const u = U.get(), meta = document.getElementById('hm-meta');
  if(meta) meta.innerHTML = (u.streak ? `<span><b>${u.streak}</b> day streak</span>` : '') + `<span><b>${u.xp || 0}</b> XP</span><span>Treble · 4/4 · 4 bars</span>`;
  if(calm){ wave(0); notes.forEach(n => n.g.style.color = P(n.pc)); head.style.display = 'none'; return; }
  if(!raf){ t0 = performance.now(); raf = requestAnimationFrame(frame); }
};
