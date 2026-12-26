// The "Score setup" window. It works on a copy of the score and hands it back on Done.
import { FAMILIES, TRANSPOSITIONS, CLEFS, newParts } from './instruments.js';
import { barRest, nBars, setKey, setTime } from './edit.js';

const KEYS = ['C♭ / A♭m', 'G♭ / E♭m', 'D♭ / B♭m', 'A♭ / Fm', 'E♭ / Cm', 'B♭ / Gm', 'F / Dm', 'C / Am',
  'G / Em', 'D / Bm', 'A / F♯m', 'E / C♯m', 'B / G♯m', 'F♯ / D♯m', 'C♯ / A♯m'];
const TIMES = ['2/4', '3/4', '4/4', '5/4', '6/4', '2/2', '3/2', '3/8', '6/8', '7/8', '9/8', '12/8'];
const dlg = document.getElementById('setup'), form = dlg.querySelector('form'), list = document.getElementById('insts');
const F = form.elements;
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const opts = (items, cur) => items.map(([label, v]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(label)}</option>`).join('');
const pretty = p => (p || '').replace('#', '♯').replace(/(?<=.)b/, '♭');
// 'bb3', 'B♭3' -> 'Bb3'; '' -> ''; anything else -> null
const readPitch = v => {
  const s = v.trim().replace('♯', '#').replace('♭', 'b');
  return !s ? '' : /^[a-g][#b]?\d$/i.test(s) ? s[0].toUpperCase() + s.slice(1) : null;
};

F.key.innerHTML = opts(KEYS.map((k, i) => [k, i - 7]));
F.time.innerHTML = opts(TIMES.map(t => [t, t]));
F.add.innerHTML = '<option value="">+ Add an instrument…</option>' + Object.entries(FAMILIES).map(([fam, is]) =>
  `<optgroup label="${fam}">${opts(is.map(i => [i[0], i[0]]))}</optgroup>`).join('');

let draft, units, done; // units: one entry per instrument, each a list of its parts (two for piano)

const summary = p => [
  TRANSPOSITIONS.find(t => String(t[1]) === String(p.trans))?.[0],
  p.grand ? 'Grand staff' : CLEFS.find(c => c[1] === p.clef)[0],
  p.low || p.high ? `${pretty(p.low)}–${pretty(p.high)}` : 'No range',
].join(' · ');

function draw(open = -1) {
  list.innerHTML = units.map(([p], i) => `<li data-i="${i}">
    <div class="inst">
      <input name="name" value="${esc(p.name)}" aria-label="Instrument name" autocomplete="off">
      <button type="button" data-act="up" aria-label="Move up" title="Move up"${i ? '' : ' disabled'}>↑</button>
      <button type="button" data-act="down" aria-label="Move down" title="Move down"${i < units.length - 1 ? '' : ' disabled'}>↓</button>
      <button type="button" data-act="remove" aria-label="Remove" title="Remove"${units.length > 1 ? '' : ' disabled'}>✕</button>
    </div>
    <details${i === open ? ' open' : ''}><summary>${esc(summary(p))}</summary>
      <div class="fields">
        <label>Key<select name="trans">${opts(TRANSPOSITIONS, p.trans)}</select></label>
        ${p.grand ? '' : `<label>Clef<select name="clef">${opts(CLEFS, p.clef)}</select></label>`}
        <label>Lowest<input name="low" value="${pretty(p.low)}" autocomplete="off"></label>
        <label>Highest<input name="high" value="${pretty(p.high)}" autocomplete="off"></label>
      </div>
    </details></li>`).join('');
}

list.addEventListener('input', e => {
  const li = e.target.closest('li'), unit = units[li.dataset.i], { name, value } = e.target;
  let v = value;
  if (name === 'trans') v = value.split(',').map(Number);
  if (name === 'low' || name === 'high') {
    v = readPitch(value);
    e.target.setCustomValidity(v === null ? 'Type a note and octave, like G3 or Bb4' : '');
    if (v === null) return;
  }
  unit.forEach(p => { p[name] = v; });
  li.querySelector('summary').textContent = summary(unit[0]);
});
list.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const i = +b.closest('li').dataset.i, act = b.dataset.act;
  const [u] = units.splice(i, 1);
  if (act !== 'remove') units.splice(i + (act === 'up' ? -1 : 1), 0, u);
  draw();
});
F.add.addEventListener('change', () => {
  const inst = F.add.value;
  F.add.value = '';
  const names = units.map(u => u[0].name);
  let name = inst;
  for (let n = 2; names.includes(name); n++) name = `${inst} ${n}`;
  units.push(newParts(inst, name).map(p => ({ ...p, measures: Array.from({ length: nBars(draft) }, () => [barRest()]) })));
  draw();
  list.lastElementChild.scrollIntoView({ block: 'nearest' });
});
F.key.addEventListener('change', () => { F.move.closest('label').hidden = +F.key.value === draft.key; });
// A bad range in a closed row must be visible for the browser to point at it
form.addEventListener('invalid', e => { const d = e.target.closest('details'); if (d) d.open = true; }, true);
form.addEventListener('submit', e => {
  e.preventDefault();
  draft.parts = units.flat();
  draft.title = F.title.value.trim();
  draft.composer = F.composer.value.trim();
  draft.tempo = +F.tempo.value;
  setKey(draft, +F.key.value, F.move.checked);
  setTime(draft, F.time.value.split('/').map(Number));
  dlg.close();
  done(draft);
});
document.getElementById('setup-cancel').addEventListener('click', () => dlg.close());

dlg.addEventListener('close', () => document.activeElement?.blur()); // back to the score's shortcuts

export function openSetup(score, onDone) {
  draft = structuredClone(score);
  done = onDone;
  units = [];
  for (const p of draft.parts) if (p.lower) units.at(-1).push(p); else units.push([p]);
  F.title.value = draft.title;
  F.composer.value = draft.composer;
  F.key.value = draft.key;
  F.time.value = draft.time.join('/');
  F.tempo.value = draft.tempo;
  F.move.checked = true;
  F.move.closest('label').hidden = true;
  draw();
  dlg.showModal();
}
