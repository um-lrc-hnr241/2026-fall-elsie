// The Journals page: six journals on a shelf. Press one and it zooms in and opens.
(() => {
  const C = ["blue", "purple", "yellow", "red", "green", "pink"];
  const shelf = document.getElementById("shelf"), J = window.JOURNALS || {};
  const ARCH = `<svg viewBox="0 0 44 52" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="M6 50V22a16 16 0 0 1 32 0v28"/><path d="M10 50V22a12 12 0 0 1 24 0v28" stroke-width="0.6"/><path d="M4 50h36M22 46V34M22 39l-3-2M22 37l3-2"/><path d="M16 34c-3 0-4-2-3.6-4 .4-1.6 2-2.4 3.6-2 .6-2 2.4-3.4 6-3.4s5.4 1.4 6 3.4c1.6-.4 3.2.4 3.6 2 .4 2-.6 4-3.6 4z" fill="rgba(168,181,160,0.55)"/></svg>`;
  for (let i = 1; i <= 6; i++) {
    const j = J[i]; if (!j) continue;
    const first = j.name.split(" ")[0], n = (j.entries || []).length;
    const slot = document.createElement("div");
    slot.className = `journal shelf-slot p-${C[i - 1]}`;
    slot.innerHTML = `<button class="j-cover" type="button" aria-label="Open ${first}'s journal"><span class="j-emblem">${ARCH}</span><span class="j-name">${first}'s Journal</span></button>
      <span class="slot-name">${j.name}</span><span class="slot-count">${n} ${n === 1 ? "entry" : "entries"}</span>`;
    const cover = slot.querySelector(".j-cover");
    cover.addEventListener("click", () => window.openJournal(i, cover));
    shelf.appendChild(slot);
  }
})();
