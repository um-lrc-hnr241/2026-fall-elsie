// Build pages: turns the six build cards into leaves on a single winding vine.
// The cards in the page stay the source of truth (edit titles there); this only changes how they're shown.
(() => {
  const grid = document.querySelector(".build-grid");
  if (!grid) return;
  const cards = [...grid.querySelectorAll(".build-card")];
  if (!cards.length) return;
  const items = cards.map((c, i) => {
    const title = c.querySelector("strong").innerHTML.trim();
    return {
      href: c.getAttribute("href"),
      tint: [...c.classList].find((k) => k.startsWith("p-")) || "",
      num: (c.querySelector(".num") || {}).textContent || `No. ${i + 1}`,
      title, soon: /^Title of build/i.test(title),
      by: (c.querySelector(".by") || {}).textContent || "",
      desc: (c.querySelector(".desc") || {}).textContent || "",
    };
  });

  const W = 1000, H = 300;
  const PATH = "M10 196 C120 150 170 70 280 96 S420 238 520 196 S660 60 760 92 S900 210 990 150";
  const LEAF = "M0 0 C9 -15 33 -19 54 0 C33 19 9 15 0 0Z";
  const wrap = document.createElement("section");
  wrap.className = "vine";
  wrap.setAttribute("aria-label", "The builds");
  wrap.innerHTML = `
    <div class="vine-stage">
      <svg class="vine-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <path class="vine-stem" d="${PATH}" pathLength="1"/>
        <g class="vine-tendrils"></g>
      </svg>
      <div class="vine-leaves"></div>
    </div>
    <div class="vine-card" aria-live="polite"></div>
    <ol class="vine-list"></ol>`;
  grid.after(wrap);
  grid.hidden = true;

  const svg = wrap.querySelector("svg"), stem = wrap.querySelector(".vine-stem"), leavesEl = wrap.querySelector(".vine-leaves");
  const card = wrap.querySelector(".vine-card"), list = wrap.querySelector(".vine-list");
  // measure the path once in an off-screen copy (pathLength="1" would skew lengths)
  const probe = document.createElementNS("http://www.w3.org/2000/svg", "path");
  probe.setAttribute("d", PATH); svg.appendChild(probe);
  const L = probe.getTotalLength();
  const at = (t) => probe.getPointAtLength(Math.max(0, Math.min(1, t)) * L);

  // little curling tendrils between the leaves
  const tendrils = wrap.querySelector(".vine-tendrils");
  [0.17, 0.35, 0.52, 0.69, 0.86].forEach((t, k) => {
    const p = at(t), s = k % 2 ? 1 : -1;
    const d = `M${p.x} ${p.y} c${6 * s} ${-10 * s} ${18 * s} ${-12 * s} ${20 * s} ${-2 * s} c${2 * s} ${8 * s} ${-8 * s} ${10 * s} ${-9 * s} ${3 * s}`;
    const e = document.createElementNS("http://www.w3.org/2000/svg", "path");
    e.setAttribute("d", d); e.setAttribute("pathLength", "1"); e.style.setProperty("--d", 1.2 + k * 0.15 + "s");
    tendrils.appendChild(e);
  });

  const show = (it) => {
    card.className = "vine-card show " + it.tint + (it.soon ? " soon" : "");
    card.innerHTML = it.soon
      ? `<small>${it.num}</small><h3>Coming soon</h3><p class="by">${it.by}</p>`
      : `<small>${it.num}</small><h3><a href="${it.href}">${it.title}</a></h3><p class="by">${it.by}</p><p class="desc">${it.desc}</p><a class="read" href="${it.href}">Read the essay <span aria-hidden="true">→</span></a>`;
  };

  const leafEls = items.map((it, i) => {
    const t = 0.07 + i * (0.86 / (items.length - 1));
    const p = at(t), q = at(t + 0.01);
    const tangent = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
    const side = i % 2 ? 1 : -1; // alternate above and below the stem
    const angle = tangent + side * 62;
    const a = document.createElement("a");
    a.className = `vine-leaf ${it.tint}${it.soon ? " soon" : ""}`;
    a.href = it.href;
    a.style.left = (p.x / W) * 100 + "%"; a.style.top = (p.y / H) * 100 + "%";
    a.style.setProperty("--a", angle + "deg"); a.style.setProperty("--i", i);
    a.setAttribute("aria-label", it.soon ? `${it.num}, ${it.by}: coming soon` : `${it.num}: ${it.title.replace(/<[^>]+>/g, "")}, ${it.by}`);
    a.innerHTML = `<svg viewBox="-2 -22 60 44" aria-hidden="true"><path class="lf" d="${LEAF}"/><path class="rib" d="M2 0 C18 -2 34 -2 50 0"/><path class="rib" d="M16 -1 l8 -7 M28 -1 l8 -7 M16 1 l8 7 M28 1 l8 7"/></svg><span class="leaf-n">${i + 1}</span>`;
    a.addEventListener("mouseenter", () => { leafEls.forEach((l) => l.classList.remove("on")); a.classList.add("on"); show(it); });
    a.addEventListener("focus", () => { leafEls.forEach((l) => l.classList.remove("on")); a.classList.add("on"); show(it); });
    leavesEl.appendChild(a);

    // the stacked list used on phones
    const li = document.createElement("li");
    li.className = it.tint + (it.soon ? " soon" : "");
    li.innerHTML = `<a href="${it.href}"><svg viewBox="-2 -22 60 44" aria-hidden="true"><path class="lf" d="${LEAF}"/></svg><span><small>${it.num} · ${it.by.replace(/^By\s+/, "")}</small><b>${it.soon ? "Coming soon" : it.title}</b></span></a>`;
    list.appendChild(li);
    return a;
  });
  probe.remove();
  card.innerHTML = `<p class="hint">Hover over a leaf to read about each build</p>`;
  requestAnimationFrame(() => wrap.classList.add("grown"));
})();
