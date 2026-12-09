// Garden ambience: birdsong, made live with the Web Audio API (no audio files).
// Browsers only allow sound after the visitor interacts, so it starts on the first click, tap or key press,
// and the small button in the corner turns it on and off (the choice is remembered).
(() => {
  const KEY = "garden-sound";
  let wanted = true;
  try { wanted = localStorage.getItem(KEY) !== "off"; } catch (e) {}

  const btn = document.createElement("button");
  btn.className = "sound-toggle";
  btn.type = "button";
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path class="w1" d="M16 9.5a3.5 3.5 0 0 1 0 5" /><path class="w2" d="M18.5 7a7 7 0 0 1 0 10" /><path class="x" d="M16.5 9.5l5 5m0-5l-5 5"/></svg><span></span>`;
  document.body.appendChild(btn);

  let ctx = null, master = null, running = false, birdTimer = 0;
  const label = () => {
    const on = running;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? "Turn garden sounds off" : "Turn garden sounds on");
    btn.querySelector("span").textContent = on ? "Sound on" : "Sound off";
  };

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    // a little room reverb so the birds sound like they're out among the trees
    const verb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.28;
    verb.connect(wet).connect(master);
    master.connect(ctx.destination);
    ctx._verb = verb;

  }

  // birds: a few different calls, from different directions, now and then
  function note(t, f0, f1, dur, vol, pan) {
    const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = "sine";
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    p.pan.value = pan;
    o.connect(g).connect(p); p.connect(master); p.connect(ctx._verb);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const calls = [
    (t, pan, v) => { // warbler: a quick descending run
      const n = 4 + (Math.random() * 5 | 0), base = 3400 + Math.random() * 1400;
      for (let i = 0; i < n; i++) note(t + i * 0.085, base * (1 - i * 0.03), base * (0.82 - i * 0.03), 0.07, v, pan);
    },
    (t, pan, v) => { // whistler: two or three clear, sweet notes
      const base = 2100 + Math.random() * 700;
      note(t, base, base * 1.18, 0.22, v, pan);
      note(t + 0.3, base * 1.25, base * 1.05, 0.2, v * 0.9, pan);
      if (Math.random() < 0.6) note(t + 0.58, base * 0.95, base * 1.2, 0.26, v * 0.8, pan);
    },
    (t, pan, v) => { // trill: a fast, fluttering run
      const base = 4300 + Math.random() * 900;
      for (let i = 0; i < 12; i++) note(t + i * 0.045, base, base * 0.92, 0.038, v * 0.75, pan);
    },
    (t, pan, v) => { // chickadee-like "fee-bee"
      const base = 3300 + Math.random() * 300;
      note(t, base, base * 0.99, 0.32, v, pan);
      note(t + 0.4, base * 0.84, base * 0.82, 0.36, v * 0.85, pan);
    },
  ];
  function bird() {
    if (!running) return;
    const t = ctx.currentTime + 0.05, pan = -0.9 + Math.random() * 1.8, v = 0.025 + Math.random() * 0.03;
    const c = calls[(Math.random() * calls.length) | 0];
    c(t, pan, v);
    if (Math.random() < 0.35) c(t + 1.1 + Math.random(), pan, v * 0.8); // sometimes the bird repeats itself
    birdTimer = setTimeout(bird, 1800 + Math.random() * 4800);
  }

  function start() {
    if (!ctx) build();
    ctx.resume();
    running = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.8, ctx.currentTime, 1.2); // fade in
    clearTimeout(birdTimer);
    birdTimer = setTimeout(bird, 900);
    label();
  }
  function stop() {
    running = false;
    if (ctx) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { if (!running) ctx.suspend(); }, 1200); }
    clearTimeout(birdTimer);
    label();
  }


  // a soft rustle of leaves, used when you pet an animal (only while sound is on)
  window.gardenRustle = () => {
    if (!running || !ctx) return;
    // one soft brush of leaves: a single smooth swell of filtered noise
    const t = ctx.currentTime, len = Math.floor(ctx.sampleRate * 0.5), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) { const p = i / len, env = Math.sin(Math.PI * Math.pow(p, 0.7)); d[i] = (Math.random() * 2 - 1) * env * env; }
    const src = ctx.createBufferSource(); src.buffer = b;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(2200, t); bp.frequency.linearRampToValueAtTime(4200, t + 0.25); bp.frequency.linearRampToValueAtTime(3000, t + 0.5); // a single sweep
    const g = ctx.createGain(); g.gain.value = 0.3;
    src.connect(bp).connect(g).connect(master); src.start(t);
  };


  // each animal has its own little sound when you pet it
  window.gardenAnimal = (kind) => {
    if (!running || !ctx) return;
    const t = ctx.currentTime + 0.02;
    const burst = (at, dur, vol, type, f, q, f2) => { // a shaped puff of filtered noise
      const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) { const p = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * Math.min(1, p * 1.6)), 1.5) * (1 - p); }
      const s = ctx.createBufferSource(); s.buffer = b;
      const f1 = ctx.createBiquadFilter(); f1.type = type; f1.frequency.setValueAtTime(f, at); if (f2) f1.frequency.exponentialRampToValueAtTime(f2, at + dur); f1.Q.value = q;
      const g = ctx.createGain(); g.gain.value = vol; s.connect(f1).connect(g).connect(master); s.start(at);
    };
    const thud = (at, f0, f1, dur, vol) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
      g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g).connect(master); o.start(at); o.stop(at + dur + 0.02); };
    if (kind === "deer") { // a soft snort, then two light hoof taps
      burst(t, 0.28, 0.5, "bandpass", 700, 1.2, 1300);
      thud(t + 0.36, 320, 140, 0.06, 0.25); burst(t + 0.36, 0.03, 0.2, "highpass", 2500, 0.7);
      thud(t + 0.5, 300, 130, 0.06, 0.2); burst(t + 0.5, 0.03, 0.16, "highpass", 2500, 0.7);
    } else if (kind === "rabbit") { // a quick back-foot thump on the ground
      thud(t, 110, 45, 0.16, 0.55); burst(t, 0.05, 0.22, "lowpass", 900, 0.7);
    } else if (kind === "swan") { // a gentle honk and a little splash
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth"; o2.type = "sawtooth";
      o.frequency.setValueAtTime(430, t); o.frequency.linearRampToValueAtTime(470, t + 0.12); o.frequency.linearRampToValueAtTime(400, t + 0.34);
      o2.frequency.setValueAtTime(434, t); o2.frequency.linearRampToValueAtTime(474, t + 0.12); o2.frequency.linearRampToValueAtTime(404, t + 0.34);
      f.type = "bandpass"; f.frequency.value = 1100; f.Q.value = 3;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.04); g.gain.setValueAtTime(0.16, t + 0.24); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
      o.connect(f); o2.connect(f); f.connect(g).connect(master); g.connect(ctx._verb); o.start(t); o2.start(t); o.stop(t + 0.42); o2.stop(t + 0.42);
      burst(t + 0.42, 0.35, 0.22, "bandpass", 1800, 0.8, 900);
    } else if (kind === "horse") { // a low, friendly nicker: a quick flutter of breathy pulses
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createOscillator(), amg = ctx.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(190, t + 0.2); o.frequency.linearRampToValueAtTime(120, t + 0.7);
      f.type = "lowpass"; f.frequency.value = 800; f.Q.value = 2;
      am.frequency.value = 13; amg.gain.value = 0.09; am.connect(amg).connect(g.gain);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1, t + 0.05); g.gain.setValueAtTime(0.1, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 0.75);
      o.connect(f).connect(g).connect(master); o.start(t); am.start(t); o.stop(t + 0.8); am.stop(t + 0.8);
      burst(t, 0.5, 0.2, "bandpass", 600, 1, 400);
    }
  };
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    wanted = !running;
    try { localStorage.setItem(KEY, wanted ? "on" : "off"); } catch (err) {}
    wanted ? start() : stop();
  });
  // start on the visitor's first interaction with the page (unless they turned sound off before)
  const first = (e) => { if (e && e.target && e.target.closest && e.target.closest(".sound-toggle")) return; removeEventListener("pointerdown", first, true); removeEventListener("keydown", first, true); if (wanted && !running) start(); };
  addEventListener("pointerdown", first, true);
  addEventListener("keydown", first, true);
  // quiet the garden when the tab is hidden
  document.addEventListener("visibilitychange", () => { if (!ctx || !running) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  label();
})();
