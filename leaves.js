// A small shower of dark-green leaves wherever you click (every page).
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const GREENS = ["#1f3a2a", "#2f4a3a", "#284434", "#3b5a45", "#4e6b57"];
  const leafSVG = (c) => `<svg viewBox="0 0 20 28" width="100%" height="100%" aria-hidden="true"><path d="M10 1C3 8 1.5 15 4 21c1.4 3.2 3.6 5 6 5s4.6-1.8 6-5c2.5-6 1-13-6-20z" fill="${c}"/><path d="M10 4v22M10 12l-3-2.4M10 17l-3.6-2.8M10 12l3-2.4M10 17l3.6-2.8" stroke="rgba(247,246,242,0.35)" stroke-width="0.7" fill="none" stroke-linecap="round"/></svg>`;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden";
  document.addEventListener("DOMContentLoaded", () => document.body.appendChild(layer));
  if (document.body) document.body.appendChild(layer);

  const burst = (x, y) => {
    const n = 9 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const el = document.createElement("div"), s = 9 + Math.random() * 9;
      el.style.cssText = `position:absolute;left:${x - s / 2}px;top:${y - s * 0.7}px;width:${s}px;height:${s * 1.4}px;will-change:transform,opacity`;
      el.innerHTML = leafSVG(GREENS[i % GREENS.length]);
      layer.appendChild(el);
      const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.6;
      const dist = 30 + Math.random() * 55, dx = Math.cos(ang) * dist, up = Math.sin(ang) * dist - 25;
      const fall = 90 + Math.random() * 110, drift = (Math.random() - 0.5) * 60;
      const r0 = Math.random() * 360, spin = (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 300);
      const dur = 1100 + Math.random() * 700;
      el.animate([
        { transform: `translate(0,0) rotate(${r0}deg) scale(0.4)`, opacity: 0 },
        { transform: `translate(${dx}px,${up}px) rotate(${r0 + spin * 0.35}deg) scale(1)`, opacity: 1, offset: 0.22 },
        { transform: `translate(${dx + drift * 0.5}px,${up + fall * 0.55}px) rotate(${r0 + spin * 0.7}deg) scale(0.95)`, opacity: 0.9, offset: 0.6 },
        { transform: `translate(${dx + drift}px,${up + fall}px) rotate(${r0 + spin}deg) scale(0.85)`, opacity: 0 },
      ], { duration: dur, easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => el.remove();
    }
  };

  addEventListener("pointerdown", (e) => { if (e.button === 0) burst(e.clientX, e.clientY); }, { passive: true });

  // let the leaves be seen before following an ordinary link to another page
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    setTimeout(() => { location.href = url.href; }, 380);
  });
})();
