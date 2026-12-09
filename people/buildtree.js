// A person's builds as apples on their own little tree.
// The plain list in the page (.build-list) stays the source of truth; this draws the tree from it.
(() => {
  const list = document.querySelector(".build-list");
  if (!list) return;
  const items = [...list.querySelectorAll("li")].map((li) => {
    const a = li.querySelector("a");
    return { label: li.querySelector(".bn").textContent.trim(), title: li.querySelector(".bt").innerHTML.trim(), href: a ? a.getAttribute("href") : null };
  });
  const SPOTS = [[138, 138], [178, 92], [222, 92], [262, 138], [200, 170]]; // where apples hang in the crown
  const svgNS = "http://www.w3.org/2000/svg";
  const wrap = document.createElement("div");
  wrap.className = "btree";
  wrap.innerHTML = `
    <svg class="bt-svg" viewBox="0 0 400 300" role="group" aria-label="Builds, as apples on a tree">
      <rect class="bt-trunk" x="194" y="196" width="12" height="86" rx="6"/>
      <circle class="bt-crown" cx="200" cy="130" r="104"/>
      <circle class="bt-crown-hi" cx="200" cy="130" r="104"/>
      <rect x="120" y="281" width="160" height="2" rx="1" class="bt-ground"/>
      <g class="bt-apples"></g>
    </svg>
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
    const [x, y] = SPOTS[i] || SPOTS[SPOTS.length - 1];
    const el = document.createElementNS(svgNS, it.href ? "a" : "g");
    el.setAttribute("class", "bt-apple" + (it.href ? "" : " soon"));
    el.style.setProperty("--d", (i * 0.4).toFixed(1) + "s");
    if (it.href) { el.setAttribute("href", it.href); el.setAttribute("aria-label", `${it.label}: ${it.title.replace(/<[^>]+>/g, "")}`); }
    else { el.setAttribute("tabindex", "0"); el.setAttribute("aria-label", `${it.label}: still growing`); }
    el.innerHTML = it.href
      ? `<g class="bt-sway" style="transform-origin:${x}px ${y - 16}px">
           <path d="M${x} ${y - 15} l2 -7" class="bt-stem"/>
           <circle cx="${x}" cy="${y}" r="15" class="bt-fruit"/>
         </g>
         <text x="${x}" y="${y + 30}" text-anchor="middle" class="bt-lbl">${it.label.replace("Build ", "")}</text>`
      : `<circle cx="${x}" cy="${y}" r="13" class="bt-empty"/>
         <text x="${x}" y="${y + 30}" text-anchor="middle" class="bt-lbl">${it.label.replace("Build ", "")}</text>`;
    el.addEventListener("mouseenter", () => show(it));
    el.addEventListener("focus", () => show(it));
    g.appendChild(el);
  });
})();
