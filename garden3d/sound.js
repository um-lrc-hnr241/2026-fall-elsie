// =============================================================
//  Nature sounds for the garden, generated live (no audio files):
//  a babbling creek, a soft breeze in the leaves, and birdsong.
//  Browsers only allow sound after the visitor interacts, so the
//  sounds start on the first click, tap, drag, scroll or key press.
// =============================================================
const btn = document.getElementById("sound");
let ctx = null, master = null, on = true, started = false;
try { on = localStorage.getItem("eden-sound") !== "off"; } catch (e) {}

function noiseBuffer(c, seconds = 4) {
  const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; } // a softer, warmer noise
  return b;
}
function loopNoise(c) { const s = c.createBufferSource(); s.buffer = noiseBuffer(c); s.loop = true; s.start(); return s; }

function creek(c, out) {
  // a soft, gentle creek: warm, low water sounds with no hiss
  const soften = c.createBiquadFilter(); soften.type = "lowpass"; soften.frequency.value = 1500; soften.Q.value = 0.5;
  const gain = c.createGain(); gain.gain.value = 0.35;
  soften.connect(gain).connect(out);
  for (const [f, q, rate, depth, vol] of [[380, 0.7, 0.09, 140, 0.4], [750, 1.0, 0.15, 220, 0.25]]) {
    const src = loopNoise(c), bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = rate; lg.gain.value = depth;
    lfo.connect(lg).connect(bp.frequency); lfo.start();
    const g = c.createGain(); g.gain.value = vol;
    src.connect(bp).connect(g).connect(soften);
  }
  // babbling: soft, rounded bubbles at an easy pace
  const bubble = () => {
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    const f = 280 + Math.random() * 420, dur = 0.08 + Math.random() * 0.07;
    o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (1.25 + Math.random() * 0.35), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018 + Math.random() * 0.02, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    o.connect(g).connect(soften); o.start(t); o.stop(t + dur + 0.06);
    // bubbles come in little runs, then pause, like water over stones
    setTimeout(bubble, Math.random() < 0.75 ? 70 + Math.random() * 120 : 350 + Math.random() * 500);
  };
  bubble();
}

function breeze(c, out) {
  const src = loopNoise(c), lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500;
  const g = c.createGain(); g.gain.value = 0.12;
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 0.1; // slow gusts
  lfo.connect(lg).connect(g.gain); lfo.start();
  src.connect(lp).connect(g).connect(out);
}

function birds(c, out) {
  const gain = c.createGain(); gain.gain.value = 0.18; gain.connect(out);
  const chirp = (t, f0, f1, dur, vol) => {
    const o = c.createOscillator(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null;
    o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; o.connect(g).connect(pan).connect(gain); } else o.connect(g).connect(gain);
    o.start(t); o.stop(t + dur + 0.02);
  };
  const songs = [
    (t) => { for (let i = 0; i < 3; i++) chirp(t + i * 0.13, 3200, 4600, 0.09, 0.5); },                        // quick triple chirp
    (t) => { chirp(t, 2600, 4200, 0.25, 0.4); chirp(t + 0.3, 4200, 2400, 0.3, 0.35); },                         // rising then falling whistle
    (t) => { for (let i = 0; i < 6; i++) chirp(t + i * 0.07, 5000 - i * 250, 4200 - i * 250, 0.05, 0.3); },    // trill
    (t) => { chirp(t, 1800, 2200, 0.35, 0.3); chirp(t + 0.45, 1800, 2200, 0.35, 0.25); },                       // soft coo-coo
  ];
  const sing = () => {
    songs[Math.floor(Math.random() * songs.length)](c.currentTime + 0.05);
    setTimeout(sing, 1500 + Math.random() * 4500);
  };
  setTimeout(sing, 800);
}

function start() {
  if (started) return;
  started = true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { btn.hidden = true; return; }
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  breeze(ctx, master); birds(ctx, master); // (creek sound removed)
  setOn(on);
}
function setOn(v) {
  on = v;
  try { localStorage.setItem("eden-sound", on ? "on" : "off"); } catch (e) {}
  btn.textContent = on ? "🔊 Sound on" : "🔈 Sound off";
  btn.setAttribute("aria-pressed", String(on));
  if (!ctx) return;
  if (on) ctx.resume();
  master.gain.setTargetAtTime(on ? 0.7 : 0, ctx.currentTime, 0.6); // gentle fade in/out
}

btn.textContent = on ? "🔊 Sound on" : "🔈 Sound off";
btn.addEventListener("click", (e) => { e.stopPropagation(); if (!started) start(); setOn(!on); });
const kick = (e) => {
  if (e.target === btn) return; // the button handles itself
  start();
  for (const ev of KICKS) window.removeEventListener(ev, kick);
};
const KICKS = ["pointerdown", "keydown", "wheel", "touchstart"];
for (const ev of KICKS) window.addEventListener(ev, kick, { passive: true });
document.addEventListener("visibilitychange", () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
