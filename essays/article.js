// Reading progress bar and estimated reading time for article pages.
(() => {
  const bar = document.createElement("div");
  bar.className = "progress"; bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  const update = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
  };
  addEventListener("scroll", update, { passive: true }); addEventListener("resize", update); update();
  const out = document.querySelector("[data-reading-time]"), prose = document.querySelector(".prose");
  if (out && prose) {
    const words = prose.innerText.trim().split(/\s+/).length;
    out.textContent = words < 120 ? "Coming soon" : Math.max(1, Math.round(words / 230)) + " min read";
  }
})();
