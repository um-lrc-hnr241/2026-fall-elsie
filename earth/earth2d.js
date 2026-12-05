// 2D Earth page: an illustrated globe with six framed portraits around it.
// The people (names, photos, pages) are set in earth/people.js
(() => {
  // ---- stars ----
  const sky = document.getElementById("stars"), sx = sky.getContext("2d");
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const drawStars = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    sky.width = innerWidth * d; sky.height = innerHeight * d; sx.scale(d, d); seed = 7;
    for (let i = 0; i < 160; i++) {
      const r = rnd() < 0.9 ? 0.5 + rnd() * 0.7 : 1.2 + rnd() * 0.8;
      sx.fillStyle = `rgba(255,${235 + rnd() * 20},${200 + rnd() * 55},${0.15 + rnd() * 0.45})`;
      sx.beginPath(); sx.arc(rnd() * innerWidth, rnd() * innerHeight, r, 0, Math.PI * 2); sx.fill();
    }
  };
  drawStars(); addEventListener("resize", drawStars);

  // ---- portraits ----
  const people = window.PEOPLE || [];
  const silhouette = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="38" r="17" fill="rgba(190,208,240,0.55)"/><path d="M18 96c3-20 16-31 32-31s29 11 32 31z" fill="rgba(190,208,240,0.55)"/></svg>`;
  const frame = (p, i) => `
    <a class="portrait-frame" href="${p.page}" style="--i:${i}">
      <span class="frame"><span class="photo" ${p.photo ? `style="background-image:url('earth/${p.photo}')"` : ""}>${p.photo ? "" : silhouette}</span></span>
      <span class="name">${p.name}</span>
    </a>`;
  document.getElementById("left").innerHTML = people.slice(0, 3).map(frame).join("");
  document.getElementById("right").innerHTML = people.slice(3, 6).map((p, i) => frame(p, i + 3)).join("");
})();
