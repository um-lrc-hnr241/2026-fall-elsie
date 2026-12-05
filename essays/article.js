// Article pages: a pressed-leaf bookmark that follows your reading, and the arch emblem drawing itself in.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- pressed-leaf bookmark (replaces the progress bar) ----
  const mark = document.createElement("div");
  mark.className = "leaf-mark"; mark.setAttribute("aria-hidden", "true");
  mark.innerHTML = `<span class="lm-track"></span><span class="lm-fill"></span><span class="lm-leaf"><svg viewBox="0 0 20 28"><path d="M10 1C3 8 1.5 15 4 21c1.4 3.2 3.6 5 6 5s4.6-1.8 6-5c2.5-6 1-13-6-20z" fill="#2F4A3A"/><path d="M10 4v22M10 11l-3-2.4M10 16l-3.6-2.8M10 21l-3-2.2M10 11l3-2.4M10 16l3.6-2.8M10 21l3-2.2" stroke="#A8B5A0" stroke-width="0.7" fill="none" stroke-linecap="round"/></svg></span>`;
  document.body.appendChild(mark);
  const leaf = mark.querySelector(".lm-leaf"), fill = mark.querySelector(".lm-fill");
  const update = () => {
    const h = document.documentElement.scrollHeight - innerHeight, p = h > 0 ? Math.min(1, scrollY / h) : 0;
    mark.style.setProperty("--p", p);
    leaf.style.transform = `translate(-50%, calc(${p} * (var(--lm-h) - 26px))) rotate(${-18 + p * 36}deg)`;
    fill.style.transform = `scaleY(${p})`;
    mark.classList.toggle("show", scrollY > 80);
  };
  addEventListener("scroll", update, { passive: true }); addEventListener("resize", update); update();

  // ---- the arch emblem above each title draws itself in ----
  const hero = document.querySelector(".hero-inner");
  if (hero) {
    const a = document.createElement("span");
    a.className = "hero-arch" + (reduce ? "" : " drawing"); a.setAttribute("aria-hidden", "true");
    a.innerHTML = `<svg viewBox="0 0 44 52" fill="none" stroke="#2F4A3A" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
      <path pathLength="1" d="M6 50V22a16 16 0 0 1 32 0v28"/><path pathLength="1" d="M10 50V22a12 12 0 0 1 24 0v28" stroke-width="0.6"/>
      <path pathLength="1" d="M4 50h36"/><path pathLength="1" d="M22 46V34M22 39l-3-2M22 37l3-2"/>
      <path class="crown" pathLength="1" d="M16 34c-3 0-4-2-3.6-4 .4-1.6 2-2.4 3.6-2 .6-2 2.4-3.4 6-3.4s5.4 1.4 6 3.4c1.6-.4 3.2.4 3.6 2 .4 2-.6 4-3.6 4z"/></svg>`;
    hero.prepend(a);
  }
})();
