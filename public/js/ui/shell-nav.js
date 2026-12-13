/* Mojo Studios: app shell: rail and dock navigation, Settings menu, theme (Auto, Light, Dark).
   Loaded last so it wraps the final Cmp.navTo (after hooks.js and transcribe.js). */
const R = document.documentElement;
const THEME_KEY = 'mojo:theme';

function setTheme(t){
  if(t === 'light' || t === 'dark') R.setAttribute('data-theme', t); else { t = 'auto'; R.removeAttribute('data-theme'); }
  try { localStorage.setItem(THEME_KEY, t); } catch(e) {}
  document.querySelectorAll('#ms-theme button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
}

function markActive(dest){
  document.querySelectorAll('.ms-nav[data-nav]').forEach(n => n.classList.toggle('on', n.dataset.nav === dest));
}

function initShell(){
  const C = window.Cmp, menu = document.getElementById('ms-set');
  if(!C || !menu) return;
  let saved = 'auto'; try { saved = localStorage.getItem(THEME_KEY) || 'auto'; } catch(e) {}
  setTheme(saved);
  document.getElementById('ms-theme').onclick = e => { const b = e.target.closest('button'); if(b) setTheme(b.dataset.t); };

  const nav = C.navTo.bind(C);
  C.navTo = function(d){ nav(d); markActive(d); };
  document.querySelectorAll('[data-nav]').forEach(n => n.addEventListener('click', () => { menu.hidden = true; C.navTo(n.dataset.nav); }));

  document.querySelectorAll('[data-settings]').forEach(n => n.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; }));
  document.addEventListener('click', e => { if(!menu.hidden && !menu.contains(e.target)) menu.hidden = true; });
  document.addEventListener('keydown', e => { if(e.key === 'Escape') menu.hidden = true; });
  markActive('home');
}

document.addEventListener('DOMContentLoaded', initShell); // modules run before DOMContentLoaded; this keeps the wrap after transcribe.js
