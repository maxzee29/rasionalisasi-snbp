/* share.js: bagikan hasil sebagai gambar (Feed 4:5 / Story 9:16). Dimuat setelah app.js. */
(function () {
"use strict";
const W = 1080, SIZES = { feed: ["Feed · 4:5", 1350], story: ["Story · 9:16", 1920] }, TYPES = { rapor: "Nilai Rapor", ras: "Rasionalisasi" };
let size = "story", type = "rapor", blob = null, job = 0;
const dlg = document.createElement("dialog");
dlg.className = "wz-sheet sh no-print"; dlg.setAttribute("aria-label", "Bagikan hasil");
const chips = (key, list) => `<div class="sh-row">${list.map(([v, l]) => `<button type="button" class="sh-chip" data-${key}="${v}">${l}</button>`).join("")}</div>`;
dlg.innerHTML = `<header><h3>Bagikan hasil</h3><button type="button" data-x aria-label="Tutup">×</button></header><div class="wz-sheet-body">
  ${chips("type", Object.entries(TYPES))}${chips("size", Object.entries(SIZES).map(([k, v]) => [k, v[0]]))}
  <img class="sh-preview" alt="Pratinjau gambar hasil">
  <button type="button" class="wz-btn" data-do="share">Bagikan gambar</button>
  <div class="sh-row"><button type="button" class="wz-btn soft" data-do="save">Simpan</button><button type="button" class="wz-btn soft" data-do="link">Salin tautan</button></div>
  <button type="button" class="sh-wa" data-do="wa">Kirim tautan ke WhatsApp</button><p class="sh-msg" role="status"></p></div>`;
document.body.append(dlg);
const msg = t => dlg.querySelector(".sh-msg").textContent = t;
const url = () => location.origin.startsWith("http") ? location.origin + location.pathname : "https://rasionalisasi-snbp.vercel.app/";

function draw() {
  const H = SIZES[size][1], cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
  const main = css.getPropertyValue("--primary").trim() || "#386036";
  const text = (t, x, y, s, w, col, al, max) => {
    g.font = `${w} ${s}px Rubik, sans-serif`; g.fillStyle = col; g.textAlign = al || "left";
    t = String(t); if (max) while (t.length > 2 && g.measureText(t).width > max) t = t.slice(0, -2) + "…";
    g.fillText(t, x, y);
  };
  const box = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  g.fillStyle = main; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,.08)";
  [[980, 100, 300], [60, H - 80, 260]].forEach(c => { g.beginPath(); g.arc(c[0], c[1], c[2], 0, 7); g.fill(); });
  const top = (H - 1260) / 2;
  box(56, top + 14, 68, 68, 16, "#fff");
  g.save(); g.translate(56, top + 14); g.scale(68 / 120, 68 / 120); g.fillStyle = main;
  g.fill(new Path2D("M60 18 104 36 60 54 16 36ZM96 39h4v23h-4ZM30 80h14v22H30ZM53 70h14v32H53ZM76 60h14v42H76Z")); g.restore();
  text("Rasionalisasi SNBP", 144, top + 64, 46, 700, "#fff");
  text("SNBP 2027", 1024, top + 60, 28, 500, "#fff", "right");
  box(48, top + 100, 984, 1000, 40, "#fff");
  const ink = "#171717", mute = "#666a70", soft = "#f2f3f5", y = top + 100;
  const prof = window.snbpProfile.get(), ctx = getAcademicCtx();
  text(type === "rapor" ? "Rata-rata rapor semester 1–5" : "Hasil rasionalisasi pilihanku", 96, y + 82, 42, 700, ink);
  text([prof.name, prof.school].filter(Boolean).join(" · ") || "Calon Mahasiswa", 96, y + 128, 28, 400, mute, "left", 880);
  text("Rata-rata keseluruhan", 96, y + 200, 28, 400, mute);
  text(ctx.overall ? fmt(ctx.overall) : "–", 96, y + 300, 104, 800, main);
  if (type === "rapor") {
    const sem = ctx.semAvgs, have = sem.filter(v => v > 0), low = Math.min(70, ...have.map(v => Math.floor(v / 10) * 10));
    [0, .5, 1].forEach(f => { const gy = y + 820 - f * 380; box(150, gy, 830, 2, 0, "#e4e5e8"); text(Math.round(low + f * (100 - low)), 96, gy + 8, 24, 400, mute); });
    sem.forEach((v, i) => {
      const x = 185 + i * 160, h = v > 0 ? Math.max(6, (v - low) / (100 - low) * 380) : 0;
      box(x, y + 820 - h, 96, h, [14, 14, 0, 0], i === 4 ? main : "#cfd2d6");
      text(v > 0 ? fmt(v) : "–", x + 48, y + 804 - h, 30, 700, ink, "center");
      text("Sem " + (i + 1), x + 48, y + 862, 26, 500, mute, "center");
    });
    if (have.length) { box(96, y + 884, 888, 52, 16, soft); text(`Tertinggi ${fmt(Math.max(...have))}  ·  Terendah ${fmt(Math.min(...have))}`, 540, y + 920, 26, 500, ink, "center"); }
  } else {
    rasioData.forEach((p, i) => {
      const py = y + 350 + i * 230, pct = calcPct(p), x = PRODI_DB.find(q => q.id === p.preset);
      box(96, py, 888, 206, 24, soft);
      text("Pilihan " + (i + 1), 128, py + 48, 26, 500, mute);
      text(dispName(p), 128, py + 96, 36, 700, ink, "left", 610);
      text(p.uni || "", 128, py + 138, 28, 400, mute, "left", 610);
      if (x) text(`Daya tampung ${x.dt} · Peminat ${x.peminat}${x.src === 2 ? " (perkiraan)" : ""}`, 128, py + 178, 24, 400, mute, "left", 610);
      text(pct + "%", 952, py + 108, 68, 800, main, "right");
      text("peluang " + pctLabel(pct).lbl.toLowerCase(), 952, py + 150, 26, 500, mute, "right");
    });
    text("Posisi eligible: " + (document.getElementById("bentoEligible").textContent.trim() || "Belum diisi"), 96, y + 862, 30, 500, ink, "left", 888);
  }
  if (!isEdited) { box(600, y + 214, 384, 68, 34, "#fde68a"); text("DATA CONTOH", 792, y + 259, 32, 800, "#713f12", "center"); }
  text("Angka peluang hanya simulasi, bukan prediksi resmi.", 540, top + 1076, 22, 400, mute, "center");
  text("Cek peluang SNBP-mu gratis di", 540, top + 1162, 32, 500, "#fff", "center");
  box(190, top + 1188, 700, 72, 36, "#fff");
  text(url().replace(/^https?:\/\//, "").replace(/\/(index\.html)?$/, ""), 540, top + 1235, 30, 700, main, "center", 650);
  return cv;
}
async function refresh() {
  const mine = ++job; blob = null; msg("Menyiapkan gambar…");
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
