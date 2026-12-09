// A person's builds as apples on their own little tree.
// The plain list in the page (.build-list) stays the source of truth; this draws the tree from it.
(() => {
  const list = document.querySelector(".build-list");
  if (!list) return;
  const items = [...list.querySelectorAll("li")].map((li) => {
    const a = li.querySelector("a");
    return { label: li.querySelector(".bn").textContent.trim(), title: li.querySelector(".bt").innerHTML.trim(), href: a ? a.getAttribute("href") : null };
  });
  const SPOTS = [[118, 150], [168, 92], [236, 88], [286, 146], [200, 138]]; // where apples hang in the crown
  const svgNS = "http://www.w3.org/2000/svg";
  const wrap = document.createElement("div");
  wrap.className = "btree";
  wrap.innerHTML = `
    <svg class="bt-svg" viewBox="0 0 400 300" role="group" aria-label="Builds, as apples on a tree">
      <defs>
        <radialGradient id="bt-apple" cx="35%" cy="32%" r="70%"><stop offset="0" stop-color="#f06a55"/><stop offset=".55" stop-color="#d42a22"/><stop offset="1" stop-color="#8e1a14"/></radialGradient>
        <radialGradient id="bt-crown" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#7cb866"/><stop offset=".6" stop-color="#4e8a3e"/><stop offset="1" stop-color="#2f5a2a"/></radialGradient>
      </defs>
      <ellipse cx="200" cy="284" rx="150" ry="12" fill="#2F4A3A" opacity=".12"/>
      <path d="M190 284 C192 250 186 225 178 205 M210 284 C208 250 214 226 224 205" stroke="#6b4528" stroke-width="16" stroke-linecap="round" fill="none"/>
      <path d="M200 284 C200 240 200 215 200 180 M200 230 C180 210 160 200 140 186 M200 222 C222 205 244 196 262 184 M200 200 C192 175 182 160 170 140 M200 196 C212 172 222 156 234 136"
        stroke="#7a5232" stroke-width="7" stroke-linecap="round" fill="none"/>
      <g class="bt-crown" fill="url(#bt-crown)">
        <circle cx="200" cy="112" r="74"/><circle cx="128" cy="140" r="54"/><circle cx="274" cy="138" r="56"/>
        <circle cx="160" cy="82" r="48"/><circle cx="244" cy="80" r="50"/><circle cx="200" cy="56" r="44"/>
        <circle cx="200" cy="160" r="52"/>
      </g>
      <g class="bt-leaves" fill="#8cc46a" opacity=".55">
        <ellipse cx="150" cy="60" rx="9" ry="4" transform="rotate(-30 150 60)"/><ellipse cx="262" cy="58" rx="9" ry="4" transform="rotate(30 262 58)"/>
        <ellipse cx="96" cy="132" rx="9" ry="4" transform="rotate(-50 96 132)"/><ellipse cx="312" cy="128" rx="9" ry="4" transform="rotate(50 312 128)"/>
        <ellipse cx="206" cy="34" rx="9" ry="4"/><ellipse cx="236" cy="176" rx="8" ry="3.5" transform="rotate(20 236 176)"/>
      </g>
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
      ? `<g class="bt-sway" style="transform-origin:${x}px ${y - 22}px">
           <path d="M${x} ${y - 22} q2 -8 -2 -14" stroke="#5a3a22" stroke-width="2.4" fill="none" stroke-linecap="round"/>
           <path d="M${x - 1} ${y - 30} c6 -8 16 -8 20 -2 c-6 6 -14 7 -20 2z" fill="#4e8a3e"/>
           <circle cx="${x}" cy="${y}" r="20" fill="url(#bt-apple)"/>
           <ellipse cx="${x - 7}" cy="${y - 7}" rx="5" ry="3" fill="#fff" opacity=".35" transform="rotate(-30 ${x - 7} ${y - 7})"/>
         </g>
         <text x="${x}" y="${y + 38}" text-anchor="middle" class="bt-lbl">${it.label}</text>`
      : `<circle cx="${x}" cy="${y}" r="17" fill="rgba(255,255,255,.18)" stroke="#f3efe2" stroke-width="1.6" stroke-dasharray="4 4"/>
         <text x="${x}" y="${y + 38}" text-anchor="middle" class="bt-lbl">${it.label}</text>`;
    el.addEventListener("mouseenter", () => show(it));
    el.addEventListener("focus", () => show(it));
    g.appendChild(el);
  });
})();
