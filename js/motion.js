/* motion.js: riak saat disentuh dan kartu yang muncul saat digulir. Dimuat paling akhir. */
(function () {
"use strict";
if (reducedMotion.matches) return;

const PRESS = ".btn,.wz-btn,.wz-card,.wz-radio,.rapor-choice,.nav-item,.quick-bar button,.rw-sems button,.icon-btn,.menu-btn,.cp-trigger,.cp-opt,.target-pill,.tka-src button,.sh-chip,.sh-main,.sh-alt,.sh-wa";
document.addEventListener("pointerdown", e => {
  const el = e.target.closest(PRESS);
  if (!el || el.disabled || e.button > 0) return;
  const r = el.getBoundingClientRect(), css = getComputedStyle(el);
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const size = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
  const box = document.createElement("span"), dot = document.createElement("i");
  box.className = "mv-ripple no-print";
  box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${css.borderRadius};color:${css.color}`;
  dot.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
  box.append(dot);
  (el.closest("dialog") || document.body).append(box);  // dialog ada di lapisan teratas
  const remove = () => box.remove();
  dot.addEventListener("animationend", remove);
  setTimeout(remove, 800);
  // menggulir bukan menekan
  window.addEventListener("pointercancel", remove, { once: true });
  window.addEventListener("scroll", remove, { once: true, passive: true, capture: true });
}, { passive: true });

if (!("IntersectionObserver" in window)) return;
const io = new IntersectionObserver(entries => {
  entries.filter(x => x.isIntersecting).forEach((x, i) => {
    const el = x.target;
    io.unobserve(el);
    el.style.setProperty("--rv-d", Math.min(i, 5) * 70 + "ms");
    el.classList.add("rv-in");
    el.addEventListener("animationend", function done(e) {
      if (e.target !== el) return;
      el.removeEventListener("animationend", done);
      el.classList.remove("rv", "rv-in");
    });
  });
});
document.querySelectorAll(".tab-panel .card, .tab-panel .bento-card, .tab-panel .hero-card").forEach(el => {
  if (el.closest("#raporResult, #raporWizard") || el.parentElement.closest(".card, .bento-card, .hero-card")) return;
  el.classList.add("rv");
  io.observe(el);
});
})();
