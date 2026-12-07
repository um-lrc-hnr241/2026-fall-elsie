// The Library: plain books fill the shelves, and the six team journals stand on the middle shelf.
(() => {
  const C = ["blue", "purple", "yellow", "red", "green", "pink"], J = window.JOURNALS || {};
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const SPINES = ["#6b2e2a", "#2f4a3a", "#3b4a6b", "#7a5a2a", "#4e3b5a", "#5a3a22", "#2b3a3a", "#8a6a3a", "#3f2a22", "#556b4e"];
  const fill = (el, n) => {
    for (let i = 0; i < n; i++) {
      const b = document.createElement("span"); b.className = "book";
      b.style.setProperty("--h", 62 + rnd() * 34 + "%"); b.style.setProperty("--w", 14 + rnd() * 14 + "px");
      b.style.background = SPINES[Math.floor(rnd() * SPINES.length)];
      if (rnd() < 0.12) b.style.transform = `rotate(${rnd() < 0.5 ? -8 : 8}deg)`;
      el.appendChild(b);
    }
  };
  fill(document.getElementById("shelf-top"), 44);
  fill(document.getElementById("shelf-low"), 44);
  const mid = document.getElementById("shelf-mid");
  fill(mid, 5);
  for (let i = 1; i <= 6; i++) {
    const j = J[i]; if (!j) continue;
    const first = j.name.split(" ")[0];
    const b = document.createElement("button");
    b.type = "button"; b.className = `book journal-spine p-${C[i - 1]}`;
    b.innerHTML = `<span class="js-name">${first}</span><span class="js-band"></span>`;
    b.setAttribute("aria-label", `Open ${j.name}'s journal`);
    b.addEventListener("click", () => window.openJournal(i, b));
    mid.appendChild(b);
    if (i === 3) fill(mid, 2);
  }
  fill(mid, 6);
  // a few things people leave on library shelves
  const curio = (el, html) => { const d = document.createElement("span"); d.className = "curio"; d.innerHTML = html; d.setAttribute("aria-hidden", "true"); el.appendChild(d); };
  curio(mid, '<span class="stack"><i></i><i></i><i></i></span>');
  curio(mid, '<span class="hourglass"><i></i></span>');
  curio(mid, '<span class="shelf-apple"></span>');
  curio(mid, '<span class="bookend"></span>');
  const top = document.getElementById("shelf-top");
  top.insertBefore(Object.assign(document.createElement("span"), { className: "curio", innerHTML: '<span class="candle"><b></b></span>' }), top.children[20]);
  const low = document.getElementById("shelf-low");
  low.insertBefore(Object.assign(document.createElement("span"), { className: "curio", innerHTML: '<span class="mini-globe"></span>' }), low.children[14]);
  // dim side bookcases
  document.querySelectorAll(".shelf-sm").forEach((sh) => fill(sh, 16));
})();
