// =============================================================
//  Garden of Eden collage: photo cards pinned over the garden.
// =============================================================

// Each card shows part of a picture. crop = [x, y, width, height] in the
// picture's pixels (the garden picture is 640 x 360).
// pos = where the card sits on screen [left %, top %], w = card width (px), r = tilt.
const SRC = "images/eden.jpg", SRC_W = 640, SRC_H = 360;
const CARDS = [
  { label: "Introduction", href: "../eden/essays/introduction.html", crop: [20, 170, 110, 100], pos: [17, 42], w: 200, r: -7, tape: "#f6b8c8" },
  { label: "Build 3", href: "../eden/essays/build-3.html", crop: [470, 200, 170, 120], pos: [83, 40], w: 220, r: 6, tape: "#b8dcf6" },
  { label: "Build 4", href: "../eden/essays/build-4.html", crop: [40, 285, 210, 75], pos: [22, 78], w: 230, r: 4, tape: "#f9e08a" },
  { label: "Build 5", href: "../eden/essays/build-5.html", crop: [520, 40, 120, 150], pos: [79, 77], w: 180, r: -5, tape: "#c8e8b0" },
  { label: "Conclusion", href: "../eden/essays/conclusion.html", crop: [380, 170, 200, 110], pos: [50, 86], w: 210, r: 2, tape: "#d8c4f0" },
];
const FORBIDDEN = { label: "The Forbidden Fruit", crop: [200, 40, 160, 180], pos: [50, 55], w: 230, r: -2 };

const board = document.getElementById("board");

function makeCard(c, golden = false) {
  const el = document.createElement(golden ? "button" : "a");
  el.className = "card" + (golden ? " golden" : "");
  if (!golden) el.href = c.href;
  el.setAttribute("aria-label", golden ? "The Forbidden Fruit: go to Earth" : `${c.label} essay`);
  const [x, y, w, h] = c.crop;
  el.style.setProperty("--ar", `${w} / ${h}`);
  el.style.setProperty("--r", c.r + "deg");
  el.style.setProperty("--tr", (c.r * -0.8 + 3) + "deg");
  el.style.setProperty("--tape", c.tape || "#fff3b0");
  el.style.setProperty("--d", (-Math.random() * 6).toFixed(2) + "s");
  el.dataset.w = c.w;
  el.innerHTML = `<span class="photo" style="background-image:url('${SRC}');
    background-size:${(SRC_W / w) * 100}% auto;
    background-position:${(x / (SRC_W - w)) * 100}% ${(y / (SRC_H - h)) * 100}%"></span>
    <span class="caption">${c.label}</span>`;
  el.style.left = c.pos[0] + "%";
  el.style.top = c.pos[1] + "%";
  board.appendChild(el);
  return el;
}
CARDS.forEach((c) => makeCard(c));
const golden = makeCard(FORBIDDEN, true);

// size cards to the screen
function fit() {
  const k = Math.min(1, window.innerWidth / 1280, window.innerHeight / 820) * (window.innerWidth < 700 ? 0.78 : 1);
  document.querySelectorAll(".card").forEach((el) => el.style.setProperty("--w", el.dataset.w * Math.max(0.55, k) + "px"));
  if (window.innerWidth < 700) { // tidier layout on phones
    const spots = [[25, 34], [75, 34], [25, 70], [75, 70], [50, 89]];
    [...board.querySelectorAll("a.card")].forEach((el, i) => { el.style.left = spots[i][0] + "%"; el.style.top = spots[i][1] + "%"; });
    golden.style.left = "50%"; golden.style.top = "52%";
  } else {
    [...board.querySelectorAll("a.card")].forEach((el, i) => { el.style.left = CARDS[i].pos[0] + "%"; el.style.top = CARDS[i].pos[1] + "%"; });
    golden.style.left = FORBIDDEN.pos[0] + "%"; golden.style.top = FORBIDDEN.pos[1] + "%";
  }
}
fit();
window.addEventListener("resize", fit);

// butterflies and petals drifting across the garden
const FLUTTERS = ["🦋", "🌸", "🦋", "🌼", "🍃", "🦋", "🌺"];
FLUTTERS.forEach((f, i) => {
  const s = document.createElement("span");
  s.className = "flutter"; s.textContent = f; s.setAttribute("aria-hidden", "true");
  s.style.left = (5 + i * 13) + "%"; s.style.top = (25 + (i % 3) * 22) + "%";
  s.style.setProperty("--dx", (i % 2 ? -1 : 1) * (120 + i * 30) + "px");
  s.style.setProperty("--dy", -(80 + i * 15) + "px");
  s.style.animationDuration = 9 + i * 2 + "s";
  s.style.animationDelay = -i * 2.3 + "s";
  document.getElementById("garden").appendChild(s);
});

// ---------- The forbidden fruit falls and carries you down to Earth ----------
const earth = document.getElementById("earth");
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const animate = (ms, step) => new Promise((done) => {
  const t0 = performance.now();
  const tick = (now) => { const p = Math.min(1, (now - t0) / ms); step(p); p < 1 ? requestAnimationFrame(tick) : done(); };
  requestAnimationFrame(tick);
});
let busy = false;
golden.addEventListener("click", async () => {
  if (busy) return; busy = true;
  golden.classList.add("falling");
  const end = earth.offsetTop;
  await animate(2000, (p) => {
    const e = ease(p);
    window.scrollTo(0, end * e);
    golden.style.transform = `translate(-50%, ${-50 + e * 140}%) rotate(${-2 + e * 30}deg) scale(${1 - e * 0.4})`;
    golden.style.opacity = 1 - Math.max(0, (p - 0.75) * 4);
  });
  earth.classList.add("shown");
  busy = false;
});
document.getElementById("return").addEventListener("click", async () => {
  if (busy) return; busy = true;
  const start = window.scrollY;
  await animate(1400, (p) => window.scrollTo(0, start * (1 - ease(p))));
  earth.classList.remove("shown");
  golden.classList.remove("falling");
  golden.style.transform = ""; golden.style.opacity = "";
  busy = false;
});
window.scrollTo(0, 0);
window.__collageReady = true;
