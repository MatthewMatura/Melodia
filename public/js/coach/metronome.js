// A metronome on the audio clock. The click sits far above the notes, so hear.js can filter it out.
export const CLICK_HZ = 4500;

// Calls onBeat(i) as each beat sounds; accents every `perBar` beats. Returns { start, beat (seconds), stop() }.
export function metronome(ctx, bpm, perBar, onBeat) {
  const beat = 60 / bpm, start = ctx.currentTime + 0.25;
  let next = 0, shown = 0;
  const click = (t, strong) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = CLICK_HZ;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(strong ? 0.6 : 0.25, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + 0.04);
  };
  const timer = setInterval(() => {
    while (start + next * beat < ctx.currentTime + 0.4) { click(start + next * beat, next % perBar === 0); next++; }
    while (start + shown * beat <= ctx.currentTime) onBeat(shown++);
  }, 25);
  return { start, beat, stop: () => clearInterval(timer) };
}
