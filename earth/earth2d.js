// 2D Earth page: an illustrated globe with six framed portraits around it.
// The people (names, photos, pages) are set in earth/people.js
(() => {
  // ---- portraits ----
  const people = window.PEOPLE || [];
  const silhouette = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="17" fill="rgba(168,181,160,0.9)"/><path d="M18 96c3-20 16-31 32-31s29 11 32 31z" fill="rgba(168,181,160,0.9)"/></svg>`;
  const frame = (p, i) => `
    <a class="portrait-frame" href="${p.page}" style="--i:${i}">
      <span class="frame"><span class="photo" ${p.photo ? `style="background-image:url('earth/${p.photo}')"` : ""}>${p.photo ? "" : silhouette}</span></span>
      <span class="name">${p.name}</span>
    </a>`;
  document.getElementById("left").innerHTML = people.slice(0, 3).map(frame).join("");
  document.getElementById("right").innerHTML = people.slice(3, 6).map((p, i) => frame(p, i + 3)).join("");
})();
