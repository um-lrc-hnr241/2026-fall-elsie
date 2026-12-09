// Small sound effects for the site, made live with the Web Audio API (no audio files).
// window.sfx.play("apple" | "forbidden" | "gem" | "book" | "page")
// They stay quiet if the visitor turned the garden sound off.
(() => {
  let ctx = null, out = null, verb = null;
  const muted = () => { try { return localStorage.getItem("garden-sound") === "off"; } catch (e) { return false; } };
  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
    // a little shared reverb for the bell sounds
    verb = ctx.createConvolver();
    const len = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    verb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.35; verb.connect(wet).connect(out);
    return true;
  }
  const noise = (sec) => { const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; };
  function tone(t, f, dur, vol, { type = "sine", to = null, wet = true } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); if (wet) g.connect(verb);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function hiss(t, dur, vol, from, to, q = 0.9) {
    const s = noise(dur), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    bp.type = "bandpass"; bp.Q.value = q; bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(g).connect(out); s.start(t);
  }
  const SOUNDS = {
    // picking an apple: a round little "pop" with a woody snap
    apple(t) { tone(t, 520, 0.18, 0.28, { to: 260, wet: false }); tone(t, 1040, 0.08, 0.08, { type: "triangle", wet: false }); hiss(t, 0.05, 0.12, 3000, 1500, 2); },
    // the Forbidden Fruit: a shimmering rise of bells over a soft whoosh
    forbidden(t) {
      hiss(t, 1.4, 0.14, 300, 2600, 0.6);
      [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + 0.12 + i * 0.12, f, 1.6, 0.09); tone(t + 0.12 + i * 0.12, f * 2.01, 1.0, 0.025); });
    },
    // a gem: a bright crystal chime with a slight shimmer
    gem(t) { [1568, 2093, 2637].forEach((f, i) => { tone(t + i * 0.05, f, 1.3, 0.07); tone(t + i * 0.05, f * 1.004, 1.3, 0.05); }); tone(t, 3136, 0.5, 0.03); },
    // a journal opening: a soft cover thump and a flutter of pages
    book(t) { tone(t, 140, 0.16, 0.3, { to: 80, wet: false }); hiss(t, 0.09, 0.18, 900, 500, 1.2); for (let i = 0; i < 5; i++) hiss(t + 0.08 + i * 0.045, 0.06, 0.07, 3500, 2200, 1.4); },
    // turning a page
    page(t) { hiss(t, 0.22, 0.12, 2400, 5200, 0.8); },
  };
  window.sfx = {
    play(name) {
      if (muted() || !SOUNDS[name]) return;
      try { if (!init()) return; SOUNDS[name](ctx.currentTime + 0.01); } catch (e) {}
    },
  };
})();
