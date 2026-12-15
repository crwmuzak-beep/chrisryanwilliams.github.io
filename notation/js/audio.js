// A small built-in synth so the score can be heard without Live.
let ctx = null;
let master = null;

export function audioContext() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.18;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function synthNote(midi, when, dur, vel = 96) {
  const ac = audioContext();
  const f = 440 * 2 ** ((midi - 69) / 12);
  const g = ac.createGain();
  const peak = (vel / 127) * 0.9;
  const rel = 0.12;
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(peak, when + 0.008);
  g.gain.exponentialRampToValueAtTime(peak * 0.45, when + Math.min(0.5, dur));
  g.gain.setValueAtTime(peak * 0.45, when + dur);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur + rel);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(12000, f * 8), when);
  lp.frequency.exponentialRampToValueAtTime(Math.min(8000, f * 3), when + 0.4);
  const o1 = ac.createOscillator();
  o1.type = 'triangle';
  o1.frequency.value = f;
  const o2 = ac.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = f * 2;
  const g2 = ac.createGain();
  g2.gain.value = 0.25;
  o1.connect(lp);
  o2.connect(g2).connect(lp);
  lp.connect(g).connect(master);
  for (const o of [o1, o2]) {
    o.start(when);
    o.stop(when + dur + rel + 0.05);
  }
}

export function click(when, accent) {
  const ac = audioContext();
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.value = accent ? 1760 : 1320;
  g.gain.setValueAtTime(accent ? 0.5 : 0.3, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + 0.06);
}
