// Swaying trees and flowers in the meadow behind the essay paper.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const layer = document.createElement("div");
  layer.className = "scenery"; layer.setAttribute("aria-hidden", "true");
  const hero = document.querySelector(".hero");
  hero ? hero.prepend(layer) : document.body.prepend(layer); // inside the header band when there is one
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pick = (a) => a[Math.floor(r() * a.length)];
  const svg = (w, h) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", `0 0 ${w} ${h}`); return s; };
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };

  const GREENS = [["#3f8a2a", "#5fb53a", "#8ad458"], ["#2f7a34", "#4f9a3f", "#76c84a"], ["#4f9a2f", "#68b240", "#a8e070"]];
  const FRUIT = ["#d8402a", "#f0a030", "#e8632a", "#ffd23c"];
  const BLOOM = ["#ff7aa8", "#ffd23c", "#ffffff", "#b07ae8", "#ff9a3c", "#7ab0ff"];

  function tree(x, size, depth) {
    const s = svg(200, 260), [dark, mid, light] = pick(GREENS);
    el("path", { d: "M92 260 C94 200 96 160 100 120 C104 160 106 200 108 260 Z", fill: "#7a5636" }, s);
    const crown = el("g", { class: "sway" }, s);
    crown.style.animationDuration = 5 + r() * 3 + "s"; crown.style.animationDelay = -r() * 5 + "s";
    for (const [cx, cy, rr, c] of [[100, 95, 62, dark], [62, 115, 42, dark], [138, 112, 44, dark], [80, 72, 40, mid], [122, 70, 42, mid], [100, 118, 46, mid], [86, 60, 22, light], [126, 82, 20, light]])
      el("circle", { cx, cy, r: rr, fill: c }, crown);
    if (r() < 0.75) for (let i = 0; i < 9; i++) el("circle", { cx: 55 + r() * 90, cy: 60 + r() * 80, r: 5, fill: pick(FRUIT) }, crown);
    place(s, x, size, size * 1.3, depth);
  }
  function flower(x, size, depth) {
    const s = svg(40, 120), col = pick(BLOOM);
    const g = el("g", { class: "sway fast" }, s);
    g.style.animationDuration = 2.5 + r() * 2 + "s"; g.style.animationDelay = -r() * 3 + "s";
    el("path", { d: "M20 120 Q16 80 20 30", stroke: "#4f8a3a", "stroke-width": 3, fill: "none" }, g);
    el("path", { d: "M19 85 Q4 70 6 60 Q16 68 19 80 Z", fill: "#5fae3a" }, g);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; el("circle", { cx: 20 + Math.cos(a) * 9, cy: 26 + Math.sin(a) * 9, r: 7, fill: col }, g); }
    el("circle", { cx: 20, cy: 26, r: 5, fill: col === "#ffd23c" ? "#e8632a" : "#ffd23c" }, g);
    place(s, x, size * 0.33, size, depth);
  }
  function place(s, x, w, h, depth) {
    s.style.left = x + "%"; s.style.width = w + "px"; s.style.height = h + "px";
    s.style.bottom = (hero ? depth * 6 - 4 + "%" : depth * 9 + "vh"); s.style.zIndex = 10 - depth;
    s.style.opacity = 1 - depth * 0.18; s.style.filter = `saturate(${1 - depth * 0.15})`;
    layer.appendChild(s);
  }
  // trees and flowers along both sides of the meadow, back rows smaller and hazier
  for (let depth = 2; depth >= 0; depth--) {
    const k = 1 - depth * 0.28;
    for (let i = 0; i < 7; i++) {
      const left = r() < 0.5, x = left ? r() * 22 - 4 : 78 + r() * 22;
      tree(x, (120 + r() * 70) * k, depth);
    }
    for (let i = 0; i < 26; i++) {
      const x = r() < 0.5 ? r() * 28 - 2 : 72 + r() * 28;
      flower(x, (60 + r() * 40) * k, depth);
    }
  }
})();
