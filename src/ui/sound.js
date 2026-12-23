// Original MIDI-style jingle for the intro story, synthesised live with the Web Audio API (no audio files, nothing copyrighted).
// One bar per story scene: 100 BPM, 4/4, eighth-note grid = 0.3 s, so a bar lasts exactly 2.4 s.
const KEY = "atomic-learning-exp:sound";
export const isSoundOn = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
export const setSoundOn = (on) => { try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ } if (!on) jingle.stop(); };

const NOTE = { C2: 65.41, D2: 73.42, F2: 87.31, G2: 98, C3: 130.81, D3: 146.83, F3: 174.61, G3: 196, C4: 261.63, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, C6: 1046.5, E6: 1318.5, G6: 1568 };
const STEP = 0.3;   // one eighth note
// melody per bar/scene (8 eighths; "-" = rest) and bass (root/fifth on the quarter notes)
const BARS = [
  { m: "C4 E4 G4 E4 A4 G4 E4 -", b: ["C3", "G2", "C3", "G2"] },            // 1 curious: a small tune that wonders
  { m: "C5 - G4 - E5 - C5 G4", b: ["C3", "C3", "G2", "G2"] },                // 2 bouncy: cutting into bites
  { m: "F4 A4 C5 - A4 C5 F5 -", b: ["F2", "C3", "F2", "C3"] },               // 3 steady: three minutes a day
  { m: "G4 B4 D5 G5 D5 B4 G4 -", b: ["G2", "D3", "G2", "D3"] },              // 4 flowing: everything connects
  { m: "G4 C5 E5 G5 G5 E5 C5 -", b: ["C3", "C3", "G2", "G2"] },              // 5 rewards: three medals climb (beats 2-4), three trophies answer (beats 5-7), on the same eighth-note grid as the pictures
  { m: "C5 E5 G5 C6 - - - -", b: ["C3", "-", "C3", "-"] },                   // 6 arrival: ta-da
];
// small chimes timed to what happens on screen: [seconds into the bar, note]
const SFX = [
  [[0.05, "C3"], [0.25, "G3"], [0.5, "C4"], [0.75, "G4"]],
  [[1.15, "C6"], [1.4, "E6"], [1.65, "G6"]],
  [[0.6, "C6"], [1.15, "E6"], [1.7, "G6"]],
  [[0.3, "E6"], [0.6, "C6"], [0.9, "G6"], [1.2, "E6"], [1.4, "C6"]],
  [[0.3, "C6"], [0.6, "E6"], [0.9, "G6"], [1.2, "G6"], [1.5, "E6"], [1.8, "C6"]],
  [[0.9, "E6"], [1.2, "G6"], [1.5, "C6"], [1.8, "E6"]],
];

let ctx = null, master = null, unlocked = false;
const ensure = () => { if (ctx) return ctx; const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); return ctx; };

function tone(freq, t, dur, { type = "square", gain = 0.05, lp = 2600, attack = 0.01 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = type; o.frequency.value = freq; f.type = "lowpass"; f.frequency.value = lp;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function tick(t) {   // tiny hi-hat: a burst of filtered noise
  const len = Math.floor(ctx.sampleRate * 0.04), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; f.type = "highpass"; f.frequency.value = 6000; g.gain.value = 0.025;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

export const jingle = {
  /** Must be called from a tap/click once; afterwards bars can start any time. Returns true when sound is available. */
  unlock() { const c = ensure(); if (!c) return false; if (c.state === "suspended") c.resume?.(); unlocked = true; return true; },
  /** Try to start with no tap at all (works only where the browser already allows sound). Resolves true if the audio is running. */
  autostart() { const c = ensure(); if (!c) return Promise.resolve(false); unlocked = true; if (c.state === "running") return Promise.resolve(true);
    return Promise.race([c.resume?.().then(() => c.state === "running"), new Promise((r) => setTimeout(() => r(false), 350))]).catch(() => false); },
  get ready() { return unlocked && !!ctx && ctx.state !== "suspended"; },
  /** Play the bar that belongs to story scene `i` (0-based). */
  playBar(i) {
    if (!isSoundOn() || !unlocked || !ctx) return;
    if (ctx.state !== "running") { ctx.resume?.().then(() => { if (ctx.state === "running") jingle.playBar(i); }); return; }
    const bar = BARS[Math.min(i, BARS.length - 1)], t0 = ctx.currentTime + 0.03; master.gain.cancelScheduledValues(t0); master.gain.setValueAtTime(0.5, t0);
    bar.m.split(" ").forEach((n, k) => { if (n !== "-") tone(NOTE[n], t0 + k * STEP, i === BARS.length - 1 && k === 3 ? 1.6 : STEP * 0.9, { type: "square", gain: 0.045, lp: 2200 }); });
    bar.b.forEach((n, k) => { if (n !== "-") tone(NOTE[n], t0 + k * STEP * 2, STEP * 1.8, { type: "triangle", gain: 0.12, lp: 900 }); });
    for (let k = 1; k < 8; k += 2) tick(t0 + k * STEP);
    SFX[i]?.forEach(([dt, n]) => tone(NOTE[n], t0 + dt, 0.35, { type: "sine", gain: 0.06, lp: 6000, attack: 0.005 }));
    if (i === BARS.length - 1) [["C4", 0], ["E4", 0], ["G4", 0], ["C5", 0]].forEach(([n]) => tone(NOTE[n], t0 + 0.9, 1.9, { type: "triangle", gain: 0.05, lp: 1800 }));   // final chord rings out
  },
  stop() { if (!ctx) return; const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0.0001, t + 0.25); },
};

// ---- Interaction sounds (same synth, same on/off switch) ----
const SP = [1046.5, 1318.5, 1568, 2093, 2637, 3136];   // C pentatonic sparkle ladder, C6 up to G7
function whenRunning(fn) {
  if (!isSoundOn()) return; const c = ensure(); if (!c) return; unlocked = true;
  if (c.state === "running") fn(); else c.resume?.().then(() => { if (c.state === "running") fn(); }).catch(() => {});
}
function shimmer(t, dur, gain) {   // a breath of glitter: high-passed noise that fades
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; f.type = "highpass"; f.frequency.value = 7500; g.gain.value = gain;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}
const glint = (t, f, gain = 0.05) => { tone(f, t, 0.28, { type: "sine", gain, lp: 9000, attack: 0.004 }); tone(f * 2, t, 0.14, { type: "triangle", gain: gain * 0.35, lp: 9000, attack: 0.004 }); };

export const sfx = {
  /** A star is earned: soft pop, then a quick rising sparkle. */
  star() { whenRunning(() => { const t = ctx.currentTime + 0.02; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.5, t);
    tone(392, t, 0.12, { type: "triangle", gain: 0.1, lp: 1500 });
    SP.slice(0, 5).forEach((f, k) => glint(t + 0.07 + k * 0.065, f, 0.055)); shimmer(t + 0.12, 0.45, 0.018); }); },
  /** Session complete: bright fanfare chord, then a long cascade of sparkles. `n` = stars earned (more stars, more glitter). */
  finish(n = 3) { whenRunning(() => { const t = ctx.currentTime + 0.03; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.5, t);
    [["C5", 0], ["E5", 0.09], ["G5", 0.18], ["C6", 0.27]].forEach(([nt, dt]) => { tone(NOTE[nt], t + dt, 0.5, { type: "square", gain: 0.04, lp: 2400 }); tone(NOTE[nt] / 2, t + dt, 0.5, { type: "triangle", gain: 0.07, lp: 1200 }); });
    [["C4", 0.4], ["E4", 0.4], ["G4", 0.4], ["C5", 0.4]].forEach(([nt, dt]) => tone(NOTE[nt], t + dt, 1.6, { type: "triangle", gain: 0.06, lp: 2000 }));   // chord rings out
    const count = 12 + Math.min(6, n) * 3;
    for (let k = 0; k < count; k++) { const at = 0.35 + k * (1.7 / count) + Math.random() * 0.05; glint(t + at, SP[(k * 5 + Math.floor(Math.random() * 3)) % SP.length], 0.05 * (1 - k / (count * 1.3))); }
    shimmer(t + 0.3, 1.2, 0.02); shimmer(t + 1.0, 1.0, 0.014); }); },
  /** Pop-quiz result jingle, bigger for better medals: riser, fanfare run, held chord and a glitter cascade timed to the star landing. */
  medal(kind = "gold") { whenRunning(() => {
    const T = { gold: { run: ["C5", "E5", "G5", "C6", "E6", "G6"], glit: 34, hold: 2.6 }, silver: { run: ["C5", "E5", "G5", "C6", "E6"], glit: 24, hold: 2.1 }, bronze: { run: ["C5", "E5", "G5", "C6"], glit: 15, hold: 1.7 }, none: { run: ["E5", "G5"], glit: 5, hold: 1.2 } }[kind] || { run: ["C5", "E5", "G5"], glit: 12, hold: 1.5 };
    const t = ctx.currentTime + 0.05; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(0.5, t);
    if (kind !== "none") { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(1400, t + 0.55);   // riser into the star landing
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 0.6); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.65); shimmer(t, 0.55, 0.012); }
    const t1 = t + (kind === "none" ? 0.05 : 0.5);
    T.run.forEach((nt, k) => { const at = t1 + k * 0.1; tone(NOTE[nt], at, 0.45, { type: "square", gain: 0.045, lp: 2600 }); tone(NOTE[nt] / 2, at, 0.45, { type: "triangle", gain: 0.07, lp: 1200 }); });
    const t2 = t1 + T.run.length * 0.1;
    [["C4", 0], ["G4", 0], ["C5", 0], ["E5", 0]].forEach(([nt]) => tone(NOTE[nt], t2, T.hold, { type: "triangle", gain: 0.06, lp: 2000 }));   // chord rings out
    tone(NOTE.C3, t2, T.hold * 0.6, { type: "triangle", gain: 0.12, lp: 900 });
    for (let k = 0; k < T.glit; k++) glint(t1 + 0.05 + k * (T.hold + 0.4) / T.glit + Math.random() * 0.04, SP[(k * 5 + Math.floor(Math.random() * 3)) % SP.length], 0.055 * (1 - k / (T.glit * 1.25)));
    if (kind !== "none") { shimmer(t1, 1.4, 0.022); shimmer(t1 + 1.1, 1.2, 0.014); } }); },
  /** Tiny soft tap for buttons. */
  tap() { whenRunning(() => { const t = ctx.currentTime + 0.005; tone(880, t, 0.07, { type: "sine", gain: 0.05, lp: 4000, attack: 0.003 }); tone(1320, t + 0.025, 0.06, { type: "sine", gain: 0.03, lp: 5000, attack: 0.003 }); }); },
};
