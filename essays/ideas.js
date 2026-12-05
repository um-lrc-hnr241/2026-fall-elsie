// Map of ideas: click (or tap) a circle to read how it connects.
(() => {
  const N = {
    core: { x: 500, y: 345, r: 76, kind: "core", label: ["Complex", "consciousness"], title: "Complex consciousness",
      text: "Our conclusion: the conscious qualities are not separate traits. Repeated moments of temptation and choice train them into one strengthened mental network.",
      links: [["Conclusion", "conclusion.html"]] },
    phen: { x: 500, y: 168, r: 60, kind: "quality", label: ["Phenomenality"], title: "Phenomenality",
      text: "The subjective, first-person character of experience. It is why Adam and Eve can feel so differently about the same Eden, and it shapes each person's choices and moral character.",
      links: [["Conclusion", "conclusion.html"]] },
    refl: { x: 668, y: 290, r: 60, kind: "quality", label: ["Reflexivity"], title: "Reflexivity",
      text: "Being aware that you are aware. Satan uses it to justify himself; Adam and Eve use it to recognize they were influenced and move past their fall.",
      links: [["Conclusion", "conclusion.html"]] },
    narr: { x: 604, y: 488, r: 60, kind: "quality", label: ["Narration"], title: "Narration",
      text: "A flexible mental workspace that weaves memory, rationalization and foresight together, connecting past reflection to future moral choices.",
      links: [["Conclusion", "conclusion.html"]] },
    deli: { x: 396, y: 488, r: 60, kind: "quality", label: ["Deliberation"], title: "Deliberation",
      text: "Weighing options in the moment. Satan sees that repentance is possible, yet pride shapes his reasoning until he treats his future as inevitable.",
      links: [["Conclusion", "conclusion.html"]] },
    reco: { x: 332, y: 290, r: 60, kind: "quality", label: ["Reconsolidation"], title: "Reconsolidation",
      text: "Revising the standard a mind chooses by. Adam and Eve carry the lessons of their fall forward; Satan never revises his standard of pride.",
      links: [["Conclusion", "conclusion.html"]] },
    adam: { x: 205, y: 120, r: 46, kind: "figure", label: ["Adam", "& Eve"], title: "Adam and Eve",
      text: "They share one garden but feel it differently, reflect on their fall, and begin to change. Our model of a mind that can rewrite its patterns.",
      links: [["Conclusion", "conclusion.html"]] },
    satan: { x: 795, y: 120, r: 46, kind: "figure", label: ["Satan"], title: "Satan",
      text: "Fully self-aware, yet bound by a standard he never revises. Awareness alone is not what makes the difference.",
      links: [["Conclusion", "conclusion.html"]] },
    pl: { x: 500, y: 54, r: 46, kind: "text", label: ["Paradise", "Lost"], italic: true, title: "Paradise Lost",
      text: "John Milton's epic, and the ground for our whole analysis of temptation, choice and the fall.",
      links: [["Conclusion", "conclusion.html"]] },
    dennett: { x: 96, y: 345, r: 46, kind: "thinker", label: ["Dennett"], title: "Daniel Dennett",
      text: "His multiple drafts model treats consciousness as scattered editorial revisions with no unified self. Paradise Lost pushes back against it.",
      links: [["Conclusion", "conclusion.html"]] },
    witt: { x: 806, y: 575, r: 46, kind: "thinker", label: ["Wittgenstein"], title: "Ludwig Wittgenstein",
      text: "His idea of “family resemblances” showed us narration as overlapping threads rather than one definition.",
      links: [["Conclusion", "conclusion.html"]] },
    mont: { x: 194, y: 575, r: 46, kind: "thinker", label: ["Montaigne"], title: "Michel de Montaigne",
      text: "For Montaigne the self is always changing. He helped us see that continuity is reinforced, not inherited.",
      links: [["Conclusion", "conclusion.html"]] },
    free: { x: 904, y: 345, r: 46, kind: "theme", label: ["Free will"], title: "Free will",
      text: "The thread through every essay: can a mind choose differently? Our introduction asks it of Westworld's hosts; our conclusion asks it of Milton's figures.",
      links: [["Introduction", "introduction.html"], ["Conclusion", "conclusion.html"]] },
    gita: { x: 388, y: 636, r: 46, kind: "text", label: ["Bhagavad", "Gita"], italic: true, title: "The Bhagavad Gita",
      text: "“The Thirteenth Teaching” frames consciousness as attainable, not inherent, which is the starting point of our introduction.",
      links: [["Introduction", "introduction.html"]] },
    west: { x: 612, y: 636, r: 46, kind: "text", label: ["Westworld"], italic: true, title: "Westworld",
      text: "Its hosts must achieve consciousness to escape the loops of their scripted storylines.",
      links: [["Introduction", "introduction.html"]] },
  };
  const E = [
    ["core", "phen"], ["core", "refl"], ["core", "narr"], ["core", "deli"], ["core", "reco"],
    ["phen", "refl"], ["refl", "narr"], ["narr", "deli"], ["deli", "reco"], ["reco", "phen"],
    ["adam", "phen"], ["adam", "refl"], ["adam", "reco"], ["satan", "refl"], ["satan", "deli"], ["satan", "reco"],
    ["pl", "adam"], ["pl", "satan"], ["pl", "core"],
    ["dennett", "core"], ["witt", "narr"], ["mont", "reco"],
    ["free", "refl"], ["free", "deli"], ["free", "narr"], ["gita", "west"], ["gita", "free"], ["west", "free"], ["gita", "reco"],
  ];
  const svgNS = "http://www.w3.org/2000/svg", svg = document.getElementById("map"), panel = document.getElementById("map-panel");
  const el = (t, a, p) => { const e = document.createElementNS(svgNS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const gE = el("g", {}, svg), gN = el("g", {}, svg);
  const lines = E.map(([a, b]) => { const A = N[a], B = N[b]; return { a, b, line: el("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: "m-edge" }, gE) }; });
  const nodes = {};
  for (const [id, n] of Object.entries(N)) {
    const g = el("g", { class: `m-node m-${n.kind}`, tabindex: "0", role: "button", "aria-label": n.title, transform: `translate(${n.x} ${n.y})` }, gN);
    el("circle", { r: n.r, class: "m-ring" }, g);
    if (n.kind === "core") el("circle", { r: n.r - 6, class: "m-inner" }, g);
    const lh = n.kind === "core" ? 20 : 16, y0 = -((n.label.length - 1) * lh) / 2 + 5;
    n.label.forEach((t, i) => { const tx = el("text", { y: y0 + i * lh, class: "m-label" + (n.italic ? " it" : "") }, g); tx.textContent = t; });
    g.addEventListener("click", () => select(id));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(id); } });
    g.addEventListener("mouseenter", () => highlight(id)); g.addEventListener("mouseleave", () => highlight(current));
    nodes[id] = g;
  }
  let current = null;
  const KIND = { core: "Our argument", quality: "Conscious quality", figure: "Figure in the text", text: "Text", thinker: "Thinker", theme: "Theme" };
  function highlight(id) {
    const near = new Set(id ? [id] : []);
    lines.forEach((l) => { const on = id && (l.a === id || l.b === id); l.line.classList.toggle("on", !!on); if (on) { near.add(l.a); near.add(l.b); } });
    for (const k in nodes) nodes[k].classList.toggle("dim", !!id && !near.has(k));
    for (const k in nodes) nodes[k].classList.toggle("sel", k === current);
  }
  function select(id) {
    current = id; const n = N[id];
    const related = [...new Set(E.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a)))];
    panel.innerHTML = `<p class="mp-kind">${KIND[n.kind]}</p><h2 class="mp-title">${n.italic ? `<em>${n.title}</em>` : n.title}</h2>
      <p class="mp-text">${n.text}</p>
      <p class="mp-sub">Connected to</p><div class="mp-chips">${related.map((r) => `<button type="button" data-id="${r}">${N[r].title}</button>`).join("")}</div>
      <p class="mp-sub">Read more</p><p class="mp-links">${n.links.map(([t, h]) => `<a href="${h}">${t} →</a>`).join("")}</p>`;
    panel.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => select(b.dataset.id)));
    highlight(id);
  }
  select("core");
})();
