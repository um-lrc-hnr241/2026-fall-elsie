// Team Elsie's seminar room: six chairs around the table, each with a little profile.
// Names, roles and majors come from earth/people.js, so edit them there.
(() => {
  const P = window.PEOPLE || [];
  const initials = (n) => n.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const seat = (p, i) => {
    const a = document.createElement("a");
    a.className = `seat p-${i + 1}`;
    a.href = p.page;
    a.setAttribute("aria-label", `${p.name}, ${p.role}. Open profile`);
    const photo = p.photo ? ` style="background-image:url('earth/${p.photo}')"` : "";
    a.innerHTML = `
      <div class="profile">
        <div class="avatar"${photo}>${p.photo ? "" : initials(p.name)}</div>
        <h2>${p.name}</h2>
        <p class="r">${p.role || ""}</p>
        ${p.major ? `<p class="mj">${p.major}</p>` : ""}
      </div>
      <div class="chair" aria-hidden="true"><span class="chair-back"></span><span class="chair-seat"></span><span class="chair-legs"><i></i><i></i></span><div class="chair-shadow"></div></div>`;
    return a;
  };
  const back = document.getElementById("back"), front = document.getElementById("front");
  P.forEach((p, i) => (i < 3 ? back : front).appendChild(seat(p, i)));

  // the wall clock keeps real time
  const clock = document.querySelector(".clock");
  const tick = () => {
    const d = new Date(), m = d.getMinutes(), h = (d.getHours() % 12) + m / 60;
    clock.style.setProperty("--h", h * 30 + "deg");
    clock.style.setProperty("--m", m * 6 + "deg");
  };
  tick(); setInterval(tick, 30000);
})();

// whiteboard: draws one philosopher at a time and moves on by itself (pauses while hovered)
(() => {
  const slides = [...document.querySelectorAll(".wb-slide")], dots = [...document.querySelectorAll(".wb-dots button")];
  if (!slides.length) return;
  let i = 0, paused = false;
  const show = (n) => {
    slides[i].classList.remove("on"); dots[i].removeAttribute("aria-selected");
    i = (n + slides.length) % slides.length;
    void slides[i].getBoundingClientRect(); // restart the drawing animation
    slides[i].classList.add("on"); dots[i].setAttribute("aria-selected", "true");
  };
  dots.forEach((d, n) => d.addEventListener("click", () => show(n)));
  const board = document.querySelector(".whiteboard");
  board.addEventListener("mouseenter", () => (paused = true));
  board.addEventListener("mouseleave", () => (paused = false));
  setInterval(() => { if (!paused && !document.hidden) show(i + 1); }, 6000);
})();
