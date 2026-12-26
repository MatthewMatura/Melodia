import createVerovioModule from '../vendor/verovio/verovio-module.mjs';
import { VerovioToolkit } from '../vendor/verovio/verovio.mjs';
import { sampleScore, toMEI } from './score.js';

const el = document.getElementById('score');
const score = sampleScore();
document.getElementById('doc-title').textContent = score.title;

const SCALE = 42; // Verovio zoom (%): staff size on screen
let tk;

function render() {
  // Verovio works in its own units: page width = px * 100 / scale
  const w = Math.max(320, el.clientWidth);
  tk.setOptions({
    pageWidth: Math.round(w * 100 / SCALE), scale: SCALE,
    pageMarginLeft: 40, pageMarginRight: 10, pageMarginTop: 0, pageMarginBottom: 0,
    adjustPageHeight: true, breaks: 'auto', svgViewBox: true, footer: 'none', header: 'auto',
  });
  tk.loadData(toMEI(score));
  let svg = '';
  for (let p = 1; p <= tk.getPageCount(); p++) svg += tk.renderToSVG(p);
  el.innerHTML = svg;
}

(async () => {
  try {
    tk = new VerovioToolkit(await createVerovioModule());
    render();
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(render, 120); }).observe(el);
  } catch (e) {
    el.innerHTML = '<p class="loading">The score couldn’t load. Try reloading the page.</p>';
    console.error(e);
  }
})();
