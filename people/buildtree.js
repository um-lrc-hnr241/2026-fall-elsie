// A person's builds as a row of sliced apples: one halved apple per build.
// The plain list in the page (.build-list) stays the source of truth; this draws the row from it.
(() => {
  const list = document.querySelector(".build-list");
  if (!list) return;
  const items = [...list.querySelectorAll("li")].map((li) => {
    const a = li.querySelector("a");
    return { label: li.querySelector(".bn").textContent.trim(), title: li.querySelector(".bt").innerHTML.trim(), href: a ? a.getAttribute("href") : null };
  });
  const svgNS = "http://www.w3.org/2000/svg", GAP = 96, W = Math.max(1, items.length) * GAP;
  // a halved apple centred on (0,0): skin outline, flesh, core, seeds, stem and leaf
  const SKIN = "M0 -26C-6 -32 -16 -34 -26 -30C-40 -24 -44 -6 -40 10C-36 26 -24 38 -12 38C-6 38 -3 35 0 35C3 35 6 38 12 38C24 38 36 26 40 10C44 -6 40 -24 26 -30C16 -34 6 -32 0 -26Z";
  const apple = (num) => `
    <path d="${SKIN}" class="bs-skin"/>
    <path d="${SKIN}" class="bs-flesh" transform="scale(0.86) translate(0 2)"/>
    <path d="M0 -14C-10 -12 -14 0 -12 10C-10 20 -5 26 0 26C5 26 10 20 12 10C14 0 10 -12 0 -14Z" class="bs-core"/>
    <path d="M-5 2c-3 3-3 8 0 10c3-2 3-7 0-10zM5 2c-3 3-3 8 0 10c3-2 3-7 0-10z" class="bs-seed"/>
    <path d="M0 -27c0-6 1-10 3-14" class="bs-stem"/>
    <path d="M3 -38c6-6 15-6 19-2c-5 6-13 7-19 2z" class="bs-leaf"/>
    <text y="62" text-anchor="middle" class="bt-lbl">${num}</text>`;
  const empty = (num) => `
    <path d="${SKIN}" class="bs-empty"/>
    <text y="62" text-anchor="middle" class="bt-lbl">${num}</text>`;
  const wrap = document.createElement("div");
  wrap.className = "btree bslices";
  wrap.innerHTML = `
    <svg class="bt-svg" viewBox="0 -50 ${W} 120" role="group" aria-label="Builds, as sliced apples"><g class="bt-apples"></g></svg>
    <div class="bt-cap" aria-live="polite"><p class="bt-hint">Pick an apple to read a build</p></div>`;
  list.after(wrap);
  list.classList.add("bt-hidden");
  const g = wrap.querySelector(".bt-apples"), cap = wrap.querySelector(".bt-cap");
  const show = (it) => {
    cap.innerHTML = it.href
      ? `<p class="bt-k">${it.label}</p><p class="bt-t"><a href="${it.href}">${it.title}</a></p><a class="bt-go" href="${it.href}">Read the essay <span aria-hidden="true">→</span></a>`
      : `<p class="bt-k">${it.label}</p><p class="bt-t soon">Still growing</p>`;
  };
  items.forEach((it, i) => {
    const num = it.label.replace("Build ", "");
    const el = document.createElementNS(svgNS, it.href ? "a" : "g");
    el.setAttribute("class", "bt-apple" + (it.href ? "" : " soon"));
    el.setAttribute("transform", `translate(${GAP / 2 + i * GAP} 0)`);
    if (it.href) { el.setAttribute("href", it.href); el.setAttribute("aria-label", `${it.label}: ${it.title.replace(/<[^>]+>/g, "")}`); }
    else { el.setAttribute("tabindex", "0"); el.setAttribute("aria-label", `${it.label}: still growing`); }
    el.innerHTML = `<g class="bs-lift">${it.href ? apple(num) : empty(num)}</g>`;
    el.addEventListener("mouseenter", () => show(it));
    el.addEventListener("focus", () => show(it));
    g.appendChild(el);
  });
})();
