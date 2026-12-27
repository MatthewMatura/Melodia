// The listening test page: the student plays, the coach says what mattered most and what to do next.
import createVerovioModule from '../../vendor/verovio/verovio-module.mjs';
import { VerovioToolkit } from '../../vendor/verovio/verovio.mjs';
import { sampleScore, toMEI } from '../score.js';
import { transpose } from '../edit.js';
import { newParts } from '../instruments.js';
import { Hearing } from './hear.js';
import { partNotes, follow } from './follow.js';
import { diagnose, describe } from './diagnose.js';
import { metronome } from './metronome.js';

const $ = id => document.getElementById(id);
const el = $('score');
const SCALE = 46;
const QUIET = 3.5;   // seconds of silence that mean "finished"
const COUNT_BARS = 2;
let bpm = 60;
let tk, score, music, width, session = null, focus = null, result = null;

// Ode to Joy on the D string: first position on the strings, right hand on the piano
function load() {
  const inst = $('inst').value, s = sampleScore();
  const shift = inst === 'Cello' ? [-14, -24] : [-7, -12];
  const measures = s.parts[0].measures.map(m => m.map(ev => ({ ...ev, p: ev.p && transpose(ev.p, shift) })));
  score = { ...s, tempo: bpm, parts: [{ ...newParts(inst)[0], grand: false, measures }] };
  music = partNotes(score);
  focus = null;
  draw();
}
function draw() {
  width = el.clientWidth;
  tk.setOptions({
    pageWidth: Math.round(Math.max(320, width) * 100 / SCALE), scale: SCALE, pageHeight: 60000, adjustPageHeight: true,
    pageMarginLeft: 40, pageMarginRight: 10, pageMarginTop: 0, pageMarginBottom: 0,
    breaks: 'auto', condense: 'none', svgViewBox: true, footer: 'none', header: 'auto',
  });
  tk.loadData(toMEI(score));
  el.innerHTML = tk.renderToSVG(1) + '<div class="here" id="here" hidden></div>';
  if (focus) for (const n of music.slice(focus.from, focus.to + 1)) $(n.id)?.classList.add('focus');
}
// A soft marker on the note being played
function mark(j) {
  const here = $('here'), n = music[j] && $(music[j].id);
  here.hidden = !n;
  if (!n) return;
  const o = el.getBoundingClientRect(), h = n.querySelector('.notehead').getBoundingClientRect();
  const lines = [...n.closest('.staff').querySelectorAll(':scope > path')].map(p => p.getBoundingClientRect().top);
  const top = Math.min(...lines) - o.top - 16, tall = Math.max(...lines) - Math.min(...lines) + 32;
  Object.assign(here.style, { left: h.left - o.left - 5 + 'px', width: h.width + 10 + 'px', top: top + 'px', height: tall + 'px' });
}

const isPiano = () => $('inst').value === 'Piano';
function setBpm(v) {
  bpm = Math.min(160, Math.max(30, Math.round(v) || bpm));
  $('bpm').value = bpm;
  score.tempo = bpm;
  draw();
}

function show(say, next = '') { $('say').classList.remove('count'); $('say').textContent = say; $('next').textContent = next; }
// Speak, and wait until it is finished so the microphone doesn't hear it
function speak(text) {
  return new Promise(done => {
    const t = setTimeout(done, 1500 + text.length * 90);
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/([A-G])♯/g, '$1 sharp').replace(/([A-G])♭/g, '$1 flat').replace(/\bA(?= notes|,|\.| sharp| flat| in | came| is)/g, 'Ay'));
    u.rate = 1; u.lang = 'en-US';
    u.onend = u.onerror = () => { clearTimeout(t); done(); };
    speechSynthesis.speak(u);
  });
}

async function start() {
  const go = $('go');
  go.disabled = true;
  $('tempo').hidden = true;
  $('inst').disabled = true;
  $('teacher').hidden = true;
  let stream, ctx;
  try {
    // Phone-call clean-up would wreck a violin's sound, so it is switched off
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    ctx = new AudioContext();
    await ctx.resume();
    await ctx.audioWorklet.addModule(new URL('./tap.js', import.meta.url));
  } catch (e) {
    stream?.getTracks().forEach(t => t.stop());
    ctx?.close();
    console.warn(e);
    show('I can’t hear you yet.', 'Allow the microphone for this page, then press Start.');
    return idle('Start');
  }
  if (focus) { focus = null; draw(); }
  show('Play it for me from the top.', 'Two bars of clicks, then you play.');
  await speak('Play it for me from the top. Two bars of clicks, then you play.');

  const hearing = new Hearing(ctx.sampleRate, isPiano()), src = ctx.createMediaStreamSource(stream), tap = new AudioWorkletNode(ctx, 'tap');
  const s = session = { ctx, stream, hearing, count: 0, shift: null };
  const perBar = score.time[0], countIn = COUNT_BARS * perBar;
  s.click = metronome(ctx, bpm, perBar, i => {
    if (session !== s) return;
    if (i < countIn) {
      show(String(i % perBar + 1), i < countIn - perBar ? 'Get ready…' : 'Next bar, you play');
      $('say').classList.add('count');
    } else if (i === countIn) show('Play', 'Stay with the click. I’m listening.');
  });
  // Listen from just before their first beat; anything played during the count-off is ignored
  const from = s.click.start + (countIn - 0.5) * s.click.beat;
  let loud = 0;
  tap.port.onmessage = e => {
    if (session !== s) return;
    if (ctx.currentTime > from) hearing.push(e.data);
    let m = 0;
    for (const v of e.data) m = Math.max(m, Math.abs(v));
    loud = Math.max(m, loud * 0.9);
  };
  src.connect(tap);
  $('level').hidden = false;
  go.textContent = 'I’m done';
  go.className = 'quiet';
  go.disabled = false;
  s.timer = setInterval(() => {
    $('level').firstElementChild.style.transform = `scaleX(${Math.min(1, Math.sqrt(loud) * 1.4)})`;
    const notes = hearing.all();
    if (notes.length !== s.count) {
      s.count = notes.length;
      const f = follow(music, notes, s.shift == null ? undefined : [s.shift]);
      if (notes.length === 8) s.shift = f.shift; // settled on an octave
      const p = f.path.at(-1);
      if (p.at != null && notes.length > 1) mark(p.at);
    }
    if (notes.length >= 3 && hearing.time - hearing.lastSound > QUIET) finish();
    else if (!notes.length && hearing.time > 12) show('I can’t hear you yet.', 'Move closer to the microphone, then play from the top.');
  }, 120);
}
function idle(label) {
  const go = $('go');
  go.textContent = label; go.className = ''; go.disabled = false;
  $('inst').disabled = false;
  $('tempo').hidden = false;
  $('level').hidden = true;
}
function finish() {
  const s = session;
  session = null;
  clearInterval(s.timer);
  s.click.stop();
  s.stream.getTracks().forEach(t => t.stop());
  s.ctx.close();
  const heard = s.hearing.all();
  result = diagnose(music, heard, bpm, isPiano());
  const first = result.say || [result.praise, result.what].filter(Boolean).join(' ');
  show(first, result.next || '');
  focus = result.from != null && result.kind !== 'clean' ? result : null;
  draw();
  report(heard);
  idle('Play again');
  speak([first, result.next].filter(Boolean).join(' '));
}
function report(heard) {
  const lines = result.troubles.map(t => describe(t, music));
  const facts = result.bpm ? `Speed: about ${result.bpm} (metronome ${bpm}). Tuning: ${result.tuning > 0 ? '+' : ''}${result.tuning} cents overall. Notes heard: ${heard.length} (the music has ${music.length}).`
    : `Notes heard: ${heard.length} (the music has ${music.length}).`;
  const box = $('detail');
  box.replaceChildren();
  const p = document.createElement('p'), ul = document.createElement('ul');
  p.textContent = facts;
  for (const l of lines.length ? lines : ['Nothing to fix']) ul.append(Object.assign(document.createElement('li'), { textContent: l }));
  box.append(p, ul);
  $('teacher').hidden = false;
  $('teacher').report = [`${$('inst').value}. ${$('say').textContent} ${$('next').textContent}`, facts, ...lines,
    'Heard (start, length, pitch): ' + heard.map(n => [n.start.toFixed(2), (n.end - n.start).toFixed(2), n.midi.toFixed(2)].join(' ')).join(' | ')].join('\n');
}

$('go').addEventListener('click', () => (session ? finish() : start()));
$('slower').addEventListener('click', () => setBpm(bpm - 5));
$('faster').addEventListener('click', () => setBpm(bpm + 5));
$('bpm').addEventListener('change', () => setBpm(+$('bpm').value));
$('inst').addEventListener('change', load);
$('copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText($('teacher').report);
  $('copy').textContent = 'Copied';
  setTimeout(() => { $('copy').textContent = 'Copy this report'; }, 1500);
});

(async () => {
  try {
    tk = new VerovioToolkit(await createVerovioModule());
    load();
    show('Pick your instrument and speed, then press Start.', 'I’ll listen to you play and tell you what to do next.');
    $('go').disabled = false;
    let t;
    new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (el.clientWidth !== width) draw(); }, 120); }).observe(el);
  } catch (e) {
    show('The page couldn’t load. Try reloading it.');
    console.error(e);
  }
})();
