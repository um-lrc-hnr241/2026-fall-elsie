// The Journals page: six journals on a shelf; open one to read it below.
(() => {
  const C = ["blue", "purple", "yellow", "red", "green", "pink"];
  const shelf = document.getElementById("shelf"), reader = document.getElementById("reader"), title = document.getElementById("reader-title");
  const J = window.JOURNALS || {};
  const ARCH = `<svg viewBox="0 0 44 52" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="M6 50V22a16 16 0 0 1 32 0v28"/><path d="M10 50V22a12 12 0 0 1 24 0v28" stroke-width="0.6"/><path d="M4 50h36M22 46V34M22 39l-3-2M22 37l3-2"/><path d="M16 34c-3 0-4-2-3.6-4 .4-1.6 2-2.4 3.6-2 .6-2 2.4-3.4 6-3.4s5.4 1.4 6 3.4c1.6-.4 3.2.4 3.6 2 .4 2-.6 4-3.6 4z" fill="rgba(168,181,160,0.55)"/></svg>`;
  const slots = [];
  for (let i = 1; i <= 6; i++) {
    const j = J[i]; if (!j) continue;
    const first = j.name.split(" ")[0], n = (j.entries || []).length;
    const slot = document.createElement("div");
    slot.className = `journal shelf-slot p-${C[i - 1]}`;
    slot.innerHTML = `<button class="j-cover" type="button" aria-label="Read ${first}'s journal"><span class="j-emblem">${ARCH}</span><span class="j-name">${first}'s Journal</span></button>
      <span class="slot-name">${j.name}</span><span class="slot-count">${n} ${n === 1 ? "entry" : "entries"}</span>`;
    slot.querySelector(".j-cover").addEventListener("click", () => open(i));
    shelf.appendChild(slot); slots.push(slot);
  }
  function open(i) {
    const j = J[i];
    slots.forEach((s, k) => s.classList.toggle("chosen", k === i - 1));
    title.innerHTML = `<span class="rt-k">Now reading</span><span class="rt-n">${j.name}</span><a class="rt-l" href="../people/person-${i}.html">Visit ${j.name.split(" ")[0]}'s page →</a>`;
    reader.className = "journal"; reader.dataset.person = i;
    window.initJournal(reader, true);
    reader.querySelector(".j-close").addEventListener("click", () => {
      document.getElementById("reader-wrap").hidden = true; slots.forEach((s) => s.classList.remove("chosen"));
      shelf.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    document.getElementById("reader-wrap").hidden = false;
    document.getElementById("reader-wrap").scrollIntoView({ behavior: "smooth", block: "start" });
  }
})();
