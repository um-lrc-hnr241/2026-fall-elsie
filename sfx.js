// Small sound effects for the site, made live with the Web Audio API (no audio files).
// window.sfx.play("apple" | "forbidden" | "gem" | "book" | "page" | "click" | "star" | "knock")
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
    // picking an apple (in the garden or a build): a short, bright harp pluck
    apple(t) { [1, 2, 3, 4].forEach((h, i) => tone(t, 587 * h, 1.2 / h, 0.14 / (h * h) + 0.01, { type: i ? "sine" : "triangle" })); },
    // an animal in the garden: a warm wooden knock-knock
    knock(t) { tone(t, 210, 0.12, 0.45, { to: 140, wet: false, type: "triangle" }); hiss(t, 0.03, 0.2, 1200, 600, 3); tone(t + 0.13, 230, 0.12, 0.38, { to: 150, wet: false, type: "triangle" }); hiss(t + 0.13, 0.03, 0.16, 1200, 600, 3); },
    // the Forbidden Fruit: a shimmering rise of bells over a soft whoosh
    forbidden(t) {
      // a deep boom, like something enormous has happened
      { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.6);
        g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 2); o.connect(g).connect(out); o.start(t); o.stop(t + 2.1); }
      // a low rumble of thunder rolling underneath
      { const s = noise(3), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = "lowpass"; lp.frequency.value = 160;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 3); s.connect(lp).connect(g).connect(out); s.start(t); }
      // a choir-like chord that swells and hangs in the air
      [130.8, 155.6, 196, 261.6, 311.1].forEach((f, i) => {
        [-6, 0, 6].forEach((cents) => {
          const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
          o.type = "sawtooth"; o.frequency.value = f; o.detune.value = cents;
          bp.type = "bandpass"; bp.frequency.value = 700 + i * 120; bp.Q.value = 1.2; // an "ah" vowel
          g.gain.setValueAtTime(0, t + 0.1); g.gain.linearRampToValueAtTime(0.018, t + 0.9); g.gain.setValueAtTime(0.018, t + 2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
          o.connect(bp).connect(g); g.connect(out); g.connect(verb); o.start(t + 0.1); o.stop(t + 4.1);
        });
      });
      // a rising sweep of air, then the fall
      hiss(t + 0.05, 1.5, 0.16, 250, 4200, 0.6);
      hiss(t + 1.4, 1.3, 0.14, 3800, 300, 0.7);
      // a cascade of bells climbing upward, then a final bright chime
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => { tone(t + 0.25 + i * 0.1, f, 2, 0.08); tone(t + 0.25 + i * 0.1, f * 2.01, 1.2, 0.02); });
      tone(t + 1.1, 2637, 2.6, 0.06); tone(t + 1.1, 3951, 2, 0.03);
    },
    // a gem: a bright crystal chime with a slight shimmer
    gem(t) { [1568, 2093, 2637].forEach((f, i) => { tone(t + i * 0.05, f, 1.3, 0.07); tone(t + i * 0.05, f * 1.004, 1.3, 0.05); }); tone(t, 3136, 0.5, 0.03); },
    // a journal opening: a soft cover thump and a flutter of pages
    book(t) { tone(t, 140, 0.16, 0.3, { to: 80, wet: false }); hiss(t, 0.09, 0.18, 900, 500, 1.2); for (let i = 0; i < 5; i++) hiss(t + 0.08 + i * 0.045, 0.06, 0.07, 3500, 2200, 1.4); },
    // a plain, soft click
    click(t) { tone(t, 1800, 0.035, 0.18, { type: "square", to: 900, wet: false }); hiss(t, 0.025, 0.14, 4000, 2500, 1.5); },
    // a twinkling star: a quick sparkling glissando of tiny bells
    star(t) { [1760, 2349, 2794, 3520, 4186].forEach((f, i) => tone(t + i * 0.045, f, 0.9 - i * 0.08, 0.06)); tone(t + 0.22, 5274, 1.2, 0.025); hiss(t, 0.5, 0.04, 6000, 9000, 2); },
    // turning a page
    page(t) { hiss(t, 0.22, 0.12, 2400, 5200, 0.8); },
  };
  window.sfx = {
    play(name) {
      if (muted() || !SOUNDS[name]) return;
      try { if (!init()) return; SOUNDS[name](ctx.currentTime + 0.01); } catch (e) {}
    },
  };
  // opening a build (an apple on a profile tree, or a build card): the apple "pop", then go
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a.bt-apple, a.bt-go, .bt-t a, a.build-card, .build-list a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute("href"); if (!href) return;
    window.sfx.play("apple");
    if (muted()) return;
    e.preventDefault();
    setTimeout(() => (location.href = new URL(href, location.href).href), 220);
  });
})();
