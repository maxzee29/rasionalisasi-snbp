/* ui-effects.js: animasi angka, progress bar, shimmer, toast, dan dropdown kustom <ui-select>. */
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let toastTimer;
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

/* Count-up berbasis requestAnimationFrame. format(angka) menentukan teks yang tampil. */
const numberFrames = new WeakMap();
function animateNumber(element, start, end, duration = 600, format = v => String(Math.round(v))) {
  cancelAnimationFrame(numberFrames.get(element));
  element.dataset.n = end;
  if (reducedMotion.matches || start === end || document.hidden) { element.textContent = format(end); return; }
  let t0;
  const tick = now => {
    if (t0 === undefined) t0 = now;
    const p = Math.min(1, (now - t0) / duration);
    element.textContent = format(p === 1 ? end : start + (end - start) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) numberFrames.set(element, requestAnimationFrame(tick));
  };
  element.textContent = format(start);
  numberFrames.set(element, requestAnimationFrame(tick));
}

/* Animasikan dari nilai yang terakhir tampil ke nilai baru. */
function countTo(element, value, format) {
  if (element.dataset.n !== undefined && Number(element.dataset.n) === value) return;
  const first = element.dataset.n === undefined;
  animateNumber(element, first ? value * 0.6 : Number(element.dataset.n), value, first ? 700 : 300, format);
}

/* Isi ulang HTML tetapi biarkan bar bergerak halus dari lebar lama ke lebar baru. */
function setHTMLWithBars(box, html, selector) {
  const old = Array.from(box.querySelectorAll(selector), el => el.style.width);
  box.innerHTML = html;
  const bars = Array.from(box.querySelectorAll(selector));
  const target = bars.map(el => el.style.width);
  bars.forEach((el, i) => el.style.width = old[i] || "0%");
  void box.offsetWidth;
  bars.forEach((el, i) => el.style.width = target[i]);
}

function shimmer(element, duration = 350) {
  element.classList.add("skeleton-shimmer");
  clearTimeout(element._shimmer);
  element._shimmer = setTimeout(() => element.classList.remove("skeleton-shimmer"), duration);
}

/* ---------- Dropdown kustom ----------
   <ui-select id="x" data-options='[["nilai","Label"]]' aria-label="..."></ui-select>
   API meniru kontrol form: .value, event "input"/"change", .options, .setOptions(). */
let ddSeq = 0;
class UISelect extends HTMLElement {
  connectedCallback() {
    if (this._btn) return;
    const id = "dd" + (++ddSeq);
    this._opts = this._opts || JSON.parse(this.dataset.options || "[]");
    if (this._value === undefined) this._value = this.getAttribute("value") ?? (this._opts[0] ? this._opts[0][0] : "");
    this.innerHTML = '<button type="button" class="dd-btn" aria-haspopup="listbox" aria-expanded="false"><span class="dd-text"></span>' +
      '<svg class="icon dd-chevron" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button><div class="dd-menu" role="listbox"></div>';
    this._btn = this.firstChild;
    this._menu = this.lastChild;
    this._menu.id = id;
    this._btn.setAttribute("aria-controls", id);
    this._popover = typeof this._menu.showPopover === "function";
    if (this._popover) this._menu.setAttribute("popover", "manual"); else this._menu.hidden = true;
    this._btn.addEventListener("click", e => { e.preventDefault(); this._open ? this.close() : this.open(); });
    this._menu.addEventListener("click", e => {
      const o = e.target.closest("[data-v]");
      if (o) this._choose(o.dataset.v);
    });
    this.addEventListener("keydown", e => this._key(e));
    this.addEventListener("focusout", e => { if (this._open && e.relatedTarget && !this.contains(e.relatedTarget)) this.close(); });
    this._render();
  }
  get value() { return this._value === undefined ? (this.getAttribute("value") || "") : this._value; }
  set value(v) {
    v = String(v);
    this._value = this.options.some(o => o.value === v) ? v : "";
    this._render();
    this.dispatchEvent(new Event("ui-sync"));
  }
  get options() { return (this._opts || JSON.parse(this.dataset.options || "[]")).map(o => ({ value: String(o[0]), label: String(o[1]) })); }
  setOptions(list, value) {
    this._opts = list;
    this._value = value !== undefined ? String(value) : (list[0] ? String(list[0][0]) : "");
    this._render();
    this.dispatchEvent(new Event("ui-sync"));
  }
  _render() {
    if (!this._btn) return;
    const cur = this.options.find(o => o.value === this._value);
    this._btn.firstChild.textContent = cur ? cur.label : "—";
    const name = this.getAttribute("aria-label");
    if (name) this._btn.setAttribute("aria-label", name + ": " + (cur ? cur.label : "belum dipilih"));
    this._menu.replaceChildren(...this.options.map(o => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "dd-opt"; b.setAttribute("role", "option");
      b.setAttribute("aria-selected", String(o.value === this._value));
      b.dataset.v = o.value; b.textContent = o.label;
      return b;
    }));
  }
  _choose(v) {
    const changed = v !== this._value;
    this.close(true);
    if (!changed) return;
    this.value = v;
    this.dispatchEvent(new Event("input", { bubbles: true }));
    this.dispatchEvent(new Event("change", { bubbles: true }));
  }
  _place() {
    const r = this._btn.getBoundingClientRect(), s = this._menu.style, vh = window.innerHeight, vw = document.documentElement.clientWidth;
    const width = Math.min(Math.max(r.width, 180), vw - 16);
    const below = vh - r.bottom - 12, above = r.top - 12;
    const down = below >= 220 || below >= above;
    s.width = width + "px";
    s.maxHeight = Math.min(300, down ? below : above) + "px";
    s.left = Math.max(8, Math.min(r.left, vw - width - 8)) + "px";
    s.top = down ? r.bottom + 6 + "px" : "auto";
    s.bottom = down ? "auto" : vh - r.top + 6 + "px";
  }
  open() {
    if (this._popover) this._menu.showPopover(); else this._menu.hidden = false;
    this._open = true;
    this._btn.setAttribute("aria-expanded", "true");
    this._place();
    const sel = this._menu.querySelector('[aria-selected="true"]') || this._menu.firstChild;
    if (sel) sel.focus({ preventScroll: true });
    this._outside = e => { if (!this.contains(e.target)) this.close(); };
    this._scroll = e => { if (e.target !== this._menu) this._place(); };
    document.addEventListener("pointerdown", this._outside, true);
    window.addEventListener("scroll", this._scroll, true);
    window.addEventListener("resize", this._scroll);
  }
  close(focus) {
    if (!this._open) return;
    this._open = false;
    if (this._popover) this._menu.hidePopover(); else this._menu.hidden = true;
    this._btn.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", this._outside, true);
    window.removeEventListener("scroll", this._scroll, true);
    window.removeEventListener("resize", this._scroll);
    if (focus) this._btn.focus({ preventScroll: true });
  }
  disconnectedCallback() { this.close(); }
  _key(e) {
    if (!this._open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); this.open(); }
      return;
    }
    const items = Array.from(this._menu.children), i = items.indexOf(document.activeElement);
    const go = j => { e.preventDefault(); items[Math.max(0, Math.min(items.length - 1, j))].focus(); };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); this.close(true); }
    else if (e.key === "Tab") this.close();
  }
}
customElements.define("ui-select", UISelect);

/* ---------- Alur langkah (stepper + tombol lanjut) ----------
   Hanya membaca keadaan yang sudah ditampilkan app.js; tidak mengubah data. */
addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const stepper = $("stepper");
  if (!stepper) return;
  const goTab = tab => document.querySelector(`.bottom-nav [data-tab="${tab}"]`).click();
  const reveal = el => setTimeout(() => el.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" }), 80);
  const STEPS = {
    profil: { title: "Lengkapi data diri", done: () => { const p = window.snbpProfile.get(); return !!(p.name && p.school); },
      go: () => { $("profileBtn").click(); /* app.js menutup <details> ini tiap dialog dibuka, jadi buka sesudahnya */
        setTimeout(() => { const d = document.querySelector("#profileDlg details"); d.open = true; d.scrollIntoView({ block: "start" }); }, 30); } },
    rapor: { title: "Isi nilai rapor Sem 1–5", done: () => $("demoBadge").hidden,
      // belum diisi: langsung ke halaman input per semester
      go: () => { goTab("tabel"); if (!STEPS.rapor.done()) $("raporWizardBtn").click(); } },
    prodi: { title: "Pilih prodi tujuan", done: () => $("targetEmpty").hidden,
      go: () => { goTab("home"); const d = document.querySelector("#tab-home details.fold"); d.open = true; reveal(d.closest(".card")); } },
    tka: { title: "Lengkapi 5 nilai TKA", done: () => $("tkaStatus").textContent.startsWith("5/"),
      go: () => { goTab("tabel"); if ($("raporMainContent").hidden) $("raporPickTka").click(); reveal($("tkaCard")); } },
    hasil: { title: "Lihat ringkasan hasilmu", done: () => false, go: () => goTab("bk") }
  };
  const keys = Object.keys(STEPS);
  let next = keys[0];
  function sync() {
    const done = keys.map(k => STEPS[k].done());
    const i = done.indexOf(false);
    next = keys[i];
    stepper.querySelectorAll("button").forEach((b, n) => {
      b.classList.toggle("done", done[n]);
      b.classList.toggle("current", n === i);
      if (n === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.setAttribute("aria-label", `Langkah ${n + 1}: ${b.lastChild.textContent}${done[n] ? " (selesai)" : ""}`);
    });
    $("flowCount").textContent = `Langkah ${i + 1} dari ${keys.length}`;
    $("flowTitle").textContent = STEPS[next].title;
    $("flowNext").hidden = next === "hasil" && $("tab-bk").classList.contains("active");
  }
  stepper.addEventListener("click", e => { const b = e.target.closest("[data-step]"); if (b) STEPS[b.dataset.step].go(); });
  $("flowBtn").addEventListener("click", () => STEPS[next].go());
  let timer;
  const later = () => { clearTimeout(timer); timer = setTimeout(sync, 60); };
  ["click", "input", "change", "close"].forEach(t => document.addEventListener(t, later, true));
  sync();
});

/* ---------- Menu header & breadcrumb ---------- */
addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector(".top-header"), btn = document.getElementById("menuBtn");
  if (!btn) return;
  const $ = id => document.getElementById(id);
  const set = open => { header.classList.toggle("menu-open", open); btn.setAttribute("aria-expanded", String(open)); };
  const goHome = () => document.querySelector('.bottom-nav [data-tab="home"]').click();
  btn.addEventListener("click", () => set(!header.classList.contains("menu-open")));
  // tema dan warna membiarkan menu tetap terbuka; pindah halaman menutupnya
  document.addEventListener("click", e => {
    if (e.target.closest("#menuBtn")) return;
    if (!e.target.closest("#siteMenu") || e.target.closest(".nav-item, #profileBtn, #printBtn")) set(false);
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && header.classList.contains("menu-open")) { set(false); btn.focus(); } });
  $("brandLink").addEventListener("click", e => { e.preventDefault(); goHome(); });
  $("crumbHome").addEventListener("click", goHome);
  const crumb = () => {
    const tab = document.querySelector(".bottom-nav .active");
    $("crumbNow").textContent = !tab || tab.dataset.tab === "home" ? "Rasionalisasi SNBP" : tab.textContent.trim();
  };
  new MutationObserver(crumb).observe($("siteNav"), { subtree: true, attributes: true, attributeFilter: ["class"] });
});
