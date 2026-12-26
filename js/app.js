/* app.js: state, localStorage, intro, kalkulasi SNBP/TKA, CSV, dan fitur interaktif */
if(/^https?:/.test(location.protocol)){const l=document.getElementById("mf"),m=JSON.parse(decodeURIComponent(l.href.split(",")[1]));m.start_url=location.href.split("#")[0];l.href="data:application/manifest+json,"+encodeURIComponent(JSON.stringify(m))}

function paintLogo(box, key, text) {
  const label = key === "P" ? "PLB" : key === "I" ? "ITB" : key === "POLMAN" ? "PLM" : (key || text);
  const initial = () => {
    const el = document.createElement("span");
    el.className = "logo-initial" + (String(label).length > 3 ? " long" : "");
    el.textContent = label;
    box.classList.add("is-mono");
    delete box.dataset.logoUrl;
    box.replaceChildren(el);
  };
  // Gambar baru dipasang setelah berhasil dimuat, jadi ikon rusak tidak pernah tampil
  // Inisial tetap tampil sampai gambar berhasil dimuat, jadi ikon rusak tidak pernah terlihat
  const load = () => {
    const url = LOGO_PATHS[key];
    if (!url) return;
    const img = document.createElement("img");
    img.alt = CAMPUS_LOGO_ALT[key] || "Logo kampus";
    img.loading = "lazy";
    img.decoding = "async";
    img.className = "logo-pending";
    img.onload = () => {
      if (box.dataset.logoKey !== key) return;
      img.className = "";
      box.dataset.logoUrl = url;
      box.classList.remove("is-mono");
      box.replaceChildren(img);
    };
    img.onerror = () => img.remove();
    box.appendChild(img);
    img.src = url;
  };
  if (box.dataset.logoKey === key && box.querySelector("img")) return;
  box.dataset.logoKey = key;
  initial();
  load();
}

// Safe storage (Chrome can block localStorage on file://)
const _mem = {};
const store = {
  ok: false,
  get(k) { try { const v = window.localStorage.getItem(k); return v !== null ? v : (k in _mem ? _mem[k] : null); } catch (e) { return k in _mem ? _mem[k] : null; } },
  set(k, v) { try { window.localStorage.setItem(k, v); delete _mem[k]; } catch (e) { _mem[k] = String(v); } },
  remove(k) { delete _mem[k]; try { window.localStorage.removeItem(k); } catch (e) {} },
  keys() {
    const out = Object.keys(_mem);
    try { for (let i = 0; i < window.localStorage.length; i++) { const k = window.localStorage.key(i); if (k && k.indexOf("snbp_") === 0 && out.indexOf(k) < 0) out.push(k); } } catch (e) {}
    return out.filter(k => k.indexOf("snbp_") === 0);
  }
};
try { window.localStorage.setItem("snbp__t", "1"); window.localStorage.removeItem("snbp__t"); store.ok = true; } catch (e) {}
function loadJSON(k, fallback) {
  try { const v = store.get(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}

function applyLogos() {
  document.querySelectorAll("[data-logo]").forEach(box => paintLogo(box, box.dataset.logo, box.dataset.logo === "P" ? "PLB" : "ITB"));
}
applyLogos();
// DATA CONTOH (generik). [nama, selisih dari rata-rata contoh, semester yang ditempuh, pendukung]
const DEFAULT_SUBJECTS = [
  ["PAI", 2], ["PKN", 1], ["B. Indonesia", 1], ["B. Inggris", 0], ["B. Sunda", 1],
  ["Matematika (Umum)", -1], ["Matematika Lanjut", 0, "00111", true], ["Biologi", 0], ["Fisika", -1, "11111", true],
  ["Kimia", -1], ["Geografi", 0, "11000"], ["Sejarah", 1], ["Sosiologi", 0, "11000"], ["Ekonomi", -1, "11000"],
  ["PJOK", 2], ["Seni Budaya", 1], ["Prakarya", 1, "00111"], ["Informatika", 0, "11000"]
].map(([name, off, mask = "11111", support = false]) => ({
  name, support, mask, s: [85, 86, 87, 88, 89].map((b, i) => mask[i] === "1" ? b + off : null)
}));

const CHECKLIST_ITEMS = [
  { id: "chk1", title: "Pastikan peringkat eligible di sekolahmu", desc: "Cek apakah rata-rata rapormu berada di jajaran atas angkatan." },
  { id: "chk2", title: "Cek persebaran pilihan teman satu angkatan", desc: "Tanyakan ke Guru BK apakah ada siswa di atasmu yang memilih prodi yang sama." },
  { id: "chk3", title: "Konfirmasi daya tampung & peminat terbaru", desc: "Bandingkan keketatan terbaru Pilihan 1 dan Pilihan 2 di sumber resmi." },
  { id: "chk4", title: "Siapkan strategi cadangan UTBK/SNBT", desc: "Jadikan persiapan UTBK/SNBT sebagai jaring pengaman utama." }
];

const copyDemo = () => JSON.parse(JSON.stringify(DEFAULT_SUBJECTS));
// Bersihkan data tersimpan/impor: hanya nama mapel yang dikenal dan angka 0-100
const cleanName = t => String(t || "").replace(/[<>&"'`]/g, "").trim().slice(0, 40);
function customSubject(name) {
  return { name, support: false, mask: "11111", s: [null, null, null, null, null], custom: true };
}
// kembalikan pesan galat, atau "" kalau mapel berhasil ditambahkan
function addSubject(raw) {
  const name = cleanName(raw);
  if (!name) return "Tulis nama mata pelajarannya.";
  if (subjects.some(x => x.name.toLowerCase() === name.toLowerCase())) return "Mata pelajaran itu sudah ada.";
  subjects.push(customSubject(name));
  return "";
}
function cleanSubjects(saved) {
  const extra = (Array.isArray(saved) ? saved : []).filter(x => x && x.custom && cleanName(x.name)).map(x => {
    const d = customSubject(cleanName(x.name));
    d.s = d.s.map((_, i) => { const v = Array.isArray(x.s) ? x.s[i] : null; return v === null || v === undefined || v === "" || isNaN(v) ? null : Math.min(100, Math.max(0, Number(v))); });
    if (/^[01]{5}$/.test(x.mask)) d.mask = x.mask;
    return d;
  });
  return copyDemo().map(d => {
    const hit = Array.isArray(saved) && saved.find(x => x && x.name === d.name);
    d.s = [0, 1, 2, 3, 4].map(i => {
      const v = hit && Array.isArray(hit.s) ? hit.s[i] : null;
      return v === null || v === undefined || v === "" || isNaN(v) ? null : Math.min(100, Math.max(0, Number(v)));
    });
    if (hit && /^[01]{5}$/.test(hit.mask)) d.mask = hit.mask;
    return d;
  }).concat(extra);
}
const savedSubjects = loadJSON("snbp_subjects_v9", null);
let isEdited = store.get("snbp_edited_v9") === "true" && Array.isArray(savedSubjects);  // false = data contoh
let subjects = isEdited ? cleanSubjects(savedSubjects) : copyDemo();
let isQuick = isEdited && store.get("snbp_quick_v19") === "true";
function saveSubjects(quick) {
  isEdited = true; isQuick = !!quick;
  store.set("snbp_subjects_v9", JSON.stringify(subjects));
  store.set("snbp_edited_v9", "true");
  store.set("snbp_quick_v19", String(isQuick));
}
let editMode = false;

const fmt = v => v.toFixed(2).replace(".", ",");
const fmtOr = v => v > 0 ? fmt(v) : "–";

// Accent Theme Color Picker
const ACCENT_STORAGE_KEY = "snbp_accent_v1";
const DEFAULT_ACCENT = "#2d5a2e";
const ACCENT_PRESETS = [
  { name: "Pink", hex: "#e11d74" },
  { name: "Deep Slate Blue", hex: "#1e40af" },
  { name: "Forest Green", hex: "#2d5a2e" },
  { name: "Deep Teal", hex: "#0f766e" },
  { name: "Burgundy / Maroon", hex: "#881337" },
  { name: "Warm Amber / Bronze", hex: "#b45309" }
];
const CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

function isValidHex(h) { return typeof h === "string" && /^#[0-9a-fA-F]{6}$/.test(h.trim()); }
function normHex(h) { return isValidHex(h) ? h.trim().toLowerCase() : DEFAULT_ACCENT; }
function hexToRgb(h) {
  const clean = normHex(h).slice(1);
  return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
}
function rgbToHex(r, g, b) {
  const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
  return "#" + [r, g, b].map(v => clamp(v).toString(16).padStart(2, "0")).join("");
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
function relLuminance(hex) {
  const ch = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
function contrastRatio(c1, c2) {
  const l1 = relLuminance(c1), l2 = relLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function blendHex(fg, bg, alpha) {
  const [fr, fg_, fb] = hexToRgb(fg);
  const [br, bg_, bb] = hexToRgb(bg);
  return rgbToHex(fr * alpha + br * (1 - alpha), fg_ * alpha + bg_ * (1 - alpha), fb * alpha + bb * (1 - alpha));
}
function ensureDarkForWhite(h, s, startL, minRatio) {
  let l = startL;
  let c = rgbToHex(...hslToRgb(h, s, l));
  while (l > 8 && contrastRatio(c, "#ffffff") < minRatio) {
    l -= 2;
    c = rgbToHex(...hslToRgb(h, s, l));
  }
  return [c, l];
}
function computeAccentPalette(hex, isDark) {
  const base = normHex(hex);
  const [r, g, b] = hexToRgb(base);
  const [h, s, l] = rgbToHsl(r, g, b);
  const boostS = s > 6 ? Math.min(100, s + 4) : s;
  let primary, dark, light, muted, softRgb, softA, hero1, hero2, rasio1, rasio2, primaryFg, stickyBg, spark, sparkDot;

  if (!isDark) {
    if (base === "#2d5a2e") {
      primary = "#2d5a2e"; dark = "#1d3f1e"; light = "#437c45"; muted = "#84b086";
      softRgb = [45, 90, 46]; softA = 0.11;
      hero1 = "#2f5e31"; hero2 = "#1c3d1e";
      rasio1 = "#2d5a2e"; rasio2 = "#1d3f1e";
      spark = "#86efac"; sparkDot = "#bbf7d0";
    } else {
      let pL;
      [primary, pL] = ensureDarkForWhite(h, s, Math.max(18, Math.min(46, l)), 4.6);
      dark = rgbToHex(...hslToRgb(h, boostS, Math.max(10, pL - 10)));
      light = rgbToHex(...hslToRgb(h, s > 6 ? Math.max(12, s - 4) : s, Math.min(60, pL + 12)));
      muted = rgbToHex(...hslToRgb(h, s > 6 ? Math.max(12, s * 0.55) : s, Math.min(72, pL + 30)));
      softRgb = hexToRgb(primary); softA = 0.11;
      let hL1;
      [hero1, hL1] = ensureDarkForWhite(h, Math.min(100, s), Math.max(18, Math.min(40, l)), 4.8);
      hero2 = rgbToHex(...hslToRgb(h, boostS, Math.max(10, hL1 - 12)));
      rasio1 = hero1; rasio2 = hero2;
      spark = rgbToHex(...hslToRgb(h, s > 6 ? Math.min(82, Math.max(35, s)) : s, 80));
      sparkDot = rgbToHex(...hslToRgb(h, s > 6 ? Math.min(88, Math.max(40, s)) : s, 88));
    }
    primaryFg = contrastRatio("#ffffff", primary) >= contrastRatio("#112214", primary) ? "#ffffff" : "#112214";
    stickyBg = blendHex(rgbToHex(...softRgb), "#ffffff", softA);
  } else {
    if (base === "#2d5a2e") {
      primary = "#3f8241"; dark = "#1e4220"; light = "#5ea860"; muted = "#4b754d";
      softRgb = [94, 168, 96]; softA = 0.16;
      hero1 = "#2b542c"; hero2 = "#162e17";
      rasio1 = "#29522b"; rasio2 = "#152b17";
      spark = "#86efac"; sparkDot = "#bbf7d0";
    } else {
      const pS = s > 5 ? Math.min(68, Math.max(24, s)) : s;
      let pL = Math.max(48, Math.min(62, l < 45 ? l + 22 : l));
      primary = rgbToHex(...hslToRgb(h, pS, pL));
      while (pL < 82 && contrastRatio(primary, "#152118") < 4.5) {
        pL += 2;
        primary = rgbToHex(...hslToRgb(h, pS, pL));
      }
      dark = rgbToHex(...hslToRgb(h, s > 6 ? Math.min(92, s + 4) : s, Math.max(12, Math.min(26, l - 8))));
      light = rgbToHex(...hslToRgb(h, s > 5 ? Math.min(76, pS + 4) : s, Math.min(80, pL + 10)));
      muted = rgbToHex(...hslToRgb(h, s > 6 ? Math.max(12, pS * 0.5) : s, 42));
      softRgb = hexToRgb(light); softA = 0.18;
      let hL1;
      [hero1, hL1] = ensureDarkForWhite(h, Math.min(90, s), Math.max(18, Math.min(32, l)), 5.2);
      hero2 = rgbToHex(...hslToRgb(h, s > 6 ? Math.min(95, s + 4) : s, Math.max(10, hL1 - 10)));
      rasio1 = hero1; rasio2 = hero2;
      spark = rgbToHex(...hslToRgb(h, s > 6 ? Math.min(82, Math.max(35, s)) : s, 80));
      sparkDot = rgbToHex(...hslToRgb(h, s > 6 ? Math.min(88, Math.max(40, s)) : s, 88));
    }
    primaryFg = contrastRatio("#ffffff", primary) >= contrastRatio("#0c140e", primary) ? "#ffffff" : "#0c140e";
    stickyBg = blendHex(rgbToHex(...softRgb), "#152118", softA);
  }
  return {
    primary, dark, light, muted,
    soft: `rgba(${softRgb[0]}, ${softRgb[1]}, ${softRgb[2]}, ${softA})`,
    heroGradient: `linear-gradient(140deg, ${hero1} 0%, ${hero2} 100%)`,
    rasioGradient: `linear-gradient(145deg, ${rasio1} 0%, ${rasio2} 100%)`,
    metaTheme: hero2, primaryFg, stickyBg, spark, sparkDot
  };
}

let currentAccent = normHex(store.get(ACCENT_STORAGE_KEY));
const accentBtn = document.getElementById("accentBtn");
const accentPopover = document.getElementById("accentPopover");
const accentPresetsEl = document.getElementById("accentPresets");
const accentColorInput = document.getElementById("accentColorInput");
const accentHexLabel = document.getElementById("accentHexLabel");
const accentActiveName = document.getElementById("accentActiveName");
const accentResetBtn = document.getElementById("accentResetBtn");
const accentCloseBtn = document.getElementById("accentCloseBtn");

if (accentPresetsEl) {
  accentPresetsEl.innerHTML = ACCENT_PRESETS.map(p =>
    `<button type="button" class="accent-swatch" data-color="${p.hex}" style="background:${p.hex};" title="${p.name} (${p.hex.toUpperCase()})" aria-label="${p.name}">${CHECK_SVG}</button>`
  ).join("");
}

function syncAccentUI(hex) {
  const norm = normHex(hex);
  const preset = ACCENT_PRESETS.find(p => p.hex.toLowerCase() === norm);
  if (accentColorInput && accentColorInput.value.toLowerCase() !== norm) accentColorInput.value = norm;
  if (accentHexLabel) accentHexLabel.textContent = norm.toUpperCase();
  if (accentActiveName) accentActiveName.textContent = preset ? preset.name : "Warna kustom";
  if (accentPresetsEl) {
    accentPresetsEl.querySelectorAll(".accent-swatch").forEach(btn => {
      const isActive = btn.dataset.color.toLowerCase() === norm;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }
}

function applyAccent(hex, shouldSave = true) {
  currentAccent = normHex(hex);
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const pal = computeAccentPalette(currentAccent, isDark);
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--primary", pal.primary);
  rootStyle.setProperty("--primary-dark", pal.dark);
  rootStyle.setProperty("--primary-light", pal.light);
  rootStyle.setProperty("--primary-soft", pal.soft);
  rootStyle.setProperty("--primary-muted", pal.muted);
  rootStyle.setProperty("--primary-fg", pal.primaryFg);
  rootStyle.setProperty("--hero-gradient", pal.heroGradient);
  rootStyle.setProperty("--rasio-gradient", pal.rasioGradient);
  rootStyle.setProperty("--hero-spark", pal.spark);
  rootStyle.setProperty("--hero-spark-dot", pal.sparkDot);
  rootStyle.setProperty("--support-sticky-bg", pal.stickyBg);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", pal.metaTheme);
  if (shouldSave) store.set(ACCENT_STORAGE_KEY, currentAccent);
  syncAccentUI(currentAccent);
}

function setAccentPopover(open) {
  if (!accentPopover || !accentBtn) return;
  accentPopover.hidden = !open;
  accentBtn.setAttribute("aria-expanded", String(open));
}

if (accentBtn && accentPopover) {
  accentBtn.addEventListener("click", e => {
    e.stopPropagation();
    setAccentPopover(accentPopover.hidden);
  });
  accentPopover.addEventListener("click", e => e.stopPropagation());
  if (accentCloseBtn) accentCloseBtn.addEventListener("click", () => setAccentPopover(false));
  document.addEventListener("click", () => { if (!accentPopover.hidden) setAccentPopover(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !accentPopover.hidden) setAccentPopover(false); });
}
if (accentPresetsEl) {
  accentPresetsEl.addEventListener("click", e => {
    const sw = e.target.closest(".accent-swatch");
    if (!sw) return;
    applyAccent(sw.dataset.color, true);
    renderCharts();
  });
}
if (accentColorInput) {
  const onPickColor = e => {
    applyAccent(e.target.value, true);
    renderCharts();
  };
  accentColorInput.addEventListener("input", onPickColor);
  accentColorInput.addEventListener("change", onPickColor);
}
if (accentResetBtn) {
  accentResetBtn.addEventListener("click", () => {
    applyAccent(DEFAULT_ACCENT, true);
    renderCharts();
  });
}

// Theme toggle
const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");
const sunSVG = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
const moonSVG = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';

function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  store.set("snbp_theme_v5", t);
  themeIcon.innerHTML = t === "dark" ? sunSVG : moonSVG;
  applyAccent(currentAccent, false);
  renderCharts();
}
applyTheme(store.get("snbp_theme_v5") || "light");
themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
});

function switchTab(target) {
  if (window.snbpRaporIntro) window.snbpRaporIntro[target === "tabel" ? "refresh" : "leave"]();
  document.querySelectorAll(".bottom-nav button").forEach(b => b.classList.toggle("active", b.dataset.tab === target));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === "tab-" + target));
  document.querySelectorAll(".quick-bar button").forEach(b => b.classList.remove("active"));
  if (target === "home") {
    ["heroOverall", "rasioPctVal"].forEach(id => {
      const el = document.getElementById(id), n = Number(el.dataset.n);
      if (n) animateNumber(el, n * 0.6, n, 700, id === "heroOverall" ? fmtOr : v => Math.round(v) + "%");
    });
  }
  window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
}

document.querySelectorAll(".bottom-nav button").forEach(btn => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});
document.getElementById("goStrategiCard").addEventListener("click", () => switchTab("strategi"));

function calcSubjectAvg(subj) {
  const vals = subj.s.filter(v => v !== null && !isNaN(v));
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

function getSemAverages() {
  return [0, 1, 2, 3, 4].map(i => {
    const vals = subjects.map(sub => sub.s[i]).filter(v => v !== null && !isNaN(v));
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  });
}

function getOverallAverage(semAvgs) {
  const valid = semAvgs.filter(v => v > 0);
  return valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : 0;
}

function renderDataState(semAvgs) {
  const f = semAvgs.map((v, i) => ({ v, i })).filter(x => x.v > 0);
  const diffs = f.slice(1).map((x, k) => x.v - f[k].v);
  const total = f.length > 1 ? f[f.length - 1].v - f[0].v : 0;
  document.getElementById("trendTitle").textContent =
    f.length < 2 ? "Isi minimal 2 semester untuk melihat tren" :
    diffs.every(d => d > 0) ? "Tren naik konsisten tiap semester" :
    total > 0 ? "Tren nilai naik" : total < 0 ? "Tren nilai menurun" : "Nilai relatif stabil";
  document.getElementById("trendSub").innerHTML = diffs.length
    ? `<span class="chg-title">Perubahan per semester</span><span class="chg-grid">` + diffs.map((d, k) => {
      const c = d > 0 ? "up" : d < 0 ? "down" : "flat";
      return `<span class="chg ${c}"><small>S${f[k].i + 1} → S${f[k + 1].i + 1}</small><b>${d > 0 ? "▲ +" : d < 0 ? "▼ " : ""}${fmt(d)}</b></span>`;
    }).join("") + `</span>`
    : "Belum cukup data untuk melihat perubahan";
  document.getElementById("demoBadge").hidden = isEdited;
  const banner = document.getElementById("dataBanner");
  banner.hidden = isEdited && !isQuick;
  document.getElementById("dataBannerText").textContent = !isEdited
    ? "Kamu sedang melihat Data Contoh, bukan nilaimu."
    : "Nilai per mapel diperkirakan dari rata-rata semester. Koreksi agar hasil lebih akurat.";
  document.getElementById("dataBannerBtn").textContent = isEdited ? "Koreksi" : "Isi nilaiku";
}

function renderHeroSparkline(semAvgs) {
  const W = 128, H = 62, padX = 10, padT = 10, padB = 16;
  const have = semAvgs.filter(v => v > 0);
  const minV = Math.min(...have) - 1.2;
  const maxV = Math.max(...have) + 1.2;
  const getX = i => padX + (i / (semAvgs.length - 1)) * (W - padX * 2);
  const getY = v => padT + (1 - (v - minV) / (maxV - minV)) * (H - padT - padB);
  const pts = semAvgs.map((v, i) => v > 0 ? { x: getX(i), y: getY(v), lbl: "S" + (i + 1) } : null).filter(Boolean);
  if (!pts.length) { document.getElementById("heroSparkline").innerHTML = ""; return; }
  const d = pts.map((p, i) => (i === 0 ? "M" : "L") + `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${d} L${pts[pts.length - 1].x.toFixed(1)},${H - padB} L${pts[0].x.toFixed(1)},${H - padB} Z`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <path d="${area}" fill="var(--hero-spark)" fill-opacity="0.22"/>
    <path d="${d}" fill="none" stroke="var(--hero-spark)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="var(--hero-spark-dot)"/><text x="${p.x.toFixed(1)}" y="${H - 3}" fill="rgba(255,255,255,0.72)" font-size="8.5" text-anchor="middle">${p.lbl}</text>`).join("")}
  </svg>`;
  document.getElementById("heroSparkline").innerHTML = svg;
}

// Batang mini S1–S5 di kartu Home; tinggi relatif terhadap nilai kartu itu sendiri
function miniBars(id, data) {
  const card = document.getElementById(id).parentElement;
  let el = card.querySelector(".mini-bars");
  if (!el) { el = document.createElement("div"); el.className = "mini-bars"; el.setAttribute("aria-hidden", "true"); card.appendChild(el); }
  const has = v => v !== null && v !== undefined && v > 0;
  const min = Math.min(...data.filter(has));
  const max = Math.max(...data.filter(has));
  el.innerHTML = [0, 1, 2, 3, 4].map(i => `<span><i class="${has(data[i]) ? "" : "empty"}" style="height:${has(data[i]) ? 7 + (max > min ? (data[i] - min) / (max - min) : 1) * 21 : 4}px"></i>S${i + 1}</span>`).join("");
}
function updateKPIs() {
  const semAvgs = getSemAverages();
  const overall = getOverallAverage(semAvgs);
  const matlan = calcSubjectAvg(subjects.find(x => x.name === "Matematika Lanjut"));
  const fisika = calcSubjectAvg(subjects.find(x => x.name === "Fisika"));
  const have = semAvgs.map((v, i) => ({ v, n: i + 1 })).filter(x => x.v > 0);
  const last = have[have.length - 1], prev = have[have.length - 2];
  const gain = prev ? last.v - have[0].v : 0;

  countTo(document.getElementById("heroOverall"), overall, fmtOr);
  document.getElementById("heroTrendPill").textContent = prev
    ? `${gain >= 0 ? "▲ +" : "▼ "}${fmt(gain)} poin sejak S${have[0].n}` : "Tren belum tersedia";
  countTo(document.getElementById("bentoSem5"), semAvgs[4], fmtOr);
  miniBars("bentoSem5", semAvgs);
  const d5 = semAvgs[4] - semAvgs[3];
  document.getElementById("bentoSem5Diff").textContent = semAvgs[4] > 0 && semAvgs[3] > 0 ? `${d5 >= 0 ? "+" : ""}${fmt(d5)} dari Sem 4` : "Belum lengkap";
  const sups = activeSup();
  [["bentoMatlan", 0], ["bentoFisika", 1]].forEach(([id, i]) => {
    const val = document.getElementById(id), box = val.parentElement, name = sups[i];
    box.querySelector(".bento-label").textContent = name || "Pendukung ke-2";
    countTo(val, name ? calcSubjectAvg(subjects.find(x => x.name === name)) : 0, fmtOr);
    miniBars(id, name ? subjects.find(x => x.name === name).s : []);
    box.querySelector(".bento-meta").textContent = !name ? "Belum dipilih" : i ? "Mapel Pendukung" : "Pendukung Utama";
  });

  semAvgs.forEach((v, i) => {
    document.getElementById("footSem" + (i + 1)).textContent = fmtOr(v);
  });
  document.getElementById("footOverall").textContent = fmtOr(overall);
  renderHeroSparkline(semAvgs);
  renderDataState(semAvgs);
}

// Render Table
// Mapel pendukung mengikuti prodi aktif (sebelum modul prodi siap: bawaan data)
function activeSup() { return window.getSup ? window.getSup() : subjects.filter(s => s.support).map(s => s.name); }
function renderTable() {
  const sups = activeSup();
  const tbody = document.getElementById("raporBody");
  const q = document.getElementById("searchInput").value.toLowerCase();
  const filter = document.getElementById("filterSelect").value;
  tbody.innerHTML = "";

  subjects.forEach((sub, rIdx) => {
    const avg = calcSubjectAvg(sub);
    if (q && !sub.name.toLowerCase().includes(q)) return;
    const isSup = sups.includes(sub.name);
    if (filter === "support" && !isSup) return;
    if (filter === "above90" && avg < 90) return;

    const tr = document.createElement("tr");
    if (isSup) tr.classList.add("support-row");

    let html = `<td><div class="mapel-cell"><span class="mapel-name">${sub.name}</span><button type="button" class="sup-toggle" data-sup="${sub.name}" aria-pressed="${isSup}" aria-label="Mapel pendukung: ${sub.name}">${isSup ? "★ Pendukung" : "☆ Jadikan"}</button></div></td>`;
    sub.s.forEach((val, cIdx) => {
      if (editMode) {
        html += `<td><input class="score-input" type="number" inputmode="decimal" min="0" max="100" aria-label="${sub.name} semester ${cIdx + 1}" data-row="${rIdx}" data-col="${cIdx}" value="${val !== null ? val : ''}" placeholder="-"></td>`;
      } else {
        const cls = val === null ? "" : val > 95 ? "score-high" : val < 85 ? "score-low" : "";
        html += `<td class="${cls}">${val !== null ? val : "-"}</td>`;
      }
    });
    const avgCls = Math.round(avg * 100) / 100 > 95 ? "score-high" : avg > 0 && avg < 85 ? "score-low" : "";
    html += `<td class="${avgCls}"><strong>${fmtOr(avg)}</strong></td>`;
    tr.innerHTML = html;
    tbody.appendChild(tr);
  });

  if (!tbody.children.length) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="7"><div class="empty-state"><strong>Tidak ada mapel yang cocok</strong><span>Ubah kata pencarian atau filter.</span><button type="button" class="btn btn-primary" data-reset-filter>Reset Filter</button></div></td></tr>';
  }

  if (editMode) {
    tbody.querySelectorAll(".score-input").forEach(inp => {
      inp.addEventListener("input", e => {
        const r = Number(e.target.dataset.row);
        const c = Number(e.target.dataset.col);
        const raw = e.target.value.trim();
        subjects[r].s[c] = raw === "" ? null : Math.min(100, Math.max(0, Number(raw)));
        saveSubjects(false);
        updateKPIs();

        const avgCell = e.target.closest("tr").lastElementChild;
        const newAvg = calcSubjectAvg(subjects[r]);
        avgCell.innerHTML = `<strong>${fmtOr(newAvg)}</strong>`;
        avgCell.className = Math.round(newAvg * 100) / 100 > 95 ? "score-high" : newAvg > 0 && newAvg < 85 ? "score-low" : "";
        renderCharts();
      });
    });
  }
}

document.getElementById("raporBody").addEventListener("click", e => {
  const b = e.target.closest(".sup-toggle");
  if (b && window.toggleSup) window.toggleSup(b.dataset.sup);
});
document.getElementById("searchInput").addEventListener("input", renderTable);
document.getElementById("raporBody").addEventListener("click", e => {
  if (!e.target.closest("[data-reset-filter]")) return;
  document.getElementById("searchInput").value = "";
  document.getElementById("filterSelect").value = "all";
  renderTable();
});
document.getElementById("filterSelect").addEventListener("change", renderTable);
// Mode edit dari data contoh mulai dari tabel kosong agar nilai contoh tidak tercampur
function setEditMode(on) {
  // mode edit harus selalu terlihat, dari jalur mana pun (mis. onboarding)
  if (on && window.snbpRaporIntro) window.snbpRaporIntro.done();
  editMode = on;
  if (on && !isEdited) subjects.forEach(s => s.s = [null, null, null, null, null]);
  if (!on && !isEdited) subjects = copyDemo();
  document.getElementById("editBtnText").textContent = on ? "Selesai" : "Edit";
  document.getElementById("tab-tabel").classList.toggle("editing", on);
  updateKPIs(); renderTable(); renderCharts();
}
document.getElementById("toggleEditBtn").addEventListener("click", () => setEditMode(!editMode));
document.getElementById("dataBannerBtn").addEventListener("click", () => setEditMode(true));
document.getElementById("resetDataBtn").addEventListener("click", () => {
  if (!confirm("Hapus nilai rapormu dan kembali ke Data Contoh?")) return;
  isEdited = false; isQuick = false;
  ["snbp_subjects_v9", "snbp_edited_v9", "snbp_quick_v19"].forEach(k => store.remove(k));
  subjects = copyDemo();
  setEditMode(false);
});

// Pure SVG Charts
var selSem = null; // null = semester terakhir yang terisi
function buildLineSVG(labels, seriesList, yMin, yMax, sel) {
  const W = 340, H = 210, padX = 24, top = 30, base = 172;
  const getX = i => padX + i * (W - 2 * padX) / (labels.length - 1);
  const getY = v => base - 18 - (v - yMin) / (yMax - yMin) * (base - 18 - top);
  const has = v => v !== null && v !== undefined;
  let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${seriesList.map(q => (q.name || "Rata-rata") + ": " + q.data.map(v => has(v) ? fmt(v) : "kosong").join(", ")).join("; ")}">`;
  // Kolom semester terakhir disorot, garis dasar tipis
  svg += `<rect x="${getX(sel) - 22}" y="6" width="44" height="${H - 10}" rx="12" style="fill:var(--primary-soft)"/>`;
  svg += `<line x1="6" y1="${base}" x2="${W - 6}" y2="${base}" style="stroke:var(--border)"/>`;
  labels.forEach((l, i) => svg += `<text x="${getX(i)}" y="${H - 14}" text-anchor="middle" font-size="12" font-weight="700" style="fill:var(--text-muted)">${l}</text>`);
  let marks = "";
  seriesList.forEach((q, n) => {
    const pts = q.data.map((v, i) => has(v) ? { x: getX(i), y: getY(v), v, i } : null).filter(Boolean);
    if (!pts.length) return;
    let path = `M${pts[0].x},${pts[0].y}`;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1], b = pts[k], m = (a.x + b.x) / 2;
      path += ` C${m},${a.y} ${m},${b.y} ${b.x},${b.y}`;
    }
    const g = "grad" + n + (q.fill ? "f" : "s");
    if (seriesList.length === 1) svg += `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${q.color}" stop-opacity=".38"/><stop offset="1" stop-color="${q.color}" stop-opacity="0"/></linearGradient></defs><path d="${path} L${pts[pts.length - 1].x},${base} L${pts[0].x},${base} Z" fill="url(#${g})"/>`;
    svg += `<path d="${path}" fill="none" stroke="${q.color}" stroke-width="3.5" stroke-linecap="round"/>`;
    pts.forEach(p => {
      const other = seriesList.length > 1 ? seriesList[1 - n].data[p.i] : null;
      const same = has(other) && other === p.v;
      const below = has(other) && (p.v < other || (same && n === 1));
      marks += `<circle cx="${p.x}" cy="${p.y}" r="${p.i === sel ? 6 : 4}" fill="${q.color}" style="stroke:var(--bg-card)" stroke-width="2.5"/>`;
      if (!(same && n === 1)) marks += `<text x="${p.x}" y="${below ? p.y + 20 : p.y - 11}" text-anchor="middle" font-size="12" font-weight="800" style="fill:${seriesList.length > 1 ? q.color : "var(--text)"}">${seriesList.length > 1 ? p.v : fmt(p.v)}</text>`;
    });
  });
  const step = (W - 2 * padX) / (labels.length - 1);
  const hits = labels.map((l, i) => `<rect data-sem="${i}" tabindex="0" role="button" aria-label="Pilih semester ${i + 1}" x="${getX(i) - step / 2}" y="0" width="${step}" height="${H}" fill="transparent"/>`).join("");
  return svg + marks + hits + `</svg>`;
}

// Tombol pilih semester + angka semester terpilih. Semester terakhir: selisih dari awal; lainnya: dari semester sebelumnya
function chartStats(series, sel, last) {
  const has = x => x !== null && x !== undefined && x > 0;
  return `<div class="chart-stats">` + series.map(q => {
    const name = sel === last ? q.name : q.name.replace("terbaru", "") .trim() + " S" + (sel + 1);
    const cur = q.data[sel];
    if (!has(cur)) return `<div class="chart-stat" style="border-color:${q.color}"><small>${name}</small><b>–</b><span>Belum ada nilai</span></div>`;
    const before = q.data.slice(0, sel).map((v, i) => ({ v, i })).filter(o => has(o.v));
    const ref = sel === last ? before[0] : before[before.length - 1];
    let note = sel === last ? "Baru 1 semester" : "Nilai pertama";
    if (ref) {
      const d = cur - ref.v;
      note = (d > 0 ? "▲ +" : d < 0 ? "▼ " : "") + fmt(d) + " poin" + (sel === last ? "" : " dari S" + (ref.i + 1));
    }
    return `<div class="chart-stat" style="border-color:${q.color}"><small>${name}</small><b>${fmt(cur)}</b><span>${note}</span></div>`;
  }).join("") + `</div>`;
}

document.getElementById("tab-grafik").addEventListener("click", e => {
  const t = e.target.closest("[data-sem]");
  if (!t) return;
  const wrap = t.closest(".svg-wrap").id, isBtn = t.tagName === "BUTTON";
  selSem = Number(t.dataset.sem);
  renderCharts();
  if (isBtn) document.querySelector(`#${wrap} button[data-sem="${selSem}"]`).focus({ preventScroll: true });
});

document.getElementById("tab-grafik").addEventListener("keydown", e => {
  if ((e.key !== "Enter" && e.key !== " ") || !e.target.matches("rect[data-sem]")) return;
  e.preventDefault();
  const wrap = e.target.closest(".svg-wrap").id;
  selSem = Number(e.target.dataset.sem);
  renderCharts();
  document.querySelector(`#${wrap} rect[data-sem="${selSem}"]`).focus({ preventScroll: true });
});

function chartRange(vals) {
  const v = vals.filter(x => x > 0);
  if (!v.length) return [70, 100];
  const hi = Math.min(100, Math.ceil(Math.max(...v) + 2));
  return [Math.max(0, Math.min(hi - 8, Math.floor(Math.min(...v) - 2))), hi];
}

function renderCharts() {
  const cs = getComputedStyle(document.documentElement);
  const cPrimary = cs.getPropertyValue("--primary").trim() || "#2d5a2e";
  const cPrimaryLight = cs.getPropertyValue("--primary-light").trim() || "#437c45";
  const cPrimaryMuted = cs.getPropertyValue("--primary-muted").trim() || "#84b086";

  const semAvgs = getSemAverages();
  const last = semAvgs.reduce((a, v, i) => v > 0 ? i : a, 4);
  const sel = selSem == null ? last : selSem;
  document.getElementById("trendChartWrap").innerHTML = chartStats([{ name: "Rata-rata terbaru", data: semAvgs, color: cPrimary }], sel, last) + buildLineSVG(
    ["S1", "S2", "S3", "S4", "S5"],
    [{ data: semAvgs.map(v => v > 0 ? v : null), color: cPrimary, fill: true, showValue: true }],
    ...chartRange(semAvgs), sel
  );

  const lines = activeSup().map((name, i) => ({ name, data: subjects.find(x => x.name === name).s, color: i ? "#d97706" : cPrimary }));
  const card = document.getElementById("supportChartWrap").parentElement;
  card.querySelector(".card-sub").textContent = "Mapel pendukung prodi aktif: " + lines.map(l => l.name).join(" & ");
  card.querySelector(".legend-dot").parentElement.parentElement.innerHTML = lines.map(l => `<span><i class="legend-dot" style="background:${l.color};"></i>${l.name}</span>`).join("");
  document.getElementById("supportChartWrap").innerHTML = chartStats(lines, sel, last) + buildLineSVG(
    ["S1", "S2", "S3", "S4", "S5"],
    lines,
    ...chartRange(lines.flatMap(l => l.data)), sel
  );

  const ranked = subjects
    .map(sub => ({
      name: sub.name,
      avg: calcSubjectAvg(sub),
      support: activeSup().includes(sub.name)
    }))
    .filter(x => x.avg > 0)
    .sort((a, b) => b.avg - a.avg);

  setHTMLWithBars(document.getElementById("rankChartWrap"), ranked.map((item, idx) => {
    const color = item.support ? "linear-gradient(90deg,#b45309,#f59e0b)" : `linear-gradient(90deg,${cPrimaryMuted},${cPrimary})`;
    const pct = Math.max(0, Math.min(100, ((item.avg - 80) / 20) * 100));
    return `
      <div class="rank-row${item.support ? " is-sup" : ""}">
        <div class="rank-no${idx < 3 ? " top" : ""}">${idx + 1}</div>
        <div class="rank-name" title="${item.name}">${item.support ? "★ " : ""}${item.name}</div>
        <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${pct.toFixed(1)}%; background:${color};"></div></div>
        <div class="rank-val">${fmt(item.avg)}</div>
      </div>
    `;
  }).join(""), ".rank-bar-fill");
  if (typeof window.refreshAll === "function") window.refreshAll();
}

// Simulator
const simIds = ["simRank", "simTotal", "simRivalFitb", "simRivalPolban"];
const savedSim = loadJSON("snbp_sim_v5", {});
simIds.forEach(id => {
  const el = document.getElementById(id);
  if (savedSim[id] !== undefined) el.value = savedSim[id];
  el.addEventListener("input", runSimulation);
});

function runSimulation() {
  const rank = Number(document.getElementById("simRank").value);
  const total = Number(document.getElementById("simTotal").value);
  const rivalFitb = Number(document.getElementById("simRivalFitb").value) || 0;
  const rivalPolban = Number(document.getElementById("simRivalPolban").value) || 0;
  store.set("snbp_sim_v5", JSON.stringify({
    simRank: document.getElementById("simRank").value,
    simTotal: document.getElementById("simTotal").value,
    simRivalFitb: rivalFitb,
    simRivalPolban: rivalPolban
  }));

  const out = document.getElementById("simOutput");
  const bentoEl = document.getElementById("bentoEligible");
  if (!rank || !total || rank > total) {
    bentoEl.textContent = "Belum diisi";
    out.innerHTML = `<strong>Menunggu data peringkat eligible...</strong><p style="color:var(--text-muted); margin-top:4px;">Isi peringkat dan total siswa eligible yang valid untuk evaluasi otomatis.</p>`;
    return;
  }

  const pct = (rank / total) * 100;
  bentoEl.textContent = `Rank ${rank}/${total}`;
  let title = pct <= 10 ? "Posisi Internal Sangat Kuat" : (pct <= 25 ? "Posisi Internal Cukup Kompetitif" : "Perlu Waspada (Persaingan Berat)");
  let color = pct <= 10 ? "var(--primary)" : (pct <= 25 ? "var(--warning)" : "var(--danger)");

  out.innerHTML = `<strong style="color:${color};">${title} (Top ${pct.toFixed(1)}%)</strong>
    <ul style="margin-left:18px; margin-top:6px;">
      <li>Saingan FITB-G dari sekolahmu: <strong>${rivalFitb} orang</strong>.</li>
      <li>Saingan Teknik Sipil Polban dari sekolahmu: <strong>${rivalPolban} orang</strong>.</li>
    </ul>`;
}

// Checklist
let chkState = loadJSON("snbp_chk_v5", {});
updateKPIs();
renderTable();
renderCharts();
runSimulation();

// Fitur Baru: Rasionalisasi Peluang SNBP (Prodi 1 / Prodi 2)
let certs = loadJSON("snbp_certs_v12", []);
if (!Array.isArray(certs)) certs = [];
certs = [0,1,2].map(i => Object.assign({name:"",lvl:0,linear:false}, certs[i]));
const filledCerts = () => certs.filter(c => c.name.trim());
const certBonus = () => Math.min(10, filledCerts().reduce((a,c) => a + ([1,2,3,5,7][c.lvl]||1) * (c.linear ? 1.5 : .6), 0));
const supNames = p => (Array.isArray(p.sup) && p.sup.length ? p.sup : ["Matematika Lanjut","Fisika"]);
const DEFAULT_PRODI_RASIO = [
  { name: "FITB (Ganesha)", short: "ITB", pill: "FITB-G \u2014 ITB", uni: "Institut Teknologi Bandung", badge: "Ketat / Sedang", dt: 160, peminat: 1850, baseNote: "Contoh pilihan. Ganti lewat menu Ubah prodi & kampus." },
  { name: "Teknik Sipil", short: "Polban", pill: "Teknik Sipil \u2014 Polban", uni: "Politeknik Negeri Bandung", badge: "Pengaman Sedang", dt: 128, peminat: 980, baseNote: "Contoh pilihan. Ganti lewat menu Ubah prodi & kampus." }
];
let rasioData = (function () { const sv = loadJSON("snbp_rasio_v9", null); return DEFAULT_PRODI_RASIO.map((d, i) => Object.assign({}, d, (sv && sv[i]) || {})); })();
let rasioActiveIdx = 0;
const TKA_IRT_MIN = 200;
const TKA_IRT_MAX = 800;
const TKA_IRT_STEP = 5;
const TKA_IRT_DEFAULT = 600;

function normalizeTkaIrt(skor) {
  const val = Number(skor);
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, ((val - TKA_IRT_MIN) / (TKA_IRT_MAX - TKA_IRT_MIN)) * 100));
}

function loadTkaIrt() {
  const raw = store.get("snbp_rasio_tka_v9");
  if (raw === null || raw === "") return TKA_IRT_DEFAULT;
  const val = Number(raw);
  if (!Number.isFinite(val) || val < TKA_IRT_MIN || val > TKA_IRT_MAX) {
    store.set("snbp_rasio_tka_v9", String(TKA_IRT_DEFAULT));
    return TKA_IRT_DEFAULT;
  }
  const snapped = Math.round(val / TKA_IRT_STEP) * TKA_IRT_STEP;
  const clamped = Math.max(TKA_IRT_MIN, Math.min(TKA_IRT_MAX, snapped));
  if (String(clamped) !== String(raw)) store.set("snbp_rasio_tka_v9", String(clamped));
  return clamped;
}

let rasioTka = loadTkaIrt();

const rasioTkaRange = document.getElementById("rasioTkaRange");
const rasioDtInput = document.getElementById("rasioDtInput");
const rasioPeminatInput = document.getElementById("rasioPeminatInput");

rasioTkaRange.value = rasioTka;
document.getElementById("rasioTkaVal").textContent = rasioTka;



function dispName(p) { return (p.name || "").trim() || "Prodi"; }
function pillText(p) { return p.pill || (dispName(p) + " \u2014 " + ((p.short || p.uni || "").trim() || "Kampus")); }

function getAcademicCtx() {
  const semAvgs = getSemAverages();
  const overall = getOverallAverage(semAvgs);
  const matlan = calcSubjectAvg(subjects.find(x => x.name === "Matematika Lanjut"));
  const fisika = calcSubjectAvg(subjects.find(x => x.name === "Fisika"));
  return { semAvgs, overall, matlan, fisika };
}

// Rumus simulasi sederhana & transparan (opsional override untuk skenario "bagaimana jika")
function calcPct(p, o) {
  o = o || {};
  const ctx = getAcademicCtx();
  const overall = o.overall != null ? o.overall : ctx.overall;
  const matlan = o.matlan != null ? o.matlan : ctx.matlan;
  const fisika = o.fisika != null ? o.fisika : ctx.fisika;
  const tka = o.tka != null ? o.tka : rasioTka;
  const dt = o.dt != null ? o.dt : p.dt;
  const peminat = o.peminat != null ? o.peminat : p.peminat;
  const ratio = dt / Math.max(1, peminat);
  const competitionBonus = Math.min(20, ratio * 130);
  const raporScore = (overall - 80) * 2.2;
  const sv = supNames(p).map((n, i) => o.sup && o.sup[i] != null ? o.sup[i] : calcSubjectAvg(subjects.find(x => x.name === n) || {s:[]})).filter(v => v > 0);
  const supportScore = sv.length ? (sv.reduce((a,b) => a+b, 0) / sv.length - 80) * 1.4 : 0;
  const tkaScore = (normalizeTkaIrt(tka) / 100) * 16;
  const trendBonus = (ctx.semAvgs[4] - ctx.semAvgs[0]) > 4 ? 6 : 2;
  const raw = 10 + raporScore + supportScore + tkaScore + competitionBonus + trendBonus + certBonus();
  return o.raw ? raw : Math.round(Math.max(18, Math.min(92, raw))); // o.raw: tanpa batas 18–92, untuk mengurutkan
}

function pctLabel(pct) {
  if (pct >= 70) return { lbl: "TINGGI", cls: "badge-green", word: "RASIONAL" };
  if (pct >= 48) return { lbl: "SEDANG", cls: "badge-warn", word: "CUKUP RASIONAL" };
  return { lbl: "RENDAH", cls: "badge-danger", word: "CUKUP BERISIKO" };
}

// Rasio keketatan = peminat per kursi
function keketatan(p) {
  const ratio = p.peminat / Math.max(1, p.dt);
  let lbl = "Longgar", cls = "badge-green", fill = "fill-green";
  if (ratio >= 15) { lbl = "Sangat Ketat"; cls = "badge-danger"; fill = "fill-danger"; }
  else if (ratio >= 8) { lbl = "Ketat"; cls = "badge-warn"; fill = "fill-warn"; }
  else if (ratio >= 4) { lbl = "Sedang"; cls = "badge-green"; fill = "fill-green"; }
  return { ratio, lbl, cls, fill, width: Math.max(4, Math.min(100, (ratio / 20) * 100)) };
}

function logoIdx(p) {
  const short = (p.short || "").trim().toLowerCase(), uni = (p.uni || "").toLowerCase();
  const hit = Object.entries(CAMPUS_MAP).find(([, c]) => c.short.toLowerCase() === short)
    || Object.entries(CAMPUS_MAP).find(([, c]) => uni.includes(c.uni.toLowerCase()));
  return hit ? hit[0] : "";
}
function setLogoBox(box, p) {
  if (!box) return;
  paintLogo(box, logoIdx(p), ((p.short || p.uni || p.name || "?").trim().slice(0, 5) || "?").toUpperCase());
}

function updateRasioUI() {
  const p = rasioData[rasioActiveIdx];
  const note = p.baseNote || "Pastikan daya tampung dan peminat sesuai data resmi terbaru dari SNPMB / kampus.";
  document.getElementById("rasioProdiName").textContent = dispName(p);
  document.getElementById("rasioProdiUni").textContent = p.uni || "";
  setLogoBox(document.getElementById("rasioProdiLogo"), p);
  const k = keketatan(p);
  const bEl = document.getElementById("rasioProdiBadge");
  bEl.textContent = k.lbl;
  bEl.className = "badge " + k.cls;
  [[rasioDtInput, p.dt], [rasioPeminatInput, p.peminat],
   [document.getElementById("rasioNameInput"), p.name],
   [document.getElementById("rasioUniInput"), p.uni],
   [document.getElementById("rasioShortInput"), p.short || ""]].forEach(([el, v]) => {
    if (el && document.activeElement !== el) el.value = v;
  });

  const ctx = getAcademicCtx();
  document.getElementById("rasioRaporRef").textContent = fmtOr(ctx.overall) + (isEdited ? "" : " (contoh)");
  document.getElementById("rasioSupRef").textContent = supNames(p).join(", ");
  document.getElementById("rasioRatio").textContent = "1 : " + (p.peminat / Math.max(1, p.dt)).toFixed(1).replace(".", ",");
  document.getElementById("rasioPersen").textContent = "Keketatan " + Math.min(100, p.dt / Math.max(1, p.peminat) * 100).toFixed(1).replace(".", ",") + "%";
  const rawPct = calcPct(p);
  const L = pctLabel(rawPct);
  countTo(document.getElementById("rasioPctVal"), rawPct, v => Math.round(v) + "%");
  const lblEl = document.getElementById("rasioPctLbl");
  lblEl.textContent = L.lbl;
  lblEl.className = "rasio-pct-lbl " + L.cls;
  document.getElementById("rasioBarMarker").style.left = rawPct + "%";
  document.getElementById("rasioBarFill").style.width = rawPct + "%";
  const esc1 = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  document.getElementById("rasioConclusionText").innerHTML =
    `<strong>${esc1(dispName(p))}</strong> di ${esc1(p.uni || "-")} adalah pilihan yang <strong class="status-txt">${L.word}</strong> (${rawPct}%). ${esc1(note)} Tetap jadikan UTBK/SNBT sebagai jaring pengaman.`;

  rasioData.forEach((q, i) => {
    const t = document.getElementById("heroPillName" + i);
    if (t) t.textContent = pillText(q);
    setLogoBox(document.getElementById("heroPillLogo" + i), q);
    setLogoBox(document.getElementById("pdLogo" + i), q);
    // aksen kartu mengikuti warna khas kampus
    const warna = CAMPUS_COLORS[logoIdx(q)];
    const pill = document.getElementById("heroPillLogo" + i).closest(".target-pill");
    pill.style.borderLeftColor = warna || "";
  });
  if (typeof window.refreshInsights === "function") window.refreshInsights();
}
document.querySelectorAll(".rasio-tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".rasio-tab").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    rasioActiveIdx = Number(btn.dataset.prodi);
    updateRasioUI();
  });
});

rasioDtInput.addEventListener("input", () => {
  rasioData[rasioActiveIdx].dt = Math.max(1, Number(rasioDtInput.value) || 1);
  store.set("snbp_rasio_v9", JSON.stringify(rasioData));
  updateRasioUI();
});

rasioPeminatInput.addEventListener("input", () => {
  rasioData[rasioActiveIdx].peminat = Math.max(1, Number(rasioPeminatInput.value) || 1);
  store.set("snbp_rasio_v9", JSON.stringify(rasioData));
  updateRasioUI();
});

rasioTkaRange.addEventListener("input", () => {
  rasioTka = Number(rasioTkaRange.value);
  countTo(document.getElementById("rasioTkaVal"), rasioTka);
  store.set("snbp_rasio_tka_v9", String(rasioTka));
  updateRasioUI();
});

document.getElementById("rasioGoRaporBtn").addEventListener("click", () => { switchTab("tabel"); window.snbpRaporIntro && window.snbpRaporIntro.done(); });

updateRasioUI();

// ===== Fitur v11 (1-11) =====
(function () {
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const f1 = v => v.toFixed(1).replace(".", ",");
const nid = n => Number(n).toLocaleString("id-ID");
const save = (k, v) => store.set(k, JSON.stringify(v));
function daysUntil(iso) {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + "T00:00:00") - t) / 864e5);
}
function fmtDate(iso) {
  try { return new Date(iso + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return iso; }
}
function countdown(iso, done) {
  if (!iso) return { txt: "Tanggal belum diisi", cls: "badge-warn" };
  if (done) return { txt: "Selesai", cls: "badge-green" };
  const d = daysUntil(iso);
  if (d === 0) return { txt: "Hari ini", cls: "badge-warn" };
  if (d > 0) return { txt: "H-" + d, cls: d <= 7 ? "badge-warn" : "badge-green" };
  return { txt: "Lewat " + (-d) + " hari", cls: "badge-danger" };
}

// ---------- (1) Ubah prodi + skenario ----------
function persistRasio() { save("snbp_rasio_v9", rasioData); }
function bindRasio(id, fn) {
  $(id).addEventListener("input", e => { fn(rasioData[rasioActiveIdx], e.target.value); persistRasio(); updateRasioUI(); });
}
bindRasio("rasioNameInput", (p, v) => { p.name = v; p.pill = ""; p.baseNote = ""; p.minRapor = null; p.ref = false; p.preset = ""; });
bindRasio("rasioUniInput", (p, v) => { p.uni = v; p.pill = ""; p.baseNote = ""; p.minRapor = null; p.ref = false; p.preset = ""; });
bindRasio("rasioShortInput", (p, v) => { p.short = v; p.pill = ""; });
$("rasioResetProdiBtn").addEventListener("click", () => {
  rasioData[rasioActiveIdx] = Object.assign({}, DEFAULT_PRODI_RASIO[rasioActiveIdx]);
  persistRasio(); updateRasioUI(); toast("Prodi dikembalikan ke default");
});

let scenarios = loadJSON("snbp_scn_v11", []);
if (!Array.isArray(scenarios)) scenarios = [];
scenarios = scenarios.filter(Boolean).map(s => Object.assign({}, s, { id: Number(s.id), pct: Number(s.pct) || 0, tka: Number(s.tka) || 0 }));
function renderScenarios() {
  const box = $("scnList");
  if (!scenarios.length) { box.innerHTML = '<div class="empty-note">Belum ada skenario. Ubah daya tampung, peminat, atau TKA lalu simpan untuk dibandingkan.</div>'; return; }
  const best = Math.max(...scenarios.map(s => s.pct));
  box.innerHTML = scenarios.map(s => {
    const L = pctLabel(s.pct);
    return `<div class="scen-item"><div class="scen-top"><span class="scen-name">${esc(s.name)}</span>
      <span class="scen-right">${s.pct === best && scenarios.length > 1 ? '<span class="badge badge-green">Terbaik</span>' : ""}<span class="badge ${L.cls}">${s.pct}%</span>
      <button class="x-btn" type="button" data-del="${s.id}" aria-label="Hapus skenario">&times;</button></span></div>
      <div class="scen-meta">DT ${nid(s.dt)} &bull; Peminat ${nid(s.peminat)} &bull; ${Number(s.tka) < TKA_IRT_MIN ? "TKA " + s.tka + " (lama)" : "TKA (IRT) " + s.tka}</div></div>`;
  }).join("");
}
$("scnSaveBtn").addEventListener("click", () => {
  if (scenarios.length >= 8) { toast("Maksimal 8 skenario. Hapus salah satu dulu."); return; }
  const p = rasioData[rasioActiveIdx];
  scenarios.push({ id: Date.now(), name: dispName(p) + " (" + ((p.short || p.uni || "").trim() || "-") + ")", dt: p.dt, peminat: p.peminat, tka: rasioTka, pct: calcPct(p) });
  save("snbp_scn_v11", scenarios); renderScenarios(); toast("Skenario disimpan");
});
$("scnClearBtn").addEventListener("click", () => {
  if (!scenarios.length || !confirm("Hapus semua skenario?")) return;
  scenarios = []; save("snbp_scn_v11", scenarios); renderScenarios();
});
$("scnList").addEventListener("click", e => {
  const b = e.target.closest("[data-del]"); if (!b) return;
  scenarios = scenarios.filter(s => String(s.id) !== b.dataset.del);
  save("snbp_scn_v11", scenarios); renderScenarios();
});

// ---------- (2) Urutan pilihan ----------
function renderOrder() {
  const [a, b] = rasioData;
  const pa = calcPct(a), pb = calcPct(b), la = pctLabel(pa), lb = pctLabel(pb);
  let cls, title, msg;
  if (pb < 48) { cls = "danger"; title = "Pilihan 2 belum cukup aman"; msg = "Peluang Pilihan 2 masih di bawah 48%. Cari prodi pengaman dengan keketatan lebih longgar atau perkuat UTBK/SNBT."; }
  else if (pa > pb) { cls = "warn"; title = "Pertimbangkan menukar urutan"; msg = "Pilihan 1 justru lebih rasional daripada Pilihan 2. Biasanya yang lebih menantang ditaruh di Pilihan 1 dan yang lebih aman di Pilihan 2."; }
  else if (pa >= 70 && pb >= 70) { cls = "warn"; title = "Keduanya tinggi, ada ruang naik"; msg = "Kedua pilihan peluangnya tinggi. Pertimbangkan menaikkan Pilihan 1 ke prodi yang lebih menantang."; }
  else { cls = "good"; title = "Urutan sudah masuk akal"; msg = "Pilihan 1 lebih menantang dan Pilihan 2 menjadi pengaman. Tetap siapkan UTBK/SNBT."; }
  const row = (p, pct, L, n) => `<div class="mrow"><div class="mrow-top"><span class="mrow-name"><strong>Pilihan ${n}:</strong> ${esc(dispName(p))} <span class="muted">(${esc(p.short || p.uni || "")})</span></span><span class="badge ${L.cls}">${pct}% ${L.lbl}</span></div>
    <div class="meter"><div class="meter-fill ${L.cls === "badge-green" ? "fill-green" : L.cls === "badge-warn" ? "fill-warn" : "fill-danger"}" style="width:${pct}%"></div></div></div>`;
  setHTMLWithBars($("orderBody"), row(a, pa, la, 1) + row(b, pb, lb, 2) + `<div class="verdict ${cls}"><strong>${title}</strong><p>${msg}</p></div>`, ".meter-fill");
}

// ---------- (3) Keketatan ----------
function renderKetat() {
  setHTMLWithBars($("ketatBody"), rasioData.map((p, i) => {
    const k = keketatan(p);
    return `<div class="mrow"><div class="mrow-top"><span class="mrow-name"><strong>Pilihan ${i + 1}:</strong> ${esc(dispName(p))}</span><span class="badge ${k.cls}">${k.lbl}</span></div>
      <div class="meter"><div class="meter-fill ${k.fill}" style="width:${k.width.toFixed(0)}%"></div></div>
      <div class="mini-note"><strong>${f1(k.ratio)}</strong> peminat per kursi &bull; DT ${nid(p.dt)} &bull; Peminat ${nid(p.peminat)}</div></div>`;
  }).join(""), ".meter-fill");
}

// ---------- (4) Catatan ----------
document.querySelectorAll("textarea[data-note]").forEach(t => {
  const k = "snbp_note_" + t.dataset.note;
  t.value = store.get(k) || "";
  t.addEventListener("input", () => store.set(k, t.value));
});

// ---------- (6) Analisis mapel & (7) konsistensi ----------
function subjAvg(s) { return calcSubjectAvg(s); }
function renderAnalysis() {
  const all = subjects.map(s => ({ s, avg: subjAvg(s) })).filter(x => x.avg > 0).sort((x, y) => y.avg - x.avg);
  const ctx = getAcademicCtx();
  const picks = subjects.filter(s => (activeSup().includes(s.name) || s.name === "Kimia") && subjAvg(s) > 0);
  const cards = picks.map(s => {
    const avg = subjAvg(s), rank = all.findIndex(x => x.s === s) + 1, diff = avg - ctx.overall;
    const v = s.s.filter(x => x !== null && !isNaN(x));
    const tr = v.length > 1 ? v[v.length - 1] - v[0] : 0;
    return `<div class="an-card"><div class="an-top"><strong>${esc(s.name)}</strong><span class="badge ${diff >= 0 ? "badge-green" : "badge-warn"}">${diff >= 0 ? "+" : ""}${fmt(diff)} vs rata-rata</span></div>
      <div class="an-grid"><div><small>Rata-rata</small><b>${fmt(avg)}</b></div><div><small>Peringkat</small><b>#${rank} dari ${all.length}</b></div>
      <div><small>Tren</small><b>${tr >= 0 ? "+" : ""}${tr} poin</b></div><div><small>Nilai terakhir</small><b>${v.length ? v[v.length - 1] : "-"}</b></div></div></div>`;
  }).join("");
  const rel = all.map(x => ({ n: x.s.name, d: x.avg - ctx.overall }));
  const li = (a, up) => a.map(x => `<div class="li-row"><span>${esc(x.n)}</span><span class="badge ${up ? "badge-green" : "badge-warn"}">${x.d >= 0 ? "+" : ""}${fmt(x.d)}</span></div>`).join("");
  $("analysisBody").innerHTML = cards +
    `<div class="sub-title">3 mapel penarik rata-rata naik</div>${li(rel.slice(0, 3), true)}` +
    `<div class="sub-title">3 mapel penarik rata-rata turun</div>${li(rel.slice(-3).reverse(), false)}`;
}
const thrSel = $("thrSelect");
thrSel.value = store.get("snbp_thr_v11") || "3";
if (!thrSel.value) thrSel.value = "3";
thrSel.addEventListener("change", () => { store.set("snbp_thr_v11", thrSel.value); renderConsist(); });
function renderConsist() {
  const thr = Number(thrSel.value) || 3;
  const hits = [];
  subjects.forEach(s => {
    let worst = null;
    for (let i = 0; i < 4; i++) {
      const a = s.s[i], b = s.s[i + 1];
      if (a === null || b === null || a === undefined || b === undefined) continue;
      const drop = a - b;
      if (drop >= thr && (!worst || drop > worst.drop)) worst = { drop, from: i + 1, a, b };
    }
    if (worst) hits.push({ name: s.name, w: worst });
  });
  hits.sort((x, y) => y.w.drop - x.w.drop);
  $("consistBody").innerHTML = hits.length
    ? hits.map(h => `<div class="li-row"><span><strong>${esc(h.name)}</strong> <span class="muted">S${h.w.from} ${h.w.a} &rarr; S${h.w.from + 1} ${h.w.b}</span></span><span class="badge badge-danger">&minus;${h.w.drop}</span></div>`).join("") +
      '<div class="verdict warn"><strong>Perlu dicermati</strong><p>Penurunan mendadak bisa ditanyakan saat konsultasi BK. Pastikan tidak ada salah input.</p></div>'
    : '<div class="verdict good"><strong>Nilai konsisten</strong><p>Tidak ada penurunan sebesar itu antar semester yang berurutan.</p></div>';
}

// ---------- (5) Bagaimana jika ----------
let wi = null, wiIdx = 0, wiSig = "";
function wiInit() {
  const c = getAcademicCtx();
  const sv = supNames(rasioData[wiIdx]).map(n => +calcSubjectAvg(subjects.find(x => x.name === n) || {s:[]}).toFixed(1));
  wi = { sup: sv, overall: +c.overall.toFixed(1), tka: rasioTka };
  $("wiMatlan").value = sv[0]; $("wiFisika").value = sv[1] || 0; $("wiOverall").value = wi.overall; $("wiTka").value = wi.tka;
}
["Matlan", "Fisika", "Overall", "Tka"].forEach(n => {
  $("wi" + n).addEventListener("input", e => {
    if (!wi) wiInit();
    const v = Number(e.target.value), slot = ["Matlan", "Fisika"].indexOf(n);
    if (slot >= 0) wi.sup[slot] = v; else wi[n.toLowerCase()] = v;
    renderWhatIf();
  });
});
$("wiProdi").addEventListener("change", e => { wiIdx = Number(e.target.value); wi = null; renderWhatIf(); });
$("wiResetBtn").addEventListener("click", () => { wiInit(); renderWhatIf(); });
function renderWhatIf() {
  const sig = rasioData.map(p => dispName(p) + supNames(p)).join("|");
  if (sig !== wiSig) { wiSig = sig; wi = null; $("wiProdi").setOptions(rasioData.map((p, i) => [i, `Pilihan ${i + 1}: ${dispName(p)}`]), wiIdx); }
  $("wiProdi").value = String(wiIdx);
  if (!wi) wiInit();
  const p = rasioData[wiIdx], c = getAcademicCtx();
  const names = supNames(p);
  ["Matlan", "Fisika"].forEach((id, i) => {
    const field = $("wi" + id).closest(".range-field");
    field.hidden = !names[i];
    if (!names[i]) return;
    field.querySelector(".range-top span").textContent = names[i];
    $("wi" + id + "Out").textContent = fmtOr(wi.sup[i]);
  });
  $("wiOverallOut").textContent = fmt(wi.overall); $("wiTkaOut").textContent = wi.tka;
  const cur = calcPct(p), sim = calcPct(p, wi), d = sim - cur, L = pctLabel(sim);
  countTo($("wiCur"), cur, v => Math.round(v) + "%"); countTo($("wiSim"), sim, v => Math.round(v) + "%");
  $("wiDelta").textContent = (d > 0 ? "+" : "") + d;
  const v = $("wiVerdict"); v.style.display = "block";
  v.className = "verdict " + (L.cls === "badge-green" ? "good" : L.cls === "badge-warn" ? "warn" : "danger");
  v.innerHTML = `<strong>Peluang simulasi: ${sim}% (${L.lbl})</strong><p>${d > 0 ? "Naik " + d + " poin dibanding kondisi saat ini." : d < 0 ? "Turun " + (-d) + " poin dibanding kondisi saat ini." : "Sama dengan kondisi saat ini."}</p>`;
  const base = names.map(n => calcSubjectAvg(subjects.find(x => x.name === n) || {s:[]}));
  const items = [...names.map((n, k) => ["+1 " + n, calcPct(p, { sup: base.map((v, m) => m === k && v > 0 ? v + 1 : null) })]),
    ["+1 rata-rata rapor", calcPct(p, { overall: c.overall + 1 })], ["+30 Skor TKA (IRT)", calcPct(p, { tka: Math.min(TKA_IRT_MAX, rasioTka + 30) })]];
  $("wiSens").innerHTML = items.map(([n, x]) => `<div class="sens-row"><span>${n}</span><span class="badge ${x - cur > 0 ? "badge-green" : "badge-warn"}">${x - cur >= 0 ? "+" : ""}${x - cur} poin</span></div>`).join("");
}

const today = () => new Date(Date.now() - new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);

// ---------- (8) Timeline ----------
let timeline = loadJSON("snbp_timeline_v11", null);
if (!Array.isArray(timeline)) {
  timeline = [["Pendaftaran SNBP"], ["Pengumuman SNBP"], ["Daftar ulang"]].map((t, i) => ({ id: "d" + i, title: t[0], date: "", done: false }));
  save("snbp_timeline_v11", timeline);
}
function sortedTl() {
  return timeline.slice().sort((a, b) => (a.done - b.done) || (a.date && b.date ? a.date.localeCompare(b.date) : a.date ? -1 : b.date ? 1 : 0));
}


// ---------- (10) Ekspor / impor ----------
$("expBtn").addEventListener("click", () => {
  const data = {}; store.keys().forEach(k => { const v = store.get(k); if (v !== null) data[k] = v; });
  const payload = { app: "snbp-dashboard", version: 13, exportedAt: new Date().toISOString(), data };
  try {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a"), d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = "snbp-cadangan-" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast("Data diekspor");
  } catch (e) { toast("Ekspor gagal di browser ini"); }
});
$("impBtn").addEventListener("click", () => {
  if (!store.ok) { alert("Impor memerlukan penyimpanan browser, tetapi penyimpanan tidak tersedia (mungkin diblokir)."); return; }
  $("impFile").click();
});
$("impFile").addEventListener("change", e => {
  const file = e.target.files && e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const o = JSON.parse(r.result);
      if (!o || o.app !== "snbp-dashboard" || !o.data || typeof o.data !== "object") throw new Error("format");
      const keys = Object.keys(o.data).filter(k => k.indexOf("snbp_") === 0 && typeof o.data[k] === "string");
      if (!keys.length) throw new Error("kosong");
      if (!confirm("Impor " + keys.length + " data? Data saat ini akan ditimpa.")) return;
      keys.forEach(k => store.set(k, o.data[k]));
      store.set("snbp_onboarded_v1", "true");
      location.reload();
    } catch (err) { alert("File cadangan tidak valid."); }
  };
  r.readAsText(file); e.target.value = "";
});

// ---------- (11) Ringkasan ----------
const prof = Object.assign({ name: "", school: "", akred: "" }, loadJSON("snbp_profile_v11", {}));
const USER_ICON = '<svg class="icon" viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
function applyProfile() {
  const name = String(prof.name || "").trim(), school = String(prof.school || "").trim();
  const akred = ["A", "B", "C"].includes(prof.akred) ? prof.akred : "";
  $("headerSchool").textContent = school || "Lengkapi profilmu"; $("headerSchool").title = school;
  $("heroSchool").textContent = school ? school + (akred ? " \u2022 Akreditasi " + akred : "") : "Sekolah belum diisi";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => Array.from(w)[0]).join("").toUpperCase();
  $("pdName").textContent = name || "Calon Mahasiswa"; $("pdAva").textContent = initials || "?";
  if (initials) $("profileBtn").textContent = initials; else $("profileBtn").innerHTML = USER_ICON;
  $("profileBtn").setAttribute("aria-label", name ? "Buka profil " + name : "Buka profil");
}
function syncSummaryInputs() { $("sumName").value = prof.name || ""; $("sumSchool").value = prof.school || ""; }
syncSummaryInputs(); applyProfile();
["sumName", "sumSchool"].forEach(id => $(id).addEventListener("input", () => {
  prof.name = $("sumName").value; prof.school = $("sumSchool").value;
  save("snbp_profile_v11", prof); applyProfile(); renderSummary();
}));
const profDlg = $("profileDlg");
$("profileBtn").addEventListener("click", () => {
  $("profName").value = prof.name || ""; $("profSchool").value = prof.school || ""; $("profAkred").value = prof.akred || "";
  profDlg.showModal();
});
$("profClose").addEventListener("click", () => profDlg.close());
profDlg.addEventListener("click", e => { if (e.target !== profDlg) return; const r = profDlg.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) profDlg.close(); });
function saveProfile() {
  prof.name = $("profName").value.trim(); prof.school = $("profSchool").value.trim(); prof.akred = $("profAkred").value;
  save("snbp_profile_v11", prof); syncSummaryInputs(); applyProfile(); renderSummary();
  profDlg.close(); toast("Profil diperbarui");
}
$("profSave").addEventListener("click", saveProfile);
window.snbpProfile = {
  get: () => Object.assign({}, prof),
  set: v => { Object.assign(prof, v); save("snbp_profile_v11", prof); syncSummaryInputs(); applyProfile(); renderSummary(); }
};
["profName", "profSchool"].forEach(id => $(id).addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); saveProfile(); } }));
function getSummary() {
  const c = getAcademicCtx(), S = [];
  S.push({ t: "Identitas", rows: [["Nama", prof.name || "-"], ["Sekolah", prof.school || "-"], ["Dibuat", fmtDate(today())]] });
  S.push({ t: "Nilai Rapor", rows: [["Sumber nilai", isEdited ? (isQuick ? "Perkiraan dari rata-rata semester" : "Isian sendiri") : "DATA CONTOH"], ["Rata-rata keseluruhan", fmtOr(c.overall)], ["Semester 5", fmtOr(c.semAvgs[4])], ...[...new Set(rasioData.flatMap(supNames))].map(n => [n, fmtOr(calcSubjectAvg(subjects.find(x => x.name === n) || {s:[]}))])] });
  rasioData.forEach((p, i) => {
    const pct = calcPct(p), L = pctLabel(pct), k = keketatan(p);
    S.push({ t: "Pilihan " + (i + 1), rows: [["Prodi", dispName(p) + " - " + (p.uni || "-")], ["Peluang (simulasi)", pct + "% (" + L.lbl + ")"], ["Keketatan", k.lbl + " (" + f1(k.ratio) + " peminat/kursi)"], ["DT / Peminat", nid(p.dt) + " / " + nid(p.peminat)], ["Status data", dataTxt(p), p.resmi ? "badge-green" : "badge-warn"], ["Mapel pendukung", supNames(p).join(", ")], ...(gap(p) ? [["Est. minimal (selisih)", fmt(p.minRapor) + " (" + gap(p).badge + ")", gap(p).cls]] : [])] });
  });
  if (window.tkaSummary) { const rows = window.tkaSummary(); if (rows.length) S.push({ t: "Nilai TKA 2026", rows }); }
  S.push({ t: "Posisi & Persiapan", rows: [["Skor TKA (IRT)", String(rasioTka)], ["Peringkat eligible", $("bentoEligible").textContent]] });
  const up = sortedTl().filter(t => !t.done && t.date && daysUntil(t.date) >= 0).slice(0, 3);
  S.push({ t: "Agenda Terdekat", rows: up.length ? up.map(t => [t.title, fmtDate(t.date) + " (" + countdown(t.date, false).txt + ")"]) : [["-", "Belum ada tanggal terisi"]] });
  return S;
}
function renderSummary() {
  queueMicrotask(() => $("sumBody").querySelectorAll("[data-sumlogo]").forEach(e => paintLogo(e, e.dataset.sumlogo, CAMPUS_MAP[e.dataset.sumlogo].short)));
  $("sumBody").innerHTML = summaryVisual() + getSummary().map(s => `<div class="sum-sec"><h4>${esc(s.t)}</h4>${s.rows.map(r => `<div class="sum-row"><span>${esc(r[0])}</span><strong class="${r[2] ? "badge " + r[2] : ""}">${esc(r[1])}</strong></div>`).join("")}</div>`).join("");
}
// Bagian visual ringkasan: peluang tiap pilihan + tren rata-rata rapor
function summaryVisual() {
  const sem = getAcademicCtx().semAvgs;
  const cards = rasioData.map((p, i) => {
    const pct = calcPct(p), x = PRODI_DB.find(d => d.id === p.preset);
    const c = x ? x.c : Object.keys(CAMPUS_MAP).find(k => CAMPUS_MAP[k].uni === p.uni);
    const logo = c ? `<i class="cp-logo" data-sumlogo="${c}"></i>` : "";
    return `<div class="sv-card"><div class="sv-ring" style="--p:${Number(pct) || 0}"><b>${pct}%</b></div>${logo}<strong>${esc(dispName(p))}</strong><small>Pilihan ${i + 1}, peluang ${esc(pctLabel(pct).lbl.toLowerCase())}</small></div>`;
  }).join("");
  const bars = sem.map((v, i) => `<div><b>${v > 0 ? fmt(v) : "–"}</b><i style="height:${v > 0 ? Math.max(8, (v - 60) * 2) : 4}px"></i><span>Smt ${i + 1}</span></div>`).join("");
  const demo = isEdited ? "" : '<div class="sv-demo"><span>Ini masih data contoh, bukan nilaimu.</span><button type="button" class="btn no-print" data-sumfill>Isi nilaiku</button></div>';
  return `${demo}<div class="sv-cards">${cards}</div><figure class="sv-trend"><figcaption>Rata-rata rapor per semester</figcaption><div class="sv-bars">${bars}</div></figure>`;
}
$("sumBody").addEventListener("click", e => { if (e.target.closest("[data-sumfill]")) switchTab("tabel"); });
$("sumPrintBtn").addEventListener("click", () => {
  renderSummary(); document.body.classList.add("print-summary");
  const off = () => { document.body.classList.remove("print-summary"); window.removeEventListener("afterprint", off); };
  window.addEventListener("afterprint", off);
  try { window.print(); } catch (e) { off(); }
});
$("sumCopyBtn").addEventListener("click", () => {
  const text = "RINGKASAN RASIONALISASI SNBP\n\n" + getSummary().map(s => s.t.toUpperCase() + "\n" + s.rows.map(r => "- " + r[0] + ": " + r[1]).join("\n")).join("\n\n") + "\n\n(Persentase hanya simulasi sederhana.)";
  const fb = () => { const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} ta.remove(); toast(ok ? "Ringkasan disalin" : "Gagal menyalin"); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast("Ringkasan disalin"), fb); else fb();
});
let sumTimer;
function schedSummary() { clearTimeout(sumTimer); sumTimer = setTimeout(renderSummary, 150); }
["input", "change", "click"].forEach(ev => document.addEventListener(ev, schedSummary, true));

const cur = () => rasioData[rasioActiveIdx];
const dataTxt = p => p.resmi ? "Resmi " + (p.tahun || "") : p.ref ? "Ref. SNBP 2027" : "Asumsi / Perkiraan";
const LV = ["Sekolah","Kab/Kota","Provinsi","Nasional","Internasional"];
$("certBox").innerHTML = certs.map((c,i) => `<div class="v12f" data-c="${i}"><input data-k="name" maxlength="80" placeholder="Nama lomba/prestasi ${i+1}" value="${esc(c.name)}"><ui-select data-k="lvl" aria-label="Tingkat" value="${c.lvl}" data-options="${esc(JSON.stringify(LV.map((l,j) => [j, l])))}"></ui-select><label class="chk"><input type="checkbox" data-k="linear" ${c.linear ? "checked" : ""}> Linear dengan prodi</label></div>`).join("");
function certText() {
  const n = filledCerts().length;
  $("certInsight").textContent = n ? `Dengan ${n} sertifikat (bonus simulasi +${certBonus().toFixed(1)}), nilai rapor dan strategi prodi tetap kunci utama.` : "Kelebihan kuat di SNBP. Karena 0 sertifikat, kunci utamamu adalah nilai rapor & strategi prodi.";
  document.querySelectorAll(".certN").forEach(e => e.textContent = n);
}
$("certBox").addEventListener("input", e => { const k = e.target.dataset.k; if (!k) return; const c = certs[e.target.closest("[data-c]").dataset.c];
  c[k] = k === "linear" ? e.target.checked : k === "lvl" ? Number(e.target.value) : e.target.value; save("snbp_certs_v12", certs); certText(); updateRasioUI(); });
function v12Prodi() {
  const p = cur();
  $("resmiChk").checked = !!p.resmi; if (document.activeElement !== $("tahunInput")) $("tahunInput").value = p.tahun || "";
  $("supList").innerHTML = subjects.map(x => `<label class="chk"><input type="checkbox" value="${esc(x.name)}" ${supNames(p).includes(x.name) ? "checked" : ""}> ${esc(x.name)}</label>`).join("");
  $("supInfo").textContent = "Mapel pendukung jurusan ini: " + supNames(p).join(" & ");
  $("dataBadge").textContent = dataTxt(p); $("dataBadge").className = "badge " + (p.resmi ? "badge-green" : "badge-warn");
}
const saveP = () => { persistRasio(); updateRasioUI(); };
window.getSup = () => supNames(cur());
let supSig = "";
function syncSup() {
  const sig = JSON.stringify(window.getSup());
  if (sig === supSig) return;
  supSig = sig; updateKPIs(); renderTable(); renderCharts(); renderAnalysis();
}
window.toggleSup = name => {
  const v = supNames(cur()).slice(), i = v.indexOf(name);
  if (i >= 0) { if (v.length === 1) return toast("Minimal 1 mapel pendukung. Pilih penggantinya dulu."); v.splice(i, 1); }
  else { if (v.length >= 2) return toast("Maksimal 2. Matikan salah satu dulu."); v.push(name); }
  cur().sup = v; saveP();
};
$("resmiChk").onchange = e => { cur().resmi = e.target.checked; if (e.target.checked && !cur().tahun) cur().tahun = 2026; saveP(); };
$("tahunInput").oninput = e => { cur().tahun = e.target.value.slice(0,4); saveP(); };
$("supList").onchange = e => { const v = [...$("supList").querySelectorAll(":checked")].map(x => x.value);
  if (!v.length || v.length > 2) { toast("Pilih 1–2 mapel"); return v12Prodi(); } cur().sup = v; saveP(); };
certText();
// CSV
$("csvImp").onclick = () => $("csvPanel").hidden = !$("csvPanel").hidden;
const closeCsv = () => { $("csvText").value = ""; $("csvFile").value = ""; $("csvName").textContent = "Pilih file CSV"; $("csvPanel").hidden = true; };
$("csvFile").onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    e.target.value = "";
    if (r.result.startsWith("PK") || r.result.includes("\u0000")) return toast("Itu bukan CSV. Kalau dari Excel, simpan sebagai CSV dulu.");
    $("csvText").value = r.result.replace(/^\ufeff/, "");
    $("csvName").textContent = f.name + " · ketuk Terapkan";
  };
  r.onerror = () => toast("File tidak bisa dibaca");
  r.readAsText(f);
};
$("csvApply").onclick = () => {
  const t = $("csvText").value, d = t.includes("\t") ? "\t" : t.includes(";") ? ";" : ",";
  let n = 0, bad = 0;
  const before = subjects;
  subjects = isEdited ? cleanSubjects(subjects) : cleanSubjects([]);
  t.split(/\r?\n/).forEach(line => {
    const c = line.split(d).map(x => x.trim().replace(/^"|"$/g, ""));
    const j = c.findIndex(x => subjects.some(s => s.name.toLowerCase() === x.toLowerCase())); if (j < 0) return;
    const sub = subjects.find(s => s.name.toLowerCase() === c[j].toLowerCase()); n++;
    sub.s = sub.s.map((old,k) => { const raw = c[j+1+k]; if (!raw) return old; const v = Number(raw.replace(",", ".")); if (isNaN(v) || v < 0 || v > 100) { bad++; return old; } return v; });
  });
  if (!n) { subjects = before; return toast("Tidak ada nama mapel yang cocok"); }
  saveSubjects(false);
  closeCsv();
  renderTable(); updateKPIs(); renderCharts(); window.refreshAll(); shimmer(document.querySelector("#tab-tabel .table-wrap"), 420); toast(`${n} mapel diimpor${bad ? ", " + bad + " nilai tidak valid dilewati" : ""}`);
};
$("csvExp").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeffMapel,S1,S2,S3,S4,S5\n" + subjects.map(s => `"${s.name}",` + s.s.map(v => v == null ? "" : v).join(",")).join("\n")], {type:"text/csv"})); a.download = "rapor_snbp.csv"; a.click(); };

const stratCards = [...document.querySelectorAll("#tab-strategi .prodi-head-with-logo")].map(h => h.closest(".card"));
const stratSub = stratCards.map(c => c.querySelector(".card-sub").textContent);
function gap(p) {
  if (!p.minRapor) return null;
  const d = getAcademicCtx().overall - p.minRapor;
  return { d, txt: `Est. minimal: ${fmt(p.minRapor)} · rapor ${fmt(getAcademicCtx().overall)}`, badge: (d >= 0 ? "+" : "") + fmt(d) + " poin", cls: d >= 0 ? "badge-green" : d >= -1 ? "badge-warn" : "badge-danger" };
}
function fillProdi(sel) {
  const words = $("preCari").value.toLowerCase().split(/\s+/).filter(Boolean);
  const all = PRODI_DB.filter(x => x.c === $("preKampus").value);
  const list = all.filter(x => words.every(w => x.name.toLowerCase().includes(w)));
  $("preProdi").setOptions([["", `— pilih (${list.length} dari ${all.length}) —`], ...list.map(x => [x.id, x.name])], list.some(x => x.id === sel) ? sel : "");
  $("preProdi").dispatchEvent(new Event("cp:sync"));
}
$("preCari").oninput = () => fillProdi(selectedProdiId());
// Dropdown mengikuti tab/prodi aktif; pilihan kampus yang sedang dijelajahi tidak ditimpa saat render ulang
let lastProdiKey = null;
function syncProdiSelect() {
  const p = cur(), key = [rasioActiveIdx, p.preset, p.short, p.uni].join("|");
  if (key !== lastProdiKey) {
    lastProdiKey = key;
    const hit = PRODI_DB.find(x => x.id === p.preset);
    const kampus = hit ? hit.c : logoIdx(p);
    if (kampus) $("preKampus").value = kampus;
    $("preCari").value = "";
  }
  fillProdi(selectedProdiId());
}
function selectedProdiId() {
  const p = cur(), c = $("preKampus").value;
  const x = PRODI_DB.find(d => d.c === c && (p.preset ? d.id === p.preset : c === logoIdx(p) && d.name === p.name));
  return x ? x.id : "";
}
// Browser HP kadang memulihkan isi form lama saat halaman dibuka kembali
window.addEventListener("pageshow", () => setTimeout(() => { lastProdiKey = null; syncProdiSelect(); }, 0));
function findStratDetail(q) {
  if (q.preset && ITB_TPB_MAP[q.preset]) return { key: q.preset, data: ITB_TPB_MAP[q.preset], isItb: true };
  if (logoIdx(q) === "I") {
    const nm = (q.name || "").trim().toLowerCase();
    const hit = PRODI_DB.find(d => d.c === "I" && (d.name.toLowerCase() === nm || (nm === "fitb (ganesha)" && d.id === "fitb")));
    if (hit && ITB_TPB_MAP[hit.id]) return { key: hit.id, data: ITB_TPB_MAP[hit.id], isItb: true };
  }
  if ((q.name || "").trim() === "Teknik Sipil" && (q.short || "").trim().toLowerCase() === "polban") {
    return { key: "polban-sipil", data: POLBAN_SIPIL_DETAIL, isItb: false };
  }
  return null;
}
function renderStratItems(box, items) {
  box.innerHTML = items.map(it => `<div class="prodi-item">
    <div class="prodi-top"><span>${esc(it.n)}</span>${it.b ? `<span class="badge ${esc(it.cls || "badge-accent")}">${esc(it.b)}</span>` : ""}</div>
    <div class="prodi-desc">${esc(it.d)}</div>
  </div>`).join("");
}

function v13Render() {
  const p = cur();
  syncProdiSelect();
  const g = gap(p);
  $("minInfo").innerHTML = g ? `<span>${g.txt} <span class="badge ${g.cls}">${g.badge}</span></span><small>Estimasi kasar, bukan data resmi.</small>` : "<small>Pilih prodi dari daftar untuk melihat estimasi nilai minimal.</small>";
  rasioData.forEach((q, i) => {
    const pill = $("heroPillLogo" + i).closest(".target-pill");
    let odds = pill.querySelector(".hero-odds");
    if (!odds) { odds = document.createElement("div"); odds.className = "hero-odds"; pill.appendChild(odds); }
    const pct = calcPct(q), L = pctLabel(pct);
    odds.dataset.lv = L.cls;
    odds.innerHTML = `<span><i style="width:${pct}%"></i></span><b>${pct}% · ${L.lbl[0] + L.lbl.slice(1).toLowerCase()}</b>`;
    const c = stratCards[i]; if (!c) return;
    c.querySelector(".card-title").textContent = `Pilihan ${i+1}: ${dispName(q)} (${q.short || q.uni || "-"})`;
    setLogoBox(c.querySelector(".campus-logo-sm"), q);
    const k = keketatan(q), b = c.querySelector(".card-head > .badge"); if (b) { b.textContent = k.lbl; b.className = "badge " + k.cls; }
    const detail = findStratDetail(q);
    const box = c.querySelector(".strat-items");
    const noteEl = c.querySelector(".strat-note");
    if (detail) {
      renderStratItems(box, detail.data.items);
      box.hidden = false;
      c.querySelector(".card-sub").textContent = detail.data.sub;
      if (noteEl) {
        const parts = [];
        if (q.baseNote && !(i === 0 && detail.key === "fitb" && !q.preset) && !(i === 1 && detail.key === "polban-sipil" && !q.preset)) {
          parts.push(q.baseNote);
        }
        if (detail.isItb && detail.data.items.length > 1) {
          parts.push("Label keketatan internal bersifat indikatif; cek rincian terbaru di admission.itb.ac.id.");
        }
        noteEl.textContent = parts.join(" ");
        noteEl.hidden = !parts.length;
      }
    } else {
      box.innerHTML = "";
      box.hidden = true;
      if (noteEl) { noteEl.textContent = ""; noteEl.hidden = true; }
      c.querySelector(".card-sub").textContent = q.baseNote || "Prodi diisi manual.";
    }
  });
}
$("preKampus").onchange = () => { $("preCari").value = ""; fillProdi(""); };
const setTarget = (i, x) => {
  const kampus = CAMPUS_MAP[x.c], src = ["DT SNBP 2026 & peminat 2025 (cermin data SNPMB).", "Sebagian angka dari data lebih lama.", "Angka perkiraan, wajib dicek."][x.src];
  Object.assign(rasioData[i], { preset: x.id, name: x.name, short: kampus.short, uni: kampus.uni, pill: "",
    dt: x.dt, peminat: x.peminat, minRapor: x.minRapor, sup: [...x.sup], tahun: x.tahun || 2026, resmi: false, ref: x.src < 2, baseNote: x.note + " " + src });
};
$("preProdi").onchange = e => {
  const x = PRODI_DB.find(d => d.id === e.target.value); if (!x) return;
  setTarget(rasioActiveIdx, x); saveP();
};
window.snbpTarget = {
  db: () => PRODI_DB,
  apply: ids => { // indeks 0 = Pilihan 1, indeks 1 = Pilihan 2
    ids.forEach((id, i) => { const x = PRODI_DB.find(d => d.id === id); if (x && rasioData[i].preset !== id) setTarget(i, x); });
    rasioActiveIdx = 0; saveP();
  }
};

// ---------- Orkestrasi ----------
window.refreshInsights = function () { renderOrder(); renderKetat(); renderWhatIf(); v12Prodi(); syncSup(); certText(); v13Render(); renderSummary(); if (window.renderExtras) window.renderExtras(); };
let dataSig = "";
window.refreshAll = function () { const sig = JSON.stringify(subjects.map(s => s.s)); if (sig !== dataSig) { dataSig = sig; wi = null; } updateRasioUI(); renderAnalysis(); renderConsist(); };
renderScenarios();
window.refreshAll();
})();

// ===== Panduan awal (onboarding) =====
(function () {
"use strict";
const $ = id => document.getElementById(id);
const FLAG = "snbp_onboarded_v1";
const ob = $("onboard");
const behind = () => document.querySelectorAll("body > .container, body > .bottom-nav, body > .quick-bar");
let closeTimer, pendingVals = null, pendingTab = "home";
$("obSems").innerHTML = [1, 2, 3, 4, 5].map(n => `<div><label for="obS${n}">S${n}</label><input type="text" inputmode="decimal" id="obS${n}" maxlength="5" autocomplete="off" placeholder="-"></div>`).join("");

function step(n) {
  $("obStep1").hidden = n !== 1; $("obStep2").hidden = n !== 2; $("obStep3").hidden = n !== 3; $("obImport").hidden = n !== 1;
  $("obStepTxt").textContent = "Langkah " + n + " dari 3";
  $("obBar2").classList.toggle("on", n >= 2);
  $("obBar3").classList.toggle("on", n === 3);
  $("obTitle").textContent = ["Kenalan dulu, yuk", "Masukkan nilai rapor", "Pilih target kampusmu"][n - 1];
  $("obLead").textContent = ["Rasionalisasi peluang SNBP dari nilai rapor, prodi pilihan, dan persaingannya.", "Opsional. Kamu bisa mengisinya kapan saja di tab Rapor.", "Tentukan universitas dan prodi yang kamu incar."][n - 1];
  $("obLater").textContent = isEdited ? "Lewati, pakai nilai tersimpan" : "Isi Nanti";
  ob.scrollTop = 0; $("obTitle").focus({ preventScroll: true });
}
function open() {
  clearTimeout(closeTimer);
  const p = window.snbpProfile.get();
  $("obName").value = p.name || ""; $("obSchool").value = p.school || ""; $("obAkred").value = p.akred || "";
  $("obErr1").textContent = $("obErr2").textContent = "";
  if (editMode) setEditMode(false);
  ob.classList.remove("leaving"); ob.hidden = false;
  pendingVals = null; pendingTab = "home"; window.obTarget && window.obTarget.reset();
  behind().forEach(e => e.inert = true);
  document.body.style.overflow = "hidden";
  step(1);
}
function finish(tab) {
  window.snbpProfile.set({ name: $("obName").value.trim(), school: $("obSchool").value.trim(), akred: $("obAkred").value });
  store.set(FLAG, "true");
  behind().forEach(e => e.inert = false);
  document.body.style.overflow = "";
  switchTab(tab || "home");
  ob.classList.add("leaving");
  closeTimer = setTimeout(() => ob.hidden = true, 380);
}
$("obStep1").addEventListener("submit", e => {
  e.preventDefault();
  const bad = [$("obName"), $("obSchool")].filter(el => { const b = !el.value.trim(); el.setAttribute("aria-invalid", String(b)); return b; });
  if (bad.length) { $("obErr1").textContent = "Nama dan asal sekolah wajib diisi."; bad[0].focus(); return; }
  $("obErr1").textContent = ""; step(2);
});
$("obQuick").addEventListener("submit", e => {
  e.preventDefault();
  const vals = [1, 2, 3, 4, 5].map(n => { const t = $("obS" + n).value.trim().replace(",", "."); return t === "" ? null : Number(t); });
  if (vals.some(v => v !== null && !(v >= 0 && v <= 100))) { $("obErr2").textContent = "Nilai harus angka 0 sampai 100."; return; }
  if (vals.every(v => v === null)) { $("obErr2").textContent = "Isi minimal satu semester, atau pilih Isi Nanti."; return; }
  if (isEdited && !confirm("Timpa nilai per mapel yang sudah tersimpan?")) return;
  pendingVals = vals; toTarget("home");
});
function toTarget(tab) { pendingTab = tab; step(3); window.obTarget.sync(); }
$("obDetail").addEventListener("click", () => { pendingVals = null; toTarget("tabel"); });
$("obLater").addEventListener("click", () => { pendingVals = null; toTarget("home"); });
$("obBack3").addEventListener("click", () => step(2));
$("obDone").addEventListener("click", () => {
  if (!window.obTarget.valid()) return;
  if (pendingVals) {
    subjects = copyDemo();
    subjects.forEach(s => s.s = pendingVals.map((v, i) => s.mask[i] === "1" ? v : null));
    saveSubjects(true);
    updateKPIs(); renderTable(); renderCharts();
  }
  window.snbpTarget.apply(window.obTarget.ids());
  finish(pendingTab);
  if (pendingTab === "tabel") setEditMode(true);
});
$("obBack").addEventListener("click", () => step(1));
$("obTheme").addEventListener("click", () => $("themeToggle").click());
$("obImport").addEventListener("click", () => $("impBtn").click());
$("profWipe").addEventListener("click", () => {
  if (!confirm("Hapus SEMUA data (profil, nilai, catatan, skenario, timeline) dari browser ini? Tidak bisa dibatalkan.")) return;
  store.keys().forEach(k => store.remove(k));
  store.remove("raporIntroDone");
  store.remove("snbpOnboardingDone");
  location.reload();
});
// Panduan otomatis & tombol ulang kini ditangani js/onboarding.js
})();

// Jadwal SNPMB 2027 (diumumkan Desember 2026). Cek ulang di snpmb.id; ubah tanggal di sini bila direvisi.
(function () {
  const J = [ // [nama, mulai, selesai, pelaku]
    ["Pengumuman kuota sekolah", "2026-12-29", "2026-12-29", "Sekolah"],
    ["Masa sanggah kuota", "2026-12-29", "2027-01-15", "Sekolah"],
    ["Registrasi akun sekolah", "2027-01-04", "2027-01-22", "Sekolah"],
    ["Pengisian PDSS", "2027-01-04", "2027-02-01", "Sekolah"],
    ["Registrasi akun SNPMB siswa", "2027-01-13", "2027-02-16", "Kamu"],
    ["Pendaftaran SNBP", "2027-02-02", "2027-02-16", "Kamu"],
    ["Pengumuman hasil SNBP", "2027-03-30", "2027-03-30", "Kamu"]
  ];
  const day = x => new Date(x + "T00:00:00");
  const tgl = (x, y) => day(x).toLocaleDateString("id-ID", Object.assign({ day: "numeric", month: "short" }, y ? { year: "numeric" } : {}));
  function render() {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    const left = x => Math.round((day(x) - now) / 864e5);
    const items = J.map(([n, a, b, who], i) => {
      const st = left(b) < 0 ? "done" : left(a) <= 0 ? "now" : "next";
      const tag = st === "done" ? "Selesai" : st === "now" ? (left(b) ? "Sisa " + left(b) + " hari" : "Hari ini") : left(a) + " hari lagi";
      return { n, a, b, who, st, tag, i, date: a === b ? tgl(a, 1) : tgl(a) + " – " + tgl(b, 1) };
    });
    const nx = items.find(x => x.st !== "done"), done = items.filter(x => x.st === "done").length;
    const num = nx ? Math.max(0, left(nx.st === "now" ? nx.b : nx.a)) : 0;
    const rows = items.map(x => `<li class="${x.st}${x === nx ? " focus" : ""}"><i aria-hidden="true">${icon(ICONS[x.i])}</i><div class="jv-item"><strong>${x.n}</strong><span>${x.date}</span><div><small class="${x.who === "Kamu" ? "me" : ""}">${x.who}</small><em>${x.tag}</em></div></div></li>`).join("");
    document.getElementById("jadwalCard").innerHTML = `<div class="jv-hero"><span class="jv-logo">${EMBLEM}<img src="assets/brand/snpmb.png" alt="Logo SNPMB" hidden onload="this.hidden=false;this.previousElementSibling.remove()" onerror="this.remove()"></span><div><div class="card-title">Jadwal SNBP 2027</div><p>Hitung mundur mengikuti tanggal di HP-mu. Situs ini bukan situs resmi SNPMB.</p></div></div>`
      + (nx ? `<div class="jv-next"><div><b>${num || "Hari"}</b><span>${num ? (nx.st === "now" ? "hari tersisa" : "hari lagi") : "ini"}</span></div><p><small>${nx.st === "now" ? "Sedang berlangsung" : "Agenda terdekat"}</small><strong>${nx.n}</strong>${nx.date}</p></div>` : "")
      + `<div class="jv-progress"><i style="width:${done / items.length * 100}%"></i></div><p class="jv-count">${done} dari ${items.length} agenda selesai</p><ol class="jv">${rows}</ol><button type="button" class="btn btn-primary jv-ics" data-ics>${icon(ICONS[0])} Simpan jadwalku ke kalender</button>`;
  }
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICONS = ["M4 5h16v16H4zM4 10h16M8 3v4M16 3v4", "M4 21V4h13l-2 4 2 4H4", "M4 21h16M6 21V8l6-5 6 5v13M10 21v-6h4v6", "M4 20h4L19 9l-4-4L4 16zM13 7l4 4", "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-4 4-6 8-6s7 2 8 6", "M21 3L3 11l7 3 3 7zM10 14l5-5", "M8 4h8v6a4 4 0 01-8 0zM8 6H4c0 3 2 5 4 5M16 6h4c0 3-2 5-4 5M12 14v4M8 21h8"];
  // emblem buatan sendiri (bukan logo resmi SNPMB)
  const EMBLEM = '<svg class="jv-emblem" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#fff"/><circle cx="40" cy="40" r="33" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 4"/><path d="M40 17l23 10-23 10-23-10z" fill="currentColor"/><path d="M28 34v7c7 5 17 5 24 0v-7l-12 5z" fill="currentColor" opacity=".7"/><text x="40" y="62" text-anchor="middle" font-size="15" font-weight="800" font-family="Rubik,sans-serif" fill="currentColor">SNBP</text></svg>';
  document.getElementById("jadwalCard").addEventListener("click", e => {
    if (!e.target.closest("[data-ics]")) return;
    const d = x => x.replace(/-/g, ""), plus = x => { const t = day(x); t.setDate(t.getDate() + 1); return `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}`; };
    const ev = J.filter(j => j[3] === "Kamu").map(([n, a, b], i) => ["BEGIN:VEVENT", `UID:snbp2027-${i}@rasionalisasi`, "DTSTAMP:20261225T000000Z", `DTSTART;VALUE=DATE:${d(a)}`, `DTEND;VALUE=DATE:${plus(b)}`, `SUMMARY:${n}`, "END:VEVENT"].join("\r\n"));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rasionalisasi SNBP//ID", ...ev, "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" }));
    link.download = "jadwal-snbp-2027.ics"; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  });
  render();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
})();

// ===== Ringkasan profil =====
(function () {
  const $ = id => document.getElementById(id);
  const dlg = $("profileDlg"), KEY = "snbp_eligible";
  const QUOTA = { A: 40, B: 30, C: 20 }; // ketentuan SNPMB 2027
  function quota() {
    const akred = window.snbpProfile.get().akred, n = Math.floor(Number($("pfTotal").value));
    const pct = akred ? (QUOTA[akred] || 20) + ($("pfErapor").checked ? 5 : 0) : 0;
    $("pfBar").style.width = pct + "%";
    $("pfQuota").textContent = !akred ? "Isi akreditasi di Ubah data diri untuk melihat kuota."
      : n > 0 ? "Sekitar " + Math.round(n * pct / 100) + " dari " + n + " siswa (" + pct + "%, akreditasi " + akred + "). Angka resmi ditetapkan sekolah dan SNPMB."
      : "Kuota " + pct + "% siswa terbaik (akreditasi " + akred + ").";
  }
  function render() {
    const p = window.snbpProfile.get(), v = getSemAverages().filter(x => x > 0);
    $("pfAva").textContent = (p.name || "?").trim().charAt(0).toUpperCase();
    $("profileTitle").textContent = p.name || "Profil";
    $("pfSchool").textContent = (p.school || "Sekolah belum diisi") + (p.akred ? " · Akreditasi " + p.akred : "");
    $("pfAvg").textContent = v.length ? fmt(v[v.length - 1]) : "–";
    const d = v.length > 1 ? v[v.length - 1] - v[0] : null;
    $("pfDelta").textContent = d === null ? "–" : (d > 0 ? "+" : "") + fmt(d);
    $("pfFilled").textContent = v.length + "/5";
    let saved = {};
    try { saved = JSON.parse(store.get(KEY)) || {}; } catch (e) {}
    $("pfTotal").value = saved.total || ""; $("pfErapor").checked = !!saved.erapor;
    $("pfRank").textContent = $("bentoEligible").textContent.trim();
    quota();
  }
  const changed = () => { store.set(KEY, JSON.stringify({ total: $("pfTotal").value, erapor: $("pfErapor").checked })); quota(); };
  $("pfTotal").addEventListener("input", changed);
  $("pfErapor").addEventListener("change", changed);
  $("pfX").onclick = () => dlg.close();
  const go = tab => () => { dlg.close(); switchTab(tab); };
  $("pfStrat").onclick = go("strategi");
  $("pfGraf").onclick = go("grafik");
  $("pfExp").onclick = () => $("expBtn").click();
  $("pfImp").onclick = () => { dlg.close(); $("impBtn").click(); };
  new MutationObserver(() => { if (dlg.open) { dlg.querySelector("details").open = false; render(); dlg.scrollTop = 0; } }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
})();

// ===== Nilai TKA 2026 (Kepmendikdasmen 56/2026) =====
(function () {
  const $ = id => document.getElementById(id), KEY = "snbp_tka_mapel";
  const WAJIB = ["Bahasa Indonesia", "Matematika", "Bahasa Inggris"];
  const PILIHAN = ["Matematika Tingkat Lanjut", "Bahasa Indonesia Tingkat Lanjut", "Bahasa Inggris Tingkat Lanjut", "Fisika", "Kimia", "Biologi", "Ekonomi", "Sosiologi", "Geografi", "Sejarah", "Antropologi", "PPKn/Pendidikan Pancasila", "Bahasa Arab", "Bahasa Jerman", "Bahasa Prancis", "Bahasa Jepang", "Bahasa Korea", "Bahasa Mandarin", "Produk/Projek Kreatif dan Kewirausahaan"];
  let d = {};
  try { d = JSON.parse(store.get(KEY)) || {}; } catch (e) {}
  d.skor = d.skor || []; d.pilih = d.pilih || [];
  const num = t => { const v = Number(String(t || "").trim().replace(",", ".")); return String(t || "").trim() && v >= 200 && v <= 800 ? v : null; };
  const nama = i => i < 3 ? WAJIB[i] : d.pilih[i - 3] || "";
  const dua = v => v.toFixed(2).replace(".", ",");
  $("tkaRows").innerHTML = [0, 1, 2, 3, 4].map(i => `${i === 0 ? '<h3 class="tka-group">Mapel wajib</h3>' : i === 3 ? '<h3 class="tka-group">Mapel pilihan</h3>' : ''}<div class="tka-row">${i < 3 ? `<label for="tka${i}">${WAJIB[i]}</label>` : `<ui-select id="tkaSel${i}" aria-label="Mapel pilihan ${i - 2}" data-options="${JSON.stringify([["", "Pilih mapel " + (i - 2)], ...PILIHAN.map(p => [p, p])]).replace(/"/g, "&quot;")}"></ui-select>`}<input id="tka${i}" inputmode="decimal" maxlength="6" placeholder="200–800" aria-label="Skor TKA ${i < 3 ? WAJIB[i] : "pilihan " + (i - 2)}"><i class="tka-bar" aria-hidden="true"><i></i></i><small id="tkaNote${i}"></small></div>`).join("");
  const lengkap = () => [0, 1, 2, 3, 4].map(i => nama(i) ? num(d.skor[i]) : null);
  function paint() {
    const v = lengkap(), n = v.filter(x => x !== null).length;
    [0, 1, 2, 3, 4].forEach(i => {
      const raw = String($("tka" + i).value).trim(), x = num(raw);
      $("tka" + i).setAttribute("aria-invalid", String(!!raw && x === null));
      $("tkaNote" + i).textContent = raw && x === null ? "Skor harus 200–800" : x >= 725 ? "★ Istimewa" : x !== null ? dua(725 - x).replace(",00", "") + " poin lagi ke Istimewa" : "";
      const row = $("tka" + i).closest(".tka-row");
      row.style.setProperty("--p", (x === null ? 0 : (x - 200) / 6) + "%");
      row.classList.toggle("top", x >= 725);
      row.classList.toggle("bad", !!raw && x === null);
    });
    $("tkaStatus").textContent = n + "/5 terisi";
    const rata = n === 5 ? v.reduce((a, b) => a + b) / 5 : null;
    const pos = x => (x - 200) / 6;
    $("tkaSum").innerHTML = n ? (() => {
      const isi = v.map((x, i) => x === null ? null : { x, n: nama(i) }).filter(Boolean);
      const m = isi.reduce((a, o) => a + o.x, 0) / isi.length;
      return `<div class="tk-top"><div><span>${n === 5 ? "Rata-rata 5 mapel" : "Rata-rata sementara"}</span><b>${dua(m)}</b></div><em>${isi.filter(o => o.x >= 725).length} mapel Istimewa</em></div>`
        + `<div class="tk-scale" aria-hidden="true"><i style="width:${pos(m)}%"></i><u style="left:${pos(725)}%"></u></div><div class="tk-ends"><span>200</span><span>Istimewa 725</span><span>800</span></div>`
      ;
    })() : "<p>Isi nilai untuk melihat ringkasannya.</p>";
    $("tkaSrcMine").disabled = rata === null;
    $("tkaSrcMine").textContent = rata === null ? "Nilai TKA saya (belum lengkap)" : "Nilai TKA saya (" + Math.round(rata) + ")";
    const mine = d.mode !== "manual" && rata !== null;
    $("tkaSrcMine").setAttribute("aria-pressed", String(mine));
    $("tkaSrcMan").setAttribute("aria-pressed", String(!mine));
  }
  function save(sync) {
    store.set(KEY, JSON.stringify(d));
    paint();
    const v = lengkap(), slider = $("rasioTkaRange");
    if (sync && d.mode !== "manual" && v.every(x => x !== null)) {
      slider.step = 1; // pakai angka persis, bukan kelipatan 5
      slider.value = Math.round(v.reduce((a, b) => a + b) / 5);
      slider.dispatchEvent(new Event("input"));
    }
    if (window.refreshAll) window.refreshAll();
  }
  [0, 1, 2, 3, 4].forEach(i => {
    $("tka" + i).value = d.skor[i] || "";
    $("tka" + i).addEventListener("input", e => { d.skor[i] = e.target.value; save(true); });
    if (i < 3) return;
    const sel = $("tkaSel" + i);
    sel.value = d.pilih[i - 3] || "";
    sel.addEventListener("change", () => {
      if (sel.value && d.pilih[i === 3 ? 1 : 0] === sel.value) { sel.value = d.pilih[i - 3] || ""; return toast("Mapel pilihan tidak boleh sama"); }
      d.pilih[i - 3] = sel.value; save(true);
    });
  });
  $("tkaSrcMine").onclick = () => { d.mode = "mine"; save(true); };
  $("tkaSrcMan").onclick = () => { d.mode = "manual"; $("rasioTkaRange").step = 5; save(false); };
  $("rasioTkaRange").addEventListener("input", e => {
    if (!e.isTrusted) return;
    d.mode = "manual"; e.target.step = 5; store.set(KEY, JSON.stringify(d)); paint();
  });
  window.tkaSummary = () => lengkap().map((x, i) => x === null ? null : [nama(i), dua(x)]).filter(Boolean);
  save(true);
})();

// ===== Custom Campus Picker =====
(function () {
"use strict";
const $ = id => document.getElementById(id);
const select = $("preKampus"), prodiSel = $("preProdi"), dlg = $("cpDlg"), list = $("cpList"), search = $("cpSearch");
const mobile = window.matchMedia("(max-width: 640px)");
const WAJIB_PILIHAN_2 = false; // ubah ke true jika Pilihan 2 wajib
const INFO = {
  I: ["Bandung", "ganesha jatinangor cirebon"], UI: ["Depok", "salemba jakarta"], UGM: ["Yogyakarta", "jogja gama"],
  ITS: ["Surabaya", "sepuluh november"], IPB: ["Bogor", "institut pertanian bogor"], UNPAD: ["Sumedang", "jatinangor bandung"],
  UNDIP: ["Semarang", ""], UNAIR: ["Surabaya", ""], UB: ["Malang", "unibraw"], UNS: ["Surakarta", "solo sebelas maret"],
  P: ["Bandung", "politeknik"],
  POLMAN: ["Bandung", "politeknik manufaktur polman"],
  USU: ["Medan", "sumatera utara"],
  UPI: ["Bandung", "pendidikan indonesia bumi siliwangi"]
};
const name = key => CAMPUS_MAP[key].short, full = key => CAMPUS_MAP[key].uni;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const nid = n => Number(n).toLocaleString("id-ID");
const db = () => window.snbpTarget.db();
const meta = x => `Daya tampung ${nid(x.dt)} · Peminat ${nid(x.peminat)} · Keketatan ${(x.dt / x.peminat * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%${x.src === 2 ? " · perkiraan" : ""}`;
const campusItems = () => select.options.map(o => ({ key: o.value, logo: o.value, title: name(o.value), sub: full(o.value) + " · " + INFO[o.value][0], more: INFO[o.value][1] }));
const prodiItems = c => db().filter(x => x.c === c).map(x => ({ key: x.id, logo: c, title: x.name, sub: meta(x), more: (x.note || "") + " " + (x.sup || []).join(" ") }));

let active = null, trigger = null, options = [];
const visible = () => options.filter(b => !b.hidden);
const paint = (box, key) => { if (key) paintLogo(box, key, name(key)); else { delete box.dataset.logoKey; box.textContent = "?"; } };

// satu komponen untuk semua tombol pemilih; semuanya berbagi sheet #cpDlg
function makeField(cfg) {
  const t = $(cfg.id);
  const sync = () => {
    const key = cfg.value(), it = cfg.items().find(i => i.key === key);
    paint(t.querySelector(".cp-logo"), it ? it.logo : cfg.logo && cfg.logo());
    t.querySelector("strong").textContent = it ? it.title : cfg.empty;
    t.querySelector("small").textContent = it ? (cfg.short ? full(key) : it.sub) : "";
    t.disabled = !cfg.items().length;
    t.setAttribute("aria-label", cfg.title + ": " + (it ? it.title : cfg.empty));
  };
  t.addEventListener("click", () => open(t, cfg));
  return { sync };
}

const campus = makeField({ id: "cpTrigger", title: "Pilih Kampus", ph: "Cari kampus atau kota...", short: true, empty: "Pilih kampus", items: campusItems, value: () => select.value, pick: k => emit(select, k) });
const prodi = makeField({ id: "ppTrigger", title: "Pilih Jurusan / Prodi", ph: "Cari jurusan...", empty: "Pilih jurusan", items: () => prodiItems(select.value), logo: () => select.value, value: () => prodiSel.value, pick: k => emit(prodiSel, k) });
function emit(el, key) {
  el.value = key;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}
const syncDash = () => { campus.sync(); prodi.sync(); };

// pilihan di onboarding (baru disimpan saat menekan "Simpan & Masuk Dashboard")
const pick = [{ c: "", p: "" }, { c: "", p: "" }];
const obFields = [];
const complete = x => !!(x.c && x.p);
const valid = () => complete(pick[0]) && (!WAJIB_PILIHAN_2 || complete(pick[1]));
const obSync = () => { obFields.forEach(f => f.sync()); $("obDone").disabled = !valid(); };
pick.forEach((x, i) => {
  const n = i + 1;
  obFields.push(
    makeField({ id: "obC" + n, title: "Pilih Universitas", ph: "Cari kampus atau kota...", short: true, empty: "Pilih universitas", items: campusItems, value: () => x.c, pick: k => { if (k !== x.c) { x.c = k; x.p = ""; } obSync(); } }),
    makeField({ id: "obP" + n, title: "Pilih Fakultas / Prodi", ph: "Cari fakultas atau prodi...", empty: "Pilih prodi", items: () => prodiItems(x.c), logo: () => x.c, value: () => x.p, pick: k => { x.p = k; obSync(); } })
  );
});
window.obTarget = {
  sync: obSync, valid,
  ids: () => pick.map(x => x.p),
  reset: () => pick.forEach((x, i) => { const hit = db().find(d => d.id === (rasioData[i] || {}).preset); x.c = hit ? hit.c : ""; x.p = hit ? hit.id : ""; })
};

// dipakai wizard (onboarding.js): picker Universitas & Prodi yang sama
window.snbpPicker = {
  campus: (id, value, pick) => makeField({ id, title: "Pilih Universitas", ph: "Cari kampus atau kota...", short: true, empty: "Pilih universitas", items: campusItems, value, pick }).sync(),
  prodi: (id, campusKey, value, skip, pick) => makeField({ id, title: "Pilih Fakultas / Prodi", ph: "Cari fakultas atau prodi...", empty: "Pilih prodi", items: () => prodiItems(campusKey).filter(i => i.key !== skip), logo: () => campusKey, value, pick }).sync()
};

select.addEventListener("ui-sync", syncDash);
select.addEventListener("change", syncDash);
prodiSel.addEventListener("change", prodi.sync);
prodiSel.addEventListener("cp:sync", prodi.sync);

function filter() {
  const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
  options.forEach(b => b.hidden = !words.every(w => b.dataset.text.includes(w)));
  $("cpEmpty").hidden = visible().length > 0;
  list.scrollTop = 0;
}

// posisi: popover di bawah tombol (desktop) atau sheet di atas keyboard (HP)
function place() {
  const s = dlg.style;
  s.left = s.top = s.width = s.maxHeight = "";
  if (mobile.matches) {
    const vv = window.visualViewport;
    const h = vv ? vv.height : window.innerHeight;
    s.setProperty("--cp-vh", h + "px");
    s.setProperty("--cp-kb", (vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0) + "px");
    return;
  }
  const r = trigger.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const width = Math.min(Math.max(r.width, 360), vw - 24);
  const below = vh - r.bottom - 20, above = r.top - 20;
  const down = below >= 300 || below >= above;
  const height = Math.min(440, Math.max(down ? below : above, 260));
  s.width = width + "px";
  s.maxHeight = height + "px";
  s.left = Math.max(12, Math.min(r.left, vw - width - 12)) + "px";
  const top = down ? r.bottom + 8 : r.top - 8 - Math.min(height, dlg.offsetHeight);
  s.top = Math.max(12, Math.min(top, vh - height - 12)) + "px";
}

let timer, oldOverflow = "";
function open(t, cfg) {
  if (dlg.open) return;
  clearTimeout(timer);
  trigger = t; active = cfg;
  $("cpTitle").textContent = cfg.title;
  search.placeholder = cfg.ph; search.setAttribute("aria-label", cfg.ph);
  
  list.innerHTML = cfg.items().map(i => `<button type="button" class="cp-opt" role="option" data-key="${esc(i.key)}" data-text="${esc([i.title, i.sub, i.more, i.key].join(" ").toLowerCase())}" aria-selected="${i.key === cfg.value()}"><span class="cp-logo" data-l="${esc(i.logo)}" aria-hidden="true"></span><span class="cp-text"><strong>${esc(i.title)}</strong><small>${esc(i.sub)}</small></span><svg class="icon cp-check" viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></button>`).join("");
  options = Array.from(list.children);
  options.forEach(b => paint(b.querySelector(".cp-logo"), b.querySelector(".cp-logo").dataset.l));
  search.value = ""; filter();
  oldOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  dlg.showModal();
  trigger.setAttribute("aria-expanded", "true");
  place();
  void dlg.offsetWidth; // paksa reflow supaya animasi masuk berjalan
  dlg.classList.add("show");
  const sel = options.find(b => b.getAttribute("aria-selected") === "true");
  if (sel) sel.scrollIntoView({ block: "nearest" });
  // di HP jangan fokus ke kotak cari, supaya keyboard tidak langsung muncul
  if (mobile.matches) { if (sel) sel.focus({ preventScroll: true }); }
  else search.focus({ preventScroll: true });
}
function cleanup() {
  clearTimeout(timer);
  dlg.classList.remove("show");
  dlg.style.transform = dlg.style.transition = "";
  document.body.style.overflow = oldOverflow;
  trigger.setAttribute("aria-expanded", "false");
}
function close() {
  if (!dlg.open || !dlg.classList.contains("show")) return;
  dlg.style.transform = dlg.style.transition = "";
  dlg.classList.remove("show");
  timer = setTimeout(() => { dlg.close(); cleanup(); trigger.focus({ preventScroll: true }); }, 260);
}
function choose(key) {
  if (key !== active.value()) active.pick(key);
  close();
}

$("cpClose").addEventListener("click", close);
list.addEventListener("click", e => { const b = e.target.closest(".cp-opt"); if (b) choose(b.dataset.key); });
search.addEventListener("input", () => { filter(); shimmer(list, 300); });
$("cpReset").addEventListener("click", () => { search.value = ""; filter(); search.focus(); });
dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });   // Esc / tombol kembali Android
dlg.addEventListener("keydown", e => {
  if (e.key === "Escape") { e.preventDefault(); close(); return; }
  const v = visible(), i = v.indexOf(document.activeElement);
  if (e.key === "Enter" && e.target === search) { e.preventDefault(); if (v.length) choose(v[0].dataset.key); }
  else if (e.key === "ArrowDown" && v.length) { e.preventDefault(); v[Math.min(i + 1, v.length - 1)].focus(); }
  else if (e.key === "ArrowUp" && v.length) { e.preventDefault(); (i > 0 ? v[i - 1] : search).focus(); }
});
dlg.addEventListener("close", () => { if (!dlg.open) cleanup(); });
// klik backdrop: target-nya dialog itu sendiri, di luar kotaknya
let downOutside = false;
const outside = e => {
  const r = dlg.getBoundingClientRect();
  return e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
};
dlg.addEventListener("pointerdown", e => downOutside = outside(e));
dlg.addEventListener("click", e => { if (downOutside && outside(e)) close(); });

// geser turun pada kepala sheet untuk menutup
const head = $("cpHead");
let startY = null, dy = 0;
head.addEventListener("pointerdown", e => {
  if (!mobile.matches || e.target.closest("button")) return;
  startY = e.clientY; dy = 0;
  head.setPointerCapture(e.pointerId);
  dlg.style.transition = "none";
});
head.addEventListener("pointermove", e => {
  if (startY === null) return;
  dy = Math.max(0, e.clientY - startY);
  dlg.style.transform = `translateY(${dy}px)`;
});
const endDrag = () => {
  if (startY === null) return;
  startY = null;
  if (dy > 90) close(); else dlg.style.transform = dlg.style.transition = "";
};
head.addEventListener("pointerup", endDrag);
head.addEventListener("pointercancel", endDrag);

const reposition = () => { if (dlg.open) place(); };
window.addEventListener("resize", reposition);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", reposition);
  window.visualViewport.addEventListener("scroll", reposition);
}
// pemilih untuk menambah prodi ke perbandingan
let cmpCampus = "";
const cmpC = makeField({ id: "cmpCampusBtn", title: "Pilih Kampus", ph: "Cari kampus atau kota...", short: true, empty: "Pilih kampus", items: campusItems, value: () => cmpCampus, pick: k => { cmpCampus = k; cmpC.sync(); cmpP.sync(); } });
const cmpP = makeField({ id: "cmpProdiBtn", title: "Sematkan Prodi", ph: "Cari jurusan...", empty: "Pilih prodi untuk disematkan", items: () => prodiItems(cmpCampus), logo: () => cmpCampus, value: () => "", pick: k => window.pinProdiById(k) });
cmpC.sync(); cmpP.sync();
syncDash();
})();

(()=>{document.querySelectorAll('[data-src]').forEach(el=>{const src=document.getElementById(el.dataset.src);if(!src)return;const sync=()=>el.textContent=src.textContent.trim()||'–';new MutationObserver(sync).observe(src,{childList:true,characterData:true,subtree:true});sync();});})();

/* Intro 2 slide di tab Rapor */
(function () {
  const $ = id => document.getElementById(id), KEY = "snbp_raporIntroDone";
  const flow = $("raporIntroFlow"), main = $("raporMainContent"), slides = [$("raporSlide1"), $("raporSlide2")];

  function animate(el, cls) {
    el.classList.remove("rapor-in", "rapor-in-next", "rapor-in-prev");
    void el.offsetWidth;
    el.classList.add(cls);
  }
  function slide(n, cls) {
    slides.forEach((s, i) => s.hidden = i !== n);
    animate(slides[n], cls);
  }
  const wizard = $("raporWizard"), result = $("raporResult");
  let sem = 0, host = null;  // host: terisi saat wizard dipinjam dialog log in
  const stash = {};  // nilai yang dimatikan toggle, agar bisa dikembalikan
  const isOn = (sub, i) => sub.mask[i] === "1" || sub.s[i] !== null;
  const setMask = (sub, i, v) => sub.mask = sub.mask.slice(0, i) + (v ? "1" : "0") + sub.mask.slice(i + 1);

  function only(el) {
    [flow, main, wizard, result].forEach(v => v.hidden = v !== el);
  }
  function redraw() { updateKPIs(); renderTable(); renderCharts(); }
  // data contoh tidak boleh tampak hilang kalau wizard ditinggal tanpa mengisi
  function leave() { if (!isEdited && !wizard.hidden) { subjects = copyDemo(); redraw(); wizard.hidden = true; } }

  function renderWizard() {
    $("rwMsg").textContent = "";
    $("rwSems").innerHTML = [0, 1, 2, 3, 4].map(i => `<button type="button" data-sem="${i}" aria-pressed="${i === sem}" aria-label="Semester ${i + 1}">Sem ${i + 1}</button>`).join("");
    $("rwList").innerHTML = subjects.map((sub, r) => {
      const on = isOn(sub, sem), v = sub.s[sem];
      return `<div class="card"><div><span class="rw-name">${sub.name}</span><label class="rw-switch"><input type="checkbox" data-row="${r}" ${on ? "checked" : ""} aria-label="${sub.name} masuk rapor">Masuk rapor</label>${sub.custom ? `<button type="button" class="rw-del" data-del="${r}">Hapus mapel</button>` : ""}</div><input class="rw-score" type="number" inputmode="decimal" min="0" max="100" placeholder="–" data-row="${r}" value="${v === null ? "" : v}" ${on ? "" : "disabled"} aria-label="Nilai ${sub.name} semester ${sem + 1}"></div>`;
    }).join("") + '<div class="card rw-add"><input type="text" id="rwNewName" maxlength="40" placeholder="Mapel belum ada? Tulis namanya" aria-label="Nama mata pelajaran baru"><button type="button" class="btn btn-primary" data-add>Tambah</button></div>';
    $("rwNext").textContent = sem < 4 ? `Lanjut Semester ${sem + 2} →` : host ? "Selesai →" : "Lihat Hasil →";
  }
  function openWizard(n) {
    if (editMode) setEditMode(false);
    if (wizard.hidden && !isEdited) subjects.forEach(s => s.s = [null, null, null, null, null]);
    sem = n; renderWizard();
    if (host) { result.hidden = true; host.box.classList.remove("has-result"); wizard.hidden = false; } else only(wizard);
    animate(wizard, "rapor-in");
    (host ? host.box : window).scrollTo({ top: 0, behavior: "smooth" });
    $("rwTitle").focus({ preventScroll: true });
  }
  // struk keluar dari celah printer dalam satu gerakan mulus: mulai pelan, melaju, lalu melambat
  let printing;
  function printReceipt() {
    const paper = $("rrSheet");
    if (printing) printing.cancel();
    if (reducedMotion.matches || !paper.animate) return;
    // kertas panjang diberi waktu lebih lama agar lajunya tetap nyaman diikuti mata
    const duration = Math.min(4200, Math.max(2200, paper.offsetHeight * 2.6));
    printing = paper.animate(
      [{ transform: "translate3d(0,-100%,0)" }, { transform: "translate3d(0,0,0)" }],
      { duration, delay: 350, easing: "cubic-bezier(.45,.05,.2,1)", fill: "backwards" });
  }
  function openResult() {
    const rows = subjects.filter(sub => [0, 1, 2, 3, 4].some(i => isOn(sub, i)));
    const avg = getOverallAverage(getSemAverages());
    $("rrBig").textContent = fmtOr(avg);
    $("rrList").innerHTML = rows.map(sub => `<div class="rr-row"><span>${sub.name}<small>${sub.s.map(v => v === null ? "–" : v).join(" ")}</small></span><span>${fmtOr(calcSubjectAvg(sub))}</span></div>`).join("");
    redraw();
    if (host) { wizard.hidden = true; host.box.classList.add("has-result"); result.hidden = false; } else only(result);
    animate(result, "rapor-in");
    $("rrTable").textContent = host ? "Lanjut →" : "Lihat Tabel Lengkap";
    (host ? host.box : window).scrollTo({ top: 0 });
    $("rrBig").focus({ preventScroll: true });
    if (avg > 0) animateNumber($("rrBig"), 0, avg, 1400, fmtOr);
    printReceipt();
  }

  $("rwSems").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (b) { sem = Number(b.dataset.sem); renderWizard(); $("rwSems").children[sem].focus({ preventScroll: true }); }
  });
  $("rwList").addEventListener("click", e => {
    const del = e.target.closest("[data-del]");
    if (del) { if (!confirm("Hapus mapel ini beserta nilainya di semua semester?")) return; subjects.splice(+del.dataset.del, 1); }
    else if (e.target.closest("[data-add]")) { const err = addSubject($("rwNewName").value); if (err) { $("rwMsg").textContent = err; return; } }
    else return;
    if (isEdited) { saveSubjects(false); redraw(); }
    renderWizard();
  });
  $("rwList").addEventListener("input", e => {
    const t = e.target;
    if (!t.classList.contains("rw-score")) return;
    const sub = subjects[t.dataset.row], raw = t.value.trim();
    sub.s[sem] = raw === "" ? null : Math.min(100, Math.max(0, Number(raw)));
    if (raw !== "") setMask(sub, sem, true);
    saveSubjects(false); updateKPIs();
  });
  $("rwList").addEventListener("change", e => {
    const t = e.target, sub = subjects[t.dataset.row];
    if (!sub) return;
    const box = t.closest(".card").querySelector(".rw-score");
    if (t === box) { box.value = sub.s[sem] === null ? "" : sub.s[sem]; return; }
    const key = sub.name + sem;
    if (!t.checked) { stash[key] = sub.s[sem]; sub.s[sem] = null; }
    else if (stash[key] != null) sub.s[sem] = stash[key];
    setMask(sub, sem, t.checked);
    box.disabled = !t.checked;
    box.value = sub.s[sem] === null ? "" : sub.s[sem];
    if (isEdited) { saveSubjects(false); updateKPIs(); }
  });
  // tampilan Input Nilai yang sama dipakai di log in: elemennya dipindah, lalu dikembalikan
  function embed(box, n, onExit) {
    if (editMode) setEditMode(false);
    if (!isEdited) subjects.forEach(s => s.s = [null, null, null, null, null]);
    host = { box, onExit, home: document.createComment("raporWizard") };
    wizard.before(host.home);
    box.append(wizard, result);
    openWizard(n);
  }
  function unembed() {
    if (!host) return;
    const { home, onExit, box } = host;
    box.classList.remove("has-result");
    host = null;
    wizard.hidden = true;
    home.replaceWith(wizard);
    wizard.after(result);
    result.hidden = true;
    if (!isEdited) subjects = copyDemo();
    redraw(); refresh();
    onExit();
  }
  $("rwNext").addEventListener("click", () => {
    if (sem < 4) openWizard(sem + 1);
    else if (host) { if (isEdited && subjects.some(x => x.s.some(v => v !== null))) { window.refreshAll(); openResult(); } else { unembed(); window.refreshAll(); } }
    else if (!isEdited || !subjects.some(x => x.s.some(v => v !== null))) $("rwMsg").textContent = "Isi minimal satu nilai dulu.";
    else openResult();
  });
  $("rwBack").addEventListener("click", () => {
    if (sem > 0) return openWizard(sem - 1);
    if (host) { unembed(); window.refreshAll(); return; }
    leave(); redraw(); refresh();
  });
  $("rrEdit").addEventListener("click", () => openWizard(0));
  $("rrTable").addEventListener("click", () => { if (host) { unembed(); window.refreshAll(); return; } redraw(); done(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("raporWizardBtn").addEventListener("click", () => openWizard(0));

  function showIntro() {
    only(flow);
    slide(0, "rapor-in");
  }
  function showMain() {
    const wasHidden = main.hidden;
    only(main);
    if (wasHidden) animate(main, "rapor-in");
  }
  function done() { store.set(KEY, "true"); showMain(); }
  // pengguna yang sudah punya nilai tersimpan tidak perlu intro
  function refresh() { if (host) return; if (isEdited && (!wizard.hidden || !result.hidden)) return; if (store.get(KEY) === "true" || isEdited) showMain(); else showIntro(); }

  function go(el) {
    requestAnimationFrame(() => el.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function toSlide(n, cls) {
    slide(n, cls);
    window.scrollTo({ top: 0, behavior: "smooth" });
    slides[n].querySelector(".rapor-intro-title").focus({ preventScroll: true });
  }

  $("raporStartBtn").addEventListener("click", () => toSlide(1, "rapor-in-next"));
  $("raporBackBtn").addEventListener("click", () => toSlide(0, "rapor-in-prev"));
  $("raporSkipBtn").addEventListener("click", () => { done(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("raporPickEdit").addEventListener("click", () => {
    store.set(KEY, "true");
    openWizard(0);
  });
  $("raporPickCsv").addEventListener("click", () => {
    done();
    $("csvPanel").hidden = false;
    go($("raporTableCard"));
    $("csvText").focus({ preventScroll: true });
  });
  $("raporPickTka").addEventListener("click", () => { done(); go($("tkaCard")); });
  $("raporGuideBtn").addEventListener("click", () => { showIntro(); window.scrollTo({ top: 0, behavior: "smooth" }); });

  window.snbpRaporIntro = { refresh, done, leave, embed, unembed };
  refresh();
})();
// ===== Pintasan, What-If Sem 5, perbandingan, riwayat skenario, ekspor PNG =====
(function () {
"use strict";
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nid = n => Number(n).toLocaleString("id-ID");
const f1 = v => v.toFixed(1).replace(".", ",");
const behavior = () => reducedMotion.matches ? "auto" : "smooth";
const scrollToEl = el => setTimeout(() => el.scrollIntoView({ behavior: behavior(), block: "start" }), 60);

$("printBtn").addEventListener("click", () => window.print());

// ---------- Pintasan melayang (HP) ----------
const quick = document.querySelector(".quick-bar");
const QUICK = {
  rapor: ["tabel", () => null],
  tka: ["home", () => { document.querySelector(".pk").open = true; return document.querySelector(".rasio-result"); }],
  rasio: ["home", () => document.querySelector(".rasio-tabs").closest(".card")],
  banding: ["strategi", () => $("compareCard")]
};
quick.addEventListener("click", e => {
  const b = e.target.closest("[data-quick]");
  if (!b) return;
  const [tab, target] = QUICK[b.dataset.quick];
  switchTab(tab);
  b.classList.add("active");
  const el = target();
  if (el) scrollToEl(el);
});
let lastY = window.scrollY;
window.addEventListener("scroll", () => {
  const y = window.scrollY;
  if (Math.abs(y - lastY) < 8) return;
  quick.classList.toggle("tucked", y > lastY && y > 120);
  lastY = y;
}, { passive: true });

// ---------- Data bersama ----------
const PIN_KEY = "snbp_pins_v1", HIST_KEY = "snbp_history_v1";
const asList = v => Array.isArray(v) ? v.filter(Boolean) : [];
let pins = asList(loadJSON(PIN_KEY, [])).slice(0, 3);
let history = asList(loadJSON(HIST_KEY, []));
const pinKey = p => p.preset || (String(p.name).trim() + "|" + String(p.uni).trim()).toLowerCase();
const fromDb = x => ({ preset: x.id, name: x.name, short: CAMPUS_MAP[x.c].short, uni: CAMPUS_MAP[x.c].uni, dt: x.dt, peminat: x.peminat, minRapor: x.minRapor, sup: [...x.sup], tahun: x.tahun || 2026, resmi: false, ref: x.src < 2 });
const source = p => p.resmi ? "Resmi " + (p.tahun || "") : p.ref ? "Ref. SNBP 2027" : "Asumsi / Perkiraan";
const logoBoxes = root => root.querySelectorAll("[data-pl]");
function paintBoxes(root, list) { logoBoxes(root).forEach(box => setLogoBox(box, list[Number(box.dataset.pl)])); }
const gapOf = p => p.minRapor ? getAcademicCtx().overall - p.minRapor : null;

// ---------- Perbandingan side-by-side ----------
function addPin(p) {
  if (pins.some(x => pinKey(x) === pinKey(p))) return toast("Prodi ini sudah disematkan");
  if (pins.length >= 3) return toast("Maksimal 3 prodi. Lepas salah satu dulu.");
  pins.push(JSON.parse(JSON.stringify(p)));
  store.set(PIN_KEY, JSON.stringify(pins));
  renderExtras();
  toast("Disematkan ke Perbandingan (" + pins.length + "/3)");
}
window.pinProdiById = id => { const x = PRODI_DB.find(d => d.id === id); if (x) addPin(fromDb(x)); };
$("pinActiveBtn").addEventListener("click", () => addPin(rasioData[rasioActiveIdx]));
$("cmpBody").addEventListener("click", e => {
  const b = e.target.closest("[data-unpin]");
  if (b) { pins.splice(Number(b.dataset.unpin), 1); store.set(PIN_KEY, JSON.stringify(pins)); return renderExtras(); }
  if (e.target.closest("[data-pick-target]")) $("cmpCampusBtn").click();
});
let cmpSig = "";
function renderCompare() {
  $("cmpCount").textContent = pins.length + "/3";
  const overall = getAcademicCtx().overall;
  const sig = JSON.stringify([pins, overall, pins.map(p => calcPct(p))]);
  if (sig === cmpSig) return;
  cmpSig = sig;
  if (!pins.length) {
    $("cmpBody").innerHTML = '<div class="empty-state"><strong>Belum ada prodi disematkan</strong><span>Pilih kampus lalu prodi di atas, atau sematkan dari Hasil Analisis di Beranda.</span><button type="button" class="btn btn-primary" data-pick-target>Pilih Target PTN</button></div>';
    return;
  }
  const row = (label, cell) => `<div class="cmp-label">${label}</div>` + pins.map((p, i) => `<div class="cmp-cell">${cell(p, i)}</div>`).join("");
  const html = `<div class="cmp-grid" style="--n:${pins.length}">` +
    pins.map((p, i) => `<div class="cmp-head"><button type="button" class="x-btn" data-unpin="${i}" aria-label="Lepas ${esc(p.name)}">&times;</button><div class="campus-logo-sm" data-pl="${i}"></div><strong>${esc(p.name)}</strong><small>${esc(p.short || p.uni)}</small></div>`).join("") +
    row("Peluang (simulasi)", p => { const v = calcPct(p); return `<span class="badge ${pctLabel(v).cls}">${v}%</span>`; }) +
    row("Daya tampung", p => `<b>${nid(p.dt)}</b>`) +
    row("Peminat", p => `<b>${nid(p.peminat)}</b>`) +
    row("Keketatan", p => { const k = keketatan(p); return `<b>1 : ${f1(k.ratio)}</b><span class="badge ${k.cls}">${k.lbl}</span><div class="meter"><div class="meter-fill ${k.fill}" style="width:${k.width.toFixed(0)}%"></div></div>`; }) +
    row("Mapel pendukung utama", p => supNames(p).map(n => `<span class="cmp-sup">${esc(n)}</span>`).join("")) +
    row("Gap skor rapor", p => { const d = gapOf(p); return d === null ? "<span class='muted'>Tidak ada data</span>" : `<b class="${d >= 0 ? "gap-plus" : "gap-minus"}">${d >= 0 ? "+" : ""}${fmt(d)}</b><small>vs est. ${fmt(p.minRapor)}</small>`; }) +
    row("Sumber data", p => `<small>${esc(source(p))}</small>`) + "</div>" +
    '<div class="mini-note">Nilai minimal adalah estimasi kasar, bukan data resmi.</div>';
  setHTMLWithBars($("cmpBody"), html, ".meter-fill");
  paintBoxes($("cmpBody"), pins);
}

// ---------- What-If Semester 5 ----------
// Hitung fn() seolah nilai Sem 5 mapel `names` naik `boost` poin, lalu kembalikan nilai asli
function withSem5(names, boost, fn) {
  const real = subjects;
  subjects = real.map(s => boost && names.includes(s.name) && s.s[4] !== null ? Object.assign({}, s, { s: [...s.s.slice(0, 4), Math.min(100, s.s[4] + boost)] }) : s);
  try { return fn(); } finally { subjects = real; }
}
function candidates() {
  const seen = new Set(), out = [];
  const add = (p, tag) => { const k = pinKey(p); if (!seen.has(k)) { seen.add(k); out.push({ p, tag, k }); } };
  rasioData.forEach((p, i) => add(p, "Pilihan " + (i + 1)));
  pins.forEach(p => add(p, "Disematkan"));
  rasioData.forEach(q => {
    const c = logoIdx(q), sup = supNames(q);
    PRODI_DB.filter(x => x.c === c && !seen.has(x.id) && !(x.name === q.name) && x.sup.some(n => sup.includes(n)))
      .map(fromDb).map(p => ({ p, score: calcPct(p, { raw: true }) })).sort((a, b) => b.score - a.score).slice(0, 2)
      .forEach(x => add(x.p, "Alternatif"));
  });
  return out;
}
let sem5Sig = "";
function renderSem5() {
  const boost = Number($("sem5Range").value);
  $("sem5Out").textContent = "+" + boost + " poin";
  $("sem5Badge").textContent = boost ? "Simulasi" : "Saat ini";
  const list = candidates().map(c => {
    const names = supNames(c.p);
    const now = calcPct(c.p), nowRaw = calcPct(c.p, { raw: true });
    return withSem5(names, boost, () => Object.assign(c, { now, nowRaw, sim: calcPct(c.p), simRaw: calcPct(c.p, { raw: true }) }));
  });
  const sig = JSON.stringify([boost, list.map(c => [c.k, c.tag, c.now, c.sim, c.simRaw])]);
  if (sig === sem5Sig) return;
  sem5Sig = sig;
  const before = list.slice().sort((a, b) => b.nowRaw - a.nowRaw).map(c => c.k);
  const after = list.slice().sort((a, b) => b.simRaw - a.simRaw);
  const sup = supNames(rasioData[rasioActiveIdx]);
  const has = subjects.some(s => sup.includes(s.name) && s.s[4] !== null);
  $("sem5Info").textContent = !has ? "Isi nilai Semester 5 mapel pendukung dulu agar simulasi ini berpengaruh."
    : (isEdited ? "" : "Masih memakai Data Contoh. ") + "Nilai dibatasi maksimal 100. Peluang dibatasi 18–92%.";
  const rows = after.map((c, i) => {
    const move = before.indexOf(c.k) - i, d = c.sim - c.now;
    return `<li><span class="rank-no${i < 3 ? " top" : ""}">${i + 1}</span><div class="campus-logo-sm" data-pl="${i}"></div>
      <div class="sem5-name"><strong>${esc(c.p.name)}</strong><small>${esc(c.p.short || c.p.uni)} · ${c.tag}</small></div>
      <div class="sem5-pct"><b>${c.sim}%</b><small>${d ? (d > 0 ? "+" : "") + d + " poin" : "tetap"}${move ? (move > 0 ? " · ▲" + move : " · ▼" + -move) : ""}</small></div></li>`;
  }).join("");
  $("sem5Rank").innerHTML = `<div class="sub-title">Peringkat rekomendasi</div><ol class="sem5-list">${rows}</ol>`;
  paintBoxes($("sem5Rank"), after.map(c => c.p));
}
$("sem5Range").addEventListener("input", renderSem5);

// ---------- Riwayat skenario ----------
const saveHistory = () => store.set(HIST_KEY, JSON.stringify(history));
function renderHistory() {
  $("historyList").innerHTML = history.length ? history.map((h, i) => `<div class="history-item"><div><strong>${esc(h.name)}</strong><small>${asList(h.rasio).map(p => esc(p.name + " (" + (p.short || p.uni) + ")")).join(" · ")} · TKA ${esc(h.tka)}</small></div>
    <button type="button" class="btn" data-load="${i}">Muat</button><button type="button" class="x-btn" data-drop="${i}" aria-label="Hapus ${esc(h.name)}">&times;</button></div>`).join("")
    : '<div class="empty-note">Belum ada skenario tersimpan.</div>';
}
document.querySelector("#historyCard .chip-row").addEventListener("click", e => { const b = e.target.closest("[data-hname]"); if (b) $("historyName").value = b.dataset.hname; });
$("historySave").addEventListener("click", () => {
  const name = $("historyName").value.trim();
  if (!name) { toast("Beri nama skenario dulu"); return $("historyName").focus(); }
  const at = history.findIndex(h => h.name.toLowerCase() === name.toLowerCase());
  if (at >= 0 && !confirm("Timpa skenario \"" + history[at].name + "\"?")) return;
  if (at < 0 && history.length >= 8) return toast("Maksimal 8 skenario. Hapus salah satu dulu.");
  const entry = JSON.parse(JSON.stringify({ name, rasio: rasioData, pins, tka: rasioTka }));
  if (at >= 0) history[at] = entry; else history.push(entry);
  saveHistory(); renderHistory(); $("historyName").value = ""; toast("Skenario disimpan");
});
$("historyList").addEventListener("click", e => {
  const drop = e.target.closest("[data-drop]"), load = e.target.closest("[data-load]");
  if (drop) {
    if (!confirm("Hapus skenario ini?")) return;
    history.splice(Number(drop.dataset.drop), 1); saveHistory(); return renderHistory();
  }
  if (!load) return;
  const h = JSON.parse(JSON.stringify(history[Number(load.dataset.load)]));
  asList(h.rasio).slice(0, 2).forEach((p, i) => rasioData[i] = Object.assign({}, DEFAULT_PRODI_RASIO[i], p));
  store.set("snbp_rasio_v9", JSON.stringify(rasioData));
  pins = asList(h.pins).slice(0, 3);
  store.set(PIN_KEY, JSON.stringify(pins));
  const tka = Number(h.tka);
  if (tka >= TKA_IRT_MIN && tka <= TKA_IRT_MAX) {
    $("tkaSrcMan").click(); // pakai skor tersimpan, bukan otomatis dari nilai TKA
    const slider = $("rasioTkaRange");
    slider.step = 1; slider.value = tka; slider.dispatchEvent(new Event("input"));
  }
  updateRasioUI();
  toast("Skenario \"" + h.name + "\" dimuat");
});

// ---------- Empty state target ----------
document.addEventListener("click", e => {
  if (!e.target.closest("#targetEmpty [data-pick-target]")) return;
  document.querySelector("details.fold").open = true;
  $("cpTrigger").click();
});

function renderExtras() {
  $("targetEmpty").hidden = !rasioData.every((p, i) => !p.preset && p.name === DEFAULT_PRODI_RASIO[i].name);
  renderCompare();
  renderSem5();
}
window.renderExtras = renderExtras;

// ---------- Ekspor ringkasan PNG (canvas murni) ----------
const loadImage = src => new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });
async function drawSummary() {
  const targets = [];
  rasioData.forEach((p, i) => targets.push({ p, tag: "Pilihan " + (i + 1) }));
  pins.filter(p => !rasioData.some(q => pinKey(q) === pinKey(p))).forEach(p => targets.push({ p, tag: "Disematkan" }));
  // Lewat file:// gambar lokal membuat canvas tidak bisa diekspor, jadi pakai inisial
  const logos = await Promise.all(targets.map(t => location.protocol === "file:" || !LOGO_PATHS[logoIdx(t.p)] ? null : loadImage(LOGO_PATHS[logoIdx(t.p)])));
  const W = 1080, H = 850 + targets.length * 140 + 110;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d");
  const font = (w, s) => g.font = `${w} ${s}px "Rubik", system-ui, sans-serif`;
  const box = (x, y, w, h, fill) => { g.fillStyle = fill; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 28); else g.rect(x, y, w, h); g.fill(); };
  const text = (t, x, y, color, max) => {
    t = String(t);
    if (max && g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1); t += "…"; }
    g.fillStyle = color; g.fillText(t, x, y);
  };
  const accent = normHex(currentAccent), ink = "#16211a", muted = "#64748b";
  const c = getAcademicCtx(), prof = window.snbpProfile.get();
  g.fillStyle = "#f3f6f4"; g.fillRect(0, 0, W, H);
  g.fillStyle = accent; g.fillRect(0, 0, W, 250);
  g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 0, W, 250);
  font(800, 52); text("Rasionalisasi SNBP 2027", 60, 100, "#fff");
  font(600, 30); text([prof.name, prof.school].filter(Boolean).join(" · ") || "Ringkasan target kampus", 60, 155, "rgba(255,255,255,.9)", 960);
  font(500, 24); text(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) + (isEdited ? (isQuick ? " · Nilai per mapel perkiraan" : "") : " · DATA CONTOH"), 60, 200, "rgba(255,255,255,.75)");

  [["Rata-rata rapor", fmtOr(c.overall)], ["Skor TKA simulasi (IRT)", String(rasioTka)]].forEach(([l, v], i) => {
    const x = 60 + i * 490;
    box(x, 285, 470, 160, "#fff");
    font(600, 26); text(l, x + 36, 340, muted);
    font(800, 64); text(v, x + 36, 415, ink);
  });

  box(60, 475, 960, 310, "#fff");
  font(700, 30); text("Tren rapor Semester 1–5", 96, 530, ink);
  const vals = c.semAvgs, have = vals.filter(v => v > 0);
  const min = Math.min(...have) - 1.5, max = Math.max(...have) + 1.5;
  const X = i => 130 + i * 205, Y = v => 710 - (v - min) / (max - min) * 130;
  g.strokeStyle = accent; g.lineWidth = 6; g.lineJoin = "round"; g.beginPath();
  vals.map((v, i) => ({ v, i })).filter(o => o.v > 0).forEach((o, k) => k ? g.lineTo(X(o.i), Y(o.v)) : g.moveTo(X(o.i), Y(o.v)));
  g.stroke();
  g.textAlign = "center";
  vals.forEach((v, i) => {
    font(600, 24); text("S" + (i + 1), X(i), 755, muted);
    if (v <= 0) return;
    g.fillStyle = accent; g.beginPath(); g.arc(X(i), Y(v), 10, 0, 7); g.fill();
    font(800, 24); text(fmt(v), X(i), Y(v) - 22, ink);
  });
  g.textAlign = "left";

  font(800, 32); text("Target prodi", 60, 835, ink);
  targets.forEach(({ p, tag }, i) => {
    const y = 855 + i * 140, pct = calcPct(p), k = keketatan(p);
    box(60, y, 960, 122, "#fff");
    const img = logos[i];
    if (img) {
      const r = Math.min(80 / (img.width || 80), 80 / (img.height || 80));
      const w = (img.width || 80) * r, h = (img.height || 80) * r;
      g.drawImage(img, 126 - w / 2, y + 61 - h / 2, w, h);
    } else {
      box(86, y + 21, 80, 80, accent);
      g.textAlign = "center"; font(800, 22); text((p.short || p.uni || "?").slice(0, 5), 126, y + 69, "#fff"); g.textAlign = "left";
    }
    font(800, 30); text(p.name || "Prodi", 190, y + 50, ink, 610);
    font(500, 22); text(`${tag} · ${p.short || p.uni} · DT ${nid(p.dt)} · Peminat ${nid(p.peminat)} · ${k.lbl}`, 190, y + 90, muted, 640);
    g.textAlign = "right";
    font(800, 44); text(pct + "%", 990, y + 65, accent);
    font(600, 20); text(pctLabel(pct).lbl, 990, y + 95, muted);
    g.textAlign = "left";
  });
  font(500, 22); text("Simulasi sederhana, bukan prediksi resmi SNPMB. Cek data terbaru di snpmb.id.", 60, H - 50, muted);
  return cv;
}
$("pngBtn").addEventListener("click", async () => {
  const btn = $("pngBtn");
  btn.disabled = true;
  try {
    if (document.fonts) await document.fonts.ready;
    const cv = await drawSummary();
    const blob = await new Promise(done => cv.toBlob(done, "image/png"));
    if (!blob) throw new Error("toBlob");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ringkasan-snbp.png";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    toast("Gambar disimpan");
  } catch (e) { toast("Gagal membuat gambar di browser ini"); }
  btn.disabled = false;
});

renderHistory();
renderExtras();
})();
