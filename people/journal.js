// Bound journals: press a cover and it zooms to the middle of the screen and opens.
// Below the pages is a scrollable list of every entry. Entries live in people/journals.js
(() => {
  const PEOPLE_DIR = new URL(".", document.currentScript.src).href; // the people/ folder, from any page
  const C = ["blue", "purple", "yellow", "red", "green", "pink"];
  const ARCH = `<svg viewBox="0 0 44 52" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="M6 50V22a16 16 0 0 1 32 0v28"/><path d="M10 50V22a12 12 0 0 1 24 0v28" stroke-width="0.6"/><path d="M4 50h36M22 46V34M22 39l-3-2M22 37l3-2"/><path d="M16 34c-3 0-4-2-3.6-4 .4-1.6 2-2.4 3.6-2 .6-2 2.4-3.4 6-3.4s5.4 1.4 6 3.4c1.6-.4 3.2.4 3.6 2 .4 2-.6 4-3.6 4z" fill="rgba(168,181,160,0.55)"/></svg>`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pageHTML = (e) => e ? `<div class="jp-date">${esc(e.date)}</div><h3 class="jp-title">${esc(e.title)}</h3>` +
    String(e.text).trim().split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n\s*/g, "<br>")}</p>`).join("") : `<div class="jp-blank" aria-hidden="true">${ARCH}</div>`;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coverHTML = (first, sub = true) => `<span class="j-emblem">${ARCH}</span><span class="j-name">${esc(first)}'s Journal</span>` +
    (sub ? `<span class="j-sub">Honors 241 · Fall 2026</span><span class="j-open">Open the journal</span>` : "");

  // ---------- the open book, in a full-screen view ----------
  function openJournal(id, fromEl, inlineBox) {
    window.sfx?.play("book");
    const j = (window.JOURNALS || {})[id]; if (!j) return;
    const entries = j.entries || [], first = j.name.split(" ")[0], color = "p-" + C[(id - 1) % 6];
    const here = location.pathname.endsWith(`person-${id}.html`);
    const pageLink = here ? "" : `<a class="jz-link" href="${PEOPLE_DIR}person-${id}.html">Visit ${esc(first)}'s page →</a>`;
    const ov = document.createElement("div");
    ov.className = `jz journal ${color}`; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", `${j.name}'s journal`);
    ov.innerHTML = `
      <div class="jz-panel">
        <div class="jz-head"><span class="jz-k">Journal</span><span class="jz-name">${esc(j.name)}</span>${pageLink}<button type="button" class="jz-x" aria-label="Close the journal">×</button></div>
        <div class="j-spread"><div class="j-page left"></div><div class="j-page right"></div></div>
        <div class="j-controls"><button type="button" class="j-prev">← Previous</button><span class="j-count"></span><button type="button" class="j-next">Next →</button></div>
        <div class="jz-list-wrap"><p class="jz-list-k">All entries</p><ol class="jz-list">${entries.map((e, i) =>
          `<li><button type="button" data-i="${i}"><span class="jl-n">${String(i + 1).padStart(2, "0")}</span><span class="jl-d">${esc(e.date)}</span><span class="jl-t">${esc(e.title)}</span></button></li>`).join("")}</ol></div>
      </div>`;
    if (inlineBox) { // open right where it is (on a person's page)
      ov.className = `jz-inline journal ${color}`; ov.removeAttribute("aria-modal"); ov.setAttribute("role", "region");
      inlineBox.querySelector(".j-cover").hidden = true; inlineBox.appendChild(ov);
    } else { document.body.appendChild(ov); document.documentElement.classList.add("jz-lock"); }
    const panel = ov.querySelector(".jz-panel"), spread = ov.querySelector(".j-spread");
    const left = ov.querySelector(".left"), right = ov.querySelector(".right"), count = ov.querySelector(".j-count");
    const prev = ov.querySelector(".j-prev"), next = ov.querySelector(".j-next"), items = [...ov.querySelectorAll(".jz-list button")];
    let at = 0;
    const per = () => (matchMedia("(max-width: 700px)").matches ? 1 : 2);
    let flipping = null;
    const render = (dir) => {
      if (flipping) flipping.finish(); // a quick second click finishes the last flip first
      const n = per(); at = Math.max(0, Math.floor(at / n) * n);
      const oldL = left.innerHTML, oldR = right.innerHTML;
      left.innerHTML = pageHTML(entries[at]); right.innerHTML = n === 2 ? pageHTML(entries[at + 1]) : ""; right.hidden = n === 1;
      const last = Math.min(entries.length, at + n);
      count.textContent = !entries.length ? "No entries yet" : (last > at + 1 ? `Entries ${at + 1}–${last} of ${entries.length}` : `Entry ${at + 1} of ${entries.length}`);
      prev.disabled = at === 0; next.disabled = at + n >= entries.length;
      left.classList.toggle("can-turn", !prev.disabled); right.classList.toggle("can-turn", !next.disabled);
      items.forEach((b, i) => b.classList.toggle("on", i >= at && i < at + n));
      const on = items[at]; if (on) on.scrollIntoView({ block: "nearest" });
      if (!dir || reduce) return;
      if (n === 1) { spread.classList.remove("turn-l", "turn-r"); void spread.offsetWidth; spread.classList.add(dir > 0 ? "turn-r" : "turn-l"); return; }
      // a real page turn: a leaf lifts off one page and swings over the spine to the other
      const fwd = dir > 0, newL = left.innerHTML, newR = right.innerHTML;
      if (fwd) left.innerHTML = oldL; else right.innerHTML = oldR; // the page underneath stays put until the leaf lands on it
      const leaf = document.createElement("div");
      leaf.className = "j-leaf " + (fwd ? "fwd" : "back");
      leaf.innerHTML = `<div class="j-face front j-page">${fwd ? oldR : oldL}</div><div class="j-face back j-page">${fwd ? newL : newR}</div>`;
      spread.appendChild(leaf);
      const anim = leaf.animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${fwd ? -180 : 180}deg)` }], { duration: 750, easing: "cubic-bezier(.45,.05,.35,1)" });
      const done = () => { if (fwd) left.innerHTML = newL; else right.innerHTML = newR; leaf.remove(); flipping = null; };
      flipping = { finish() { anim.cancel(); done(); } };
      anim.onfinish = done;
    };
    prev.onclick = () => { at -= per(); render(-1); window.sfx?.play("page"); };
    next.onclick = () => { at += per(); render(1); window.sfx?.play("page"); };
    const pageClick = (btn) => (e) => { if (btn.disabled || e.target.closest("a, button") || !getSelection().isCollapsed) return; btn.click(); };
    left.dataset.hint = "← Back"; right.dataset.hint = "Next →";
    left.addEventListener("click", pageClick(prev)); right.addEventListener("click", pageClick(next));
    items.forEach((b) => (b.onclick = () => { const i = +b.dataset.i, d = i >= at ? 1 : -1; at = i; render(d); }));
    render();

    // zoom the cover from where it was pressed, then swing it open
    const target = spread.getBoundingClientRect();
    let fly = null;
    if (inlineBox && !reduce) spread.animate([{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: "ease-out" });
    if (fromEl && !reduce && !inlineBox) {
      const r = fromEl.getBoundingClientRect();
      fly = document.createElement("div"); fly.className = `jz-fly journal ${color}`;
      fly.innerHTML = `<div class="j-cover">${coverHTML(first, false)}</div>`;
      const one = per() === 1, h = target.height, w = one ? Math.min(target.width, h * 0.75) : Math.min(target.width / 2, h * 0.75);
      const x = one ? target.left + (target.width - w) / 2 : target.left + target.width / 2, y = target.top; // the spine sits at the middle of the open book
      Object.assign(fly.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
      document.body.appendChild(fly);
      const sx = r.width / w, sy = r.height / h, dx = r.left - x, dy = r.top - y;
      panel.style.opacity = 0;
      ov.animate([{ backgroundColor: "rgba(247,246,242,0)" }, { backgroundColor: "rgba(247,246,242,0.97)" }], { duration: 450, fill: "forwards" });
      fly.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transform: "none" }], { duration: 620, easing: "cubic-bezier(.2,.75,.25,1)" }).onfinish = () => {
        panel.style.opacity = "";
        panel.querySelector(".jz-head").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
        ov.querySelector(".j-controls").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
        ov.querySelector(".jz-list-wrap").animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 600, easing: "ease-out" });
        spread.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 500 });
        const cov = fly.firstElementChild;
        cov.animate([{ transform: "perspective(1400px) rotateY(0deg)" }, { transform: "perspective(1400px) rotateY(-178deg)", opacity: 0.15 }],
          { duration: 750, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" }).onfinish = () => fly.remove();
      };
    }
    const close = () => {
      document.removeEventListener("keydown", onKey);
      if (inlineBox) { ov.remove(); const c = inlineBox.querySelector(".j-cover"); c.hidden = false; c.focus({ preventScroll: true }); return; }
      document.documentElement.classList.remove("jz-lock");
      const a = ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduce ? 1 : 260 }); a.onfinish = () => ov.remove();
      if (fly) fly.remove(); if (fromEl) fromEl.focus({ preventScroll: true });
    };
    const onKey = (e) => {
      if (inlineBox && !ov.contains(document.activeElement)) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight" && !next.disabled) next.click();
      if (e.key === "ArrowLeft" && !prev.disabled) prev.click();
    };
    document.addEventListener("keydown", onKey);
    ov.querySelector(".jz-x").onclick = close;
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    if (!inlineBox) ov.querySelector(".jz-x").focus({ preventScroll: true });
  }
  window.openJournal = openJournal;

  // ---------- a closed journal on a person's page ----------
  document.querySelectorAll(".journal[data-person]").forEach((box) => {
    const id = +box.dataset.person, j = (window.JOURNALS || {})[id]; if (!j) return;
    box.classList.add("p-" + C[(id - 1) % 6]);
    box.innerHTML = `<button class="j-cover" type="button" aria-label="Open ${esc(j.name.split(" ")[0])}'s journal">${coverHTML(j.name.split(" ")[0])}</button>`;
    const cover = box.querySelector(".j-cover");
    cover.onclick = () => openJournal(id, cover, box);
  });
})();
