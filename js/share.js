/* share.js: bagikan hasil sebagai gambar (Feed 4:5 / Story 9:16). Dimuat setelah app.js. */
(function () {
"use strict";
const W = 1080, SIZES = { feed: ["Feed · 4:5", 1350], story: ["Story · 9:16", 1920] }, TYPES = { rapor: "Nilai Rapor", ras: "Rasionalisasi" };
let size = "feed", type = "ras", blob = null, job = 0;
const dlg = document.createElement("dialog");
dlg.className = "wz-sheet sh no-print"; dlg.setAttribute("aria-label", "Bagikan hasil");
const chips = (label, key, list) => `<div class="sh-row sh-opt" role="group" aria-label="${label}"><span>${label}</span>${list.map(([v, l]) => `<button type="button" class="sh-chip" data-${key}="${v}">${l}</button>`).join("")}</div>`;
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICONS = {
  share: "M12 15V3 M7.5 7.5 12 3l4.5 4.5 M5 12v8h14v-8",
  save: "M12 3a9 9 0 100 18 9 9 0 000-18z M12 7.500v9 M8.500 13l3.500 3.500 3.500-3.500",
  link: "M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1 M14 10a4 4 0 00-5.700 0l-3 3A4 4 0 0011 18.700l1-1",
  chat: "M12 3a9 9 0 00-7.800 13.500L3 21l4.600-1.200A9 9 0 1012 3z M9 9c0 3 3 6 6 6"
};
dlg.innerHTML = `<div class="sh-head"><span class="sh-grip" aria-hidden="true"></span><h3 tabindex="-1" autofocus></h3><button type="button" data-x aria-label="Tutup">×</button></div><div class="wz-sheet-body">
  ${chips("Isi", "type", Object.entries(TYPES))}${chips("Ukuran", "size", Object.entries(SIZES).map(([k, v]) => [k, v[0]]))}
  <div class="sh-stage"><img class="sh-preview" alt="Pratinjau gambar hasil"></div>
  <button type="button" class="sh-main" data-do="share">${icon(ICONS.share)}Bagikan gambar</button>
  <div class="sh-row sh-two"><button type="button" class="sh-alt" data-do="save">${icon(ICONS.save)}Simpan</button><button type="button" class="sh-alt" data-do="link">${icon(ICONS.link)}Salin tautan</button></div>
  <button type="button" class="sh-wa" data-do="wa">${icon(ICONS.chat)}Kirim ke WhatsApp</button><p class="sh-msg" role="status"></p></div>`;
document.body.append(dlg);
// geser kepala lembar ke bawah untuk menutup
const head = dlg.querySelector(".sh-head");
let startY = null, dy = 0;
head.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; startY = e.clientY; dy = 0; head.setPointerCapture(e.pointerId); });
head.addEventListener("pointermove", e => { if (startY === null) return; dy = Math.max(0, e.clientY - startY); dlg.style.transform = `translateY(${dy}px)`; });
const drop = () => { if (startY === null) return; startY = null; dlg.style.transform = ""; if (dy > 90) dlg.close(); };
head.addEventListener("pointerup", drop); head.addEventListener("pointercancel", drop);
const msg = t => dlg.querySelector(".sh-msg").textContent = t;
const url = () => location.origin.startsWith("http") ? location.origin + location.pathname : "https://rasionalisasi-snbp.vercel.app/";

// Kartu putih di atas latar abu: kepala, judul, tiga ringkasan, kotak utama, poin evaluasi, tautan
function draw() {
  const H = SIZES[size][1], cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
  const main = css.getPropertyValue("--primary").trim() || "#386036";
  const ink = "#17181a", mute = "#8a8d93", body = "#4a4d52", soft = "#f3f3f6", line = "#e6e6ea", green = "#2e7d32";
  const font = (w, s) => g.font = `${w} ${s}px Rubik, sans-serif`;
  const text = (t, x, y, s, w, col, al, max) => {
    font(w, s); g.fillStyle = col; g.textAlign = al || "left";
    t = String(t);
    if (max && g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1); t += "…"; }
    g.fillText(t, x, y);
  };
  const box = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const frame = (x, y, w, h, r) => { g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
  const rule = (x, y, w) => box(x, y, w, 2, 0, line);
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const chip = (t, x, y, bg, col, al, mark) => {
    font(500, 21);
    t = String(t);
    while (t.length > 1 && g.measureText(t).width > 290) t = t.slice(0, -2) + "…";
    const w = g.measureText(t).width + 36 + (mark ? 18 : 0), left = al === "right" ? x - w : x;
    box(left, y, w, 40, 20, bg);
    if (mark) dot(left + 21, y + 20, 5, col);
    text(t, left + (mark ? 36 : 18), y + 27, 21, 500, col);
    return w;
  };
  const logo = (x, y, s, col) => {
    g.save(); g.translate(x, y); g.scale(s / 120, s / 120); g.fillStyle = col;
    g.fill(new Path2D("M60 18 104 36 60 54 16 36ZM96 39h4v23h-4ZM30 80h14v22H30ZM53 70h14v32H53ZM76 60h14v42H76Z")); g.restore();
  };
  const tint = (x, y, w, h, r) => { g.globalAlpha = .1; box(x, y, w, h, r, main); g.globalAlpha = 1; };

  const ras = type === "ras", ctx = getAcademicCtx(), prof = window.snbpProfile.get();
  const sem = ctx.semAvgs, have = sem.filter(v => v > 0);
  const diff = have.length > 1 ? have[have.length - 1] - have[0] : 0;
  const trend = have.length < 2 ? "Tren belum tersedia" : diff > 0 ? "Tren nilai naik" : diff < 0 ? "Tren nilai menurun" : "Nilai stabil";
  const avg = ctx.overall ? fmt(ctx.overall) : "–";
  const rk = document.getElementById("bentoEligible").textContent.match(/(\d+)\s*\/\s*(\d+)/);
  const pcts = rasioData.map(p => calcPct(p)), lo = Math.min(...pcts), hi = Math.max(...pcts);

  g.fillStyle = "#e7e7ec"; g.fillRect(0, 0, W, H);
  g.translate(0, (H - 1350) / 2);  // Story: kartu yang sama, di tengah
  g.save(); g.shadowColor = "rgba(0,0,0,.10)"; g.shadowBlur = 36; g.shadowOffsetY = 10;
  box(47, 47, 986, 1260, 34, "#fff"); g.restore();

  // kepala
  logo(90, 82, 58, main);
  text("Rasionalisasi SNBP", 154, 122, 31, 800, main);
  chip("SNPMB 2027", 985, 90, soft, body, "right");
  rule(95, 157, 890);

  // judul
  text(ras ? "Rasionalisasi SNBP 2027" : "Nilai Rapor Semester 1–5", 95, 201, 24, 500, main);
  const title = !ras ? (diff > 0 ? "Nilai rapormu terus menanjak" : diff < 0 ? "Nilai rapormu perlu dikejar" : "Ringkasan nilai rapormu")
    : lo >= 70 ? "Pilihanmu tergolong kuat" : lo >= 48 ? "Pilihanmu cukup rasional" : hi >= 48 ? "Ada pilihan yang perlu dicek" : "Pertimbangkan lagi pilihanmu";
  text(title, 95, 245, 39, 700, ink, "left", 700);
  let cx = 95;
  if (!isEdited) cx += chip("Data contoh", cx, 270, "#fff4dc", "#8a5a00", "left", true) + 10;
  else cx += chip(isQuick ? "Nilai perkiraan" : "Nilai isian sendiri", cx, 270, "#eef7ee", green, "left", true) + 10;
  const prov = (loadJSON("snbp_wizard_v1", {}) || {}).prov;
  [prof.name, prov].filter(Boolean).forEach(v => { if (cx < 620) cx += chip(v, cx, 270, soft, body) + 10; });
  tint(822, 186, 148, 148, 74); logo(836, 198, 120, main);

  // tiga ringkasan
  const rows = window.tkaSummary ? window.tkaSummary() : [];
  const stats = ras ? [
    ["Rata-rata rapor", avg, trend, diff < 0 ? "#c62828" : green],
    ["Peringkat eligible", rk ? rk[1] + " / " + rk[2] : "–", rk ? "Top " + (rk[1] / rk[2] * 100).toFixed(1).replace(".", ",").replace(",0", "") + "% di sekolah" : "Belum diisi", body, rk ? 1 - (rk[1] - 1) / rk[2] : null],
    ["Skor TKA (IRT)", rasioTka, rows.length ? rows.length + " dari 5 mapel terisi" : "Dipakai dalam simulasi", mute]
  ] : [
    ["Rata-rata rapor", avg, trend, diff < 0 ? "#c62828" : green],
    ["Semester terisi", have.length + " / 5", have.length === 5 ? "Sudah lengkap" : "Belum lengkap", body, have.length / 5],
    ["Semester terbaik", have.length ? "Sem " + (sem.indexOf(Math.max(...have)) + 1) : "–", have.length ? "Rata-rata " + fmt(Math.max(...have)) : "Belum diisi", mute]
  ];
  stats.forEach(([l, v, s, col, bar], i) => {
    const x = 95 + i * 303;
    box(x, 356, 284, 135, 16, soft);
    text(l, x + 20, 388, 20, 400, mute);
    text(v, x + 20, 428, 37, 700, ink, "left", 248);
    text(s, x + 20, 461, 18, 500, col, "left", 248);
    if (bar != null) { box(x + 20, 473, 244, 7, 4, line); box(x + 20, 473, Math.max(8, 244 * bar), 7, 4, main); }
  });

  // kotak utama
  frame(95, 514, 890, 405, 24);
  text(ras ? "Pilihan prodi incaran" : "Rata-rata per semester", 124, 555, 25, 700, ink);
  text(ras ? "Peluang simulasi" : "Skala 0–100", 956, 554, 20, 400, mute, "right");
  rule(124, 576, 832);
  let note, warn = false;
  if (ras) {
    rasioData.slice(0, 2).forEach((p, i) => {
      const py = 576 + i * 141, pct = pcts[i], x = PRODI_DB.find(q => q.id === p.preset);
      if (i) rule(124, py, 832);
      dot(143, py + 45, 19, i ? "#e9e9ee" : main);
      text(i + 1, 143, py + 52, 20, 700, i ? ink : "#fff", "center");
      const [bg, col] = pct >= 70 ? ["#e8f5e9", green] : pct >= 48 ? ["#fff4dc", "#8a5a00"] : ["#fdecec", "#c62828"];
      const lbl = pctLabel(pct).lbl, w = chip(pct + "% · " + lbl[0] + lbl.slice(1).toLowerCase(), 956, py + 25, bg, col, "right", true);
      text(dispName(p), 178, py + 44, 27, 700, ink, "left", 756 - w);
      text(p.uni || "", 178, py + 78, 21, 400, body, "left", 778);
      text(`Daya tampung ${Number(p.dt).toLocaleString("id-ID")}  ·  Peminat ${Number(p.peminat).toLocaleString("id-ID")}${x && x.src === 2 ? " (perkiraan)" : ""}`, 178, py + 110, 19, 400, mute, "left", 778);
    });
    warn = rasioData.length > 1 && keketatan(rasioData[1]).ratio > keketatan(rasioData[0]).ratio;
    note = warn ? "Keketatan Pilihan 2 lebih tinggi daripada Pilihan 1." : "Urutan pilihan sudah sesuai tingkat keketatan.";
  } else {
    const low = Math.min(70, ...have.map(v => Math.floor(v / 10) * 10));
    sem.forEach((v, i) => {
      const x = 156 + i * 164, h = v > 0 ? Math.max(6, (v - low) / (100 - low) * 170) : 4;
      g.globalAlpha = v > 0 && i < 4 ? .35 : 1;
      box(x, 808 - h, 110, h, [12, 12, 0, 0], v > 0 ? main : line);
      g.globalAlpha = 1;
      text(v > 0 ? fmt(v) : "–", x + 55, 794 - h, 23, 700, ink, "center");
      text("Sem " + (i + 1), x + 55, 840, 20, 500, mute, "center");
    });
    note = have.length ? `Tertinggi ${fmt(Math.max(...have))}  ·  Terendah ${fmt(Math.min(...have))}` : "Isi nilai rapor untuk melihat grafik.";
  }
  if (warn) box(120, 859, 840, 44, 12, "#fdecec"); else box(120, 859, 840, 44, 12, "#eef7ee");
  text(note, 540, 888, 20, 500, warn ? "#c62828" : green, "center", 800);

  // poin utama evaluasi
  box(95, 941, 890, 196, 20, soft);
  text("Poin utama evaluasi", 124, 982, 23, 700, ink);
  text("Diskusikan dengan guru BK", 956, 981, 18, 400, mute, "right");
  let points;
  if (ras) points = [
    `Rapor (${avg}): ${trend.toLowerCase()}.`,
    rk ? `Peringkat eligible ${rk[1]} dari ${rk[2]} siswa.` : "Peringkat eligible belum diisi.",
    "Keketatan: " + rasioData.map((p, i) => `Pilihan ${i + 1} ${keketatan(p).lbl.toLowerCase()} (1:${Math.round(keketatan(p).ratio)})`).join(", ") + "."
  ]; else {
    const best = subjects.map(s => [s.name, calcSubjectAvg(s)]).filter(s => s[1] > 0).sort((a, b) => b[1] - a[1]);
    points = best.length ? [
      "Mapel terkuat: " + best.slice(0, 3).map(s => `${s[0]} ${fmt(s[1])}`).join(", ") + ".",
      `Perlu ditingkatkan: ${best[best.length - 1][0]} ${fmt(best[best.length - 1][1])}.`,
      `Rapor (${avg}): ${trend.toLowerCase()}.`
    ] : ["Belum ada nilai rapor yang diisi."];
  }
  points.forEach((t, i) => { dot(131, 1014 + i * 40, 5, "#4caf50"); text(t, 150, 1022 + i * 40, 20, 400, body, "left", 806); });

  text("Angka peluang hanya simulasi, bukan prediksi resmi. Cek data di snpmb.id.", 95, 1170, 18, 400, mute, "left", 890);
  rule(95, 1190, 890);
  text("Rasionalisasi pilihan SNBP-mu gratis di", 95, 1228, 22, 400, body);
  text(url().replace(/^https?:\/\//, "").replace(/\/(index\.html)?$/, ""), 95, 1265, 24, 700, main, "left", 890);
  return cv;
}
async function refresh() {
  const mine = ++job; blob = null; msg("Menyiapkan gambar…");
  dlg.querySelector("h3").textContent = type === "ras" ? "Bagikan hasil rasionalisasi" : "Bagikan hasil rapor";
  dlg.querySelectorAll("[data-type],[data-size]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.type || b.dataset.size) === (b.dataset.type ? type : size)));
  try {
    await Promise.all([400, 500, 700, 800].map(w => document.fonts.load(w + " 30px Rubik"))).catch(() => {});
    const out = await new Promise(r => draw().toBlob(r, "image/png"));
    if (mine !== job) return;
    blob = out;
    const img = dlg.querySelector(".sh-preview"); URL.revokeObjectURL(img.src); img.src = URL.createObjectURL(blob); msg("");
  } catch (e) { msg("Gambar gagal dibuat di browser ini."); }
}
const fileName = () => `snbp-${type}-${size}.png`;
function save() {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName(); a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000); msg("Gambar diunduh.");
}
dlg.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.hasAttribute("data-x")) return dlg.close();
  if (b.dataset.type) { type = b.dataset.type; return refresh(); }
  if (b.dataset.size) { size = b.dataset.size; return refresh(); }
  const act = b.dataset.do;
  if (act === "wa") return window.open("https://wa.me/?text=" + encodeURIComponent("Cek peluang SNBP-mu: " + url()), "_blank", "noopener");
  if (act === "link") return navigator.clipboard.writeText(url()).then(() => msg("Tautan disalin."), () => msg(url()));
  if (!blob) return;
  if (act === "save") return save();
  const file = new File([blob], fileName(), { type: "image/png" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], text: "Cek peluang SNBP-mu: " + url() }); }
    catch (err) { if (err.name !== "AbortError") save(); }
  } else save();
});
const open = document.createElement("button");
open.type = "button"; open.className = "btn btn-primary"; open.id = "shareBtn"; open.textContent = "Bagikan Hasil";
open.addEventListener("click", () => { dlg.showModal(); refresh(); });
document.getElementById("sumPrintBtn").before(open);
})();
