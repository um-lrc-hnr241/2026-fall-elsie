// Bound journal: a closed book that opens to a two-page spread (one page on phones).
(() => {
  const ARCH = `<svg viewBox="0 0 44 52" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="M6 50V22a16 16 0 0 1 32 0v28"/><path d="M10 50V22a12 12 0 0 1 24 0v28" stroke-width="0.6"/><path d="M4 50h36M22 46V34M22 39l-3-2M22 37l3-2"/><path d="M16 34c-3 0-4-2-3.6-4 .4-1.6 2-2.4 3.6-2 .6-2 2.4-3.4 6-3.4s5.4 1.4 6 3.4c1.6-.4 3.2.4 3.6 2 .4 2-.6 4-3.6 4z" fill="rgba(168,181,160,0.55)"/></svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pageHTML = (e) => e ? `<div class="jp-date">${esc(e.date)}</div><h3 class="jp-title">${esc(e.title)}</h3>` +
    String(e.text).trim().split(/\n\s*\n/).map((p) => `<p>${esc(p.trim())}</p>`).join("") : `<div class="jp-blank" aria-hidden="true">${ARCH}</div>`;

  const init = (box, openNow) => {
    const j = (window.JOURNALS || {})[box.dataset.person];
    if (!j) return;
    box.classList.add("p-" + ["blue", "purple", "yellow", "red", "green", "pink"][(+box.dataset.person - 1) % 6]); // the same shade as their build card
    const entries = j.entries || [], first = j.name.split(" ")[0];
    box.innerHTML = `
      <button class="j-cover" type="button" aria-label="Open ${esc(first)}'s journal">
        <span class="j-emblem">${ARCH}</span>
        <span class="j-name">${esc(first)}'s Journal</span>
        <span class="j-sub">Honors 241 · Fall 2026</span>
        <span class="j-open">Open the journal</span>
      </button>
      <div class="j-book" hidden>
        <div class="j-spread"><div class="j-page left"></div><div class="j-page right"></div></div>
        <div class="j-controls">
          <button type="button" class="j-prev">← Previous</button>
          <span class="j-count"></span>
          <button type="button" class="j-next">Next →</button>
        </div>
        <button type="button" class="j-close">Close the journal</button>
      </div>`;
    const cover = box.querySelector(".j-cover"), book = box.querySelector(".j-book"), spread = box.querySelector(".j-spread");
    const left = box.querySelector(".left"), right = box.querySelector(".right"), count = box.querySelector(".j-count");
    const prev = box.querySelector(".j-prev"), next = box.querySelector(".j-next");
    let at = 0;
    const per = () => (matchMedia("(max-width: 700px)").matches ? 1 : 2);
    const render = (dir) => {
      const n = per(); at = Math.floor(at / n) * n;
      left.innerHTML = pageHTML(entries[at]);
      right.innerHTML = n === 2 ? pageHTML(entries[at + 1]) : "";
      right.hidden = n === 1;
      const last = Math.min(entries.length, at + n);
      count.textContent = entries.length ? (n === 2 && last > at + 1 ? `Entries ${at + 1}–${last} of ${entries.length}` : `Entry ${at + 1} of ${entries.length}`) : "No entries yet";
      prev.disabled = at === 0; next.disabled = at + n >= entries.length;
      if (dir) { spread.classList.remove("turn-l", "turn-r"); void spread.offsetWidth; spread.classList.add(dir > 0 ? "turn-r" : "turn-l"); }
    };
    cover.onclick = () => { cover.hidden = true; book.hidden = false; at = 0; render(); };
    box.querySelector(".j-close").onclick = () => { book.hidden = true; cover.hidden = false; cover.focus(); };
    prev.onclick = () => { at = Math.max(0, at - per()); render(-1); };
    next.onclick = () => { at = Math.min(entries.length - 1, at + per()); render(1); };
    addEventListener("resize", () => { if (!book.hidden) render(); });
    box.addEventListener("keydown", (e) => { if (book.hidden) return; if (e.key === "ArrowRight" && !next.disabled) next.click(); if (e.key === "ArrowLeft" && !prev.disabled) prev.click(); });
    if (openNow) cover.click();
  };
  window.initJournal = init;
  document.querySelectorAll(".journal[data-person]").forEach((box) => init(box));
})();