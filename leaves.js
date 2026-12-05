// A gentle trail: now and then a tiny leaf drifts off the mouse as it moves (mouse only; off for reduced motion).
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
  const GREENS = ["#2f4a3a", "#3b5a45", "#4e6b57", "#6B8F5A", "#7E9A72"];
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden";
  const attach = () => document.body && !layer.isConnected && document.body.appendChild(layer);
  attach(); document.addEventListener("DOMContentLoaded", attach);
  let lx = null, ly = null, travel = 0, live = 0;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    if (lx !== null) travel += Math.hypot(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
    if (travel < 150 || live > 6) return;
    travel = 0;
    if (Math.random() > 0.55) return;
    const el = document.createElement("div"), s = 7 + Math.random() * 4, c = GREENS[Math.floor(Math.random() * GREENS.length)];
    el.style.cssText = `position:absolute;left:${lx - s / 2}px;top:${ly}px;width:${s}px;height:${s * 1.4}px`;
    el.innerHTML = `<svg viewBox="0 0 20 28" width="100%" height="100%"><path d="M10 1C3 8 1.5 15 4 21c1.4 3.2 3.6 5 6 5s4.6-1.8 6-5c2.5-6 1-13-6-20z" fill="${c}"/></svg>`;
    layer.appendChild(el); live++;
    const dx = (Math.random() - 0.5) * 50, dy = 40 + Math.random() * 40, r0 = Math.random() * 360, spin = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.random() * 160);
    el.animate([
      { transform: `translate(0,0) rotate(${r0}deg)`, opacity: 0 },
      { transform: `translate(${dx * 0.3}px,${dy * 0.2}px) rotate(${r0 + spin * 0.3}deg)`, opacity: 0.85, offset: 0.15 },
      { transform: `translate(${dx}px,${dy}px) rotate(${r0 + spin}deg)`, opacity: 0 },
    ], { duration: 1500 + Math.random() * 600, easing: "ease-out" }).onfinish = () => { el.remove(); live--; };
  }, { passive: true });
})();
