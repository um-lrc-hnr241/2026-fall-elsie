// Dig Deeper: five gems, one for each quality of consciousness. Choose one and it projects its picture.
(() => {
  // x / y = where each gem sits in the rock (percent of the screen)
  const Q = [
    { name: "Phenomenality", color: "#b06ad8", x: 14, y: 72, img: "images/gems/phenomenality.jpg", text: "The felt, first-person side of experience. Sensations like color or warmth blend into a sense of what it is like to be you, something that brain activity alone does not seem to account for.",
      pic: `<circle cx="100" cy="80" r="56" fill="none" stroke="currentColor" stroke-width="3"/><path d="M30 80c20-28 46-42 70-42s50 14 70 42c-20 28-46 42-70 42S50 108 30 80z" fill="none" stroke="#fff" stroke-width="3"/><circle cx="100" cy="80" r="22" fill="currentColor"/><circle cx="100" cy="80" r="9" fill="#120c08"/><circle cx="92" cy="72" r="4" fill="#fff"/>` },
    { name: "Reflexivity", color: "#4f8fe6", x: 32, y: 86, text: "Being aware of your own awareness, a step beyond simply noticing your surroundings. It tends to surface under pressure, in a crisis or a moment of threat, whenever a choice calls for thought rather than impulse.",
      pic: `<rect x="92" y="18" width="16" height="124" rx="3" fill="currentColor"/><path d="M84 46c-22 0-40 16-40 36 0 12 6 18 10 24-6 6-6 14 0 18 6 4 14 2 18-4h12z" fill="none" stroke="#fff" stroke-width="3"/><path d="M116 46c22 0 40 16 40 36 0 12-6 18-10 24 6 6 6 14 0 18-6 4-14 2-18-4h-12z" fill="none" stroke="#fff" stroke-width="3" opacity="0.6"/>` },
    { name: "Narration", color: "#3fbf7f", x: 50, y: 74, text: "Linking one moment to the next across long stretches of time, so that separate experiences form a story with a shape and a purpose.",
      pic: `<path d="M100 120V44c-16-12-40-14-62-8v80c22-6 46-4 62 8 16-12 40-14 62-8V36c-22-6-46-4-62 8" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M50 56h36M50 70h36M50 84h30M114 56h36M114 70h36M114 84h30" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M100 120c10 14 30 20 44 30" stroke="currentColor" stroke-width="3" stroke-dasharray="4 6" fill="none"/>` },
    { name: "Deliberation", color: "#e8a93a", x: 68, y: 86, text: "Weighing several possible outcomes of the same situation, including ones that never come to pass. Unlike physical cause and effect, these paths do not simply happen; they are thought through over time.",
      pic: `<path d="M100 24v108M66 140h68M44 46h112" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M44 46l-20 44h40zM156 46l-20 36h40z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><path d="M24 90c0 12 40 12 40 0M136 82c0 12 40 12 40 0" fill="currentColor"/><circle cx="100" cy="24" r="6" fill="currentColor"/>` },
    { name: "Reconsolidation", color: "#e24c5a", x: 86, y: 72, img: "images/gems/reconsolidation.jpg", alt: "A woman gazing upward as swirling memories of Eden, the serpent and a ruined arch drift above her", text: "Reshaping your sense of continuity by choosing which past experiences, present circumstances and hopes for the future to carry forward, so you can adapt as who you are changes.",
      pic: `<path d="M100 30a50 50 0 1 1-46 30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M44 40l10 22 22-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M100 54l8 16 18 3-13 12 3 18-16-9-16 9 3-18-13-12 18-3z" fill="currentColor"/>` },
  ];
  const gem = (c, k) => `<svg viewBox="0 0 60 56"><defs><linearGradient id="g${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.9"/><stop offset="0.35" stop-color="${c}"/><stop offset="1" stop-color="#000" stop-opacity="0.55"/></linearGradient></defs>
    <path d="M14 2h32l12 16-28 36L2 18z" fill="${c}"/><path d="M14 2h32l12 16-28 36L2 18z" fill="url(#g${k})" opacity="0.55"/>
    <path d="M2 18h56M14 2l8 16 8-16 8 16 8-16M22 18l8 36 8-36" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
    <path d="M18 6l-6 10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/></svg>`;
  const ground = document.getElementById("ground"), wrap = document.getElementById("gems"), screen = document.getElementById("screen"), inner = document.getElementById("screen-inner");
  const beam = document.getElementById("beam"), poly = document.getElementById("beam-poly");
  let current = null;
  const buttons = Q.map((q, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "gem"; b.style.left = q.x + "%"; b.style.top = q.y + "%"; b.style.setProperty("--g", q.color); b.style.setProperty("--dl", i * 0.6 + "s");
    b.innerHTML = gem(q.color, i) + `<span>${q.name}</span>`;
    b.setAttribute("aria-label", `${q.name}: project its picture`);
    b.addEventListener("click", () => choose(i));
    wrap.appendChild(b);
    return b;
  });
  function drawBeam() {
    if (current === null) { poly.setAttribute("points", ""); return; }
    const g = buttons[current].querySelector("svg").getBoundingClientRect(), s = screen.getBoundingClientRect(), o = ground.getBoundingClientRect();
    const gx = g.left + g.width / 2 - o.left, gy = g.top + g.height * 0.3 - o.top;
    poly.setAttribute("points", `${gx - 6},${gy} ${gx + 6},${gy} ${s.right - o.left - 10},${s.bottom - o.top - 4} ${s.left - o.left + 10},${s.bottom - o.top - 4}`);
  }
  function choose(i) {
    current = i; const q = Q[i];
    buttons.forEach((b, k) => b.classList.toggle("on", k === i));
    ground.style.setProperty("--g", q.color); screen.style.setProperty("--g", q.color); beam.style.setProperty("--g", q.color);
    screen.classList.add("lit");
    inner.classList.remove("show"); void inner.offsetWidth;
    inner.innerHTML = (q.img ? `<img class="pic pic-img" src="${q.img}" alt="${q.alt || q.name + ": a glowing, dreamlike landscape seen from the viewer’s own eyes"}">` : `<svg class="pic" viewBox="0 0 200 160" style="color:${q.color}" role="img" aria-label="${q.name}">${q.pic}</svg>`) + `
      <div class="words"><h2>${q.name}</h2><p>${q.text}</p><small>A quality of consciousness</small></div>`;
    inner.classList.add("show");
    drawBeam();
    poly.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
    setTimeout(() => project(q), 450); // after the beam reaches the screen, it fills the room
  }
  // full-screen projection: the picture fills the screen, the definition sits to the side
  const pj = document.createElement("div");
  pj.className = "projection"; pj.hidden = true; pj.setAttribute("role", "dialog"); pj.setAttribute("aria-modal", "true");
  pj.innerHTML = `<div class="pj-picture"></div><aside class="pj-side"><button class="pj-x" type="button" aria-label="Close">×</button><small>A quality of consciousness</small><h2></h2><p></p></aside>`;
  document.body.appendChild(pj);
  function project(q) {
    pj.style.setProperty("--g", q.color);
    pj.querySelector(".pj-picture").innerHTML = q.img
      ? `<img src="${q.img}" alt="${q.alt || q.name + ": a glowing, dreamlike landscape seen from the viewer’s own eyes"}">`
      : `<svg viewBox="0 0 200 160" style="color:${q.color}" role="img" aria-label="${q.name}">${q.pic}</svg>`;
    pj.querySelector("h2").textContent = q.name;
    pj.querySelector("p").textContent = q.text;
    pj.classList.toggle("drawing", !q.img);
    pj.hidden = false; requestAnimationFrame(() => pj.classList.add("open"));
    pj.querySelector(".pj-x").focus({ preventScroll: true });
  }
  function unproject() { pj.classList.remove("open"); setTimeout(() => (pj.hidden = true), 450); if (current !== null) buttons[current].focus({ preventScroll: true }); }
  pj.querySelector(".pj-x").addEventListener("click", unproject);
  pj.addEventListener("click", (e) => { if (e.target === pj || e.target.closest(".pj-picture")) unproject(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !pj.hidden) unproject(); });
  addEventListener("resize", drawBeam);
})();
