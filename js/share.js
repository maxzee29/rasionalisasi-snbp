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

// Logo kampus untuk kartu rasionalisasi. Lewat file:// gambar lokal membuat canvas tidak bisa diekspor, jadi pakai inisial.
const logoCache = {};
const loadLogos = () => Promise.all(rasioData.map(p => {
  const key = logoIdx(p);
  if (!key || !LOGO_PATHS[key] || logoCache[key] || location.protocol === "file:") return null;
  return new Promise(done => { const i = new Image(); i.onload = () => { logoCache[key] = i; done(); }; i.onerror = done; i.src = LOGO_PATHS[key]; });
}));

function drawRas() {
  const story = size === "story", H = SIZES[size][1];
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), css = getComputedStyle(document.documentElement);
  const main = css.getPropertyValue("--primary").trim() || "#386036";
  const ink = "#171717", mute = "#6b7076", soft = "#f2f3f5", line = "#e6e7ea";
  const font = (w, s) => g.font = `${w} ${s}px Rubik, sans-serif`;
  const text = (t, x, y, s, w, col, al, max) => {
    font(w, s); g.fillStyle = col; g.textAlign = al || "left";
    t = String(t);
    if (max && g.measureText(t).width > max) { while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1); t += "…"; }
    g.fillText(t, x, y);
  };
  const box = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const chip = (t, x, y, bg, col, al, mark) => {
    font(500, 24);
    const w = g.measureText(t).width + 40 + (mark ? 22 : 0), left = al === "right" ? x - w : x;
    box(left, y, w, 46, 23, bg);
    if (mark) dot(left + 25, y + 23, 6, col);
    text(t, left + (mark ? 42 : 20), y + 31, 24, 500, col);
    return w;
  };
  const mark = (x, y, s, col) => {
    g.save(); g.translate(x, y); g.scale(s / 120, s / 120); g.fillStyle = col;
    g.fill(new Path2D("M60 18 104 36 60 54 16 36ZM96 39h4v23h-4ZM30 80h14v22H30ZM53 70h14v32H53ZM76 60h14v42H76Z")); g.restore();
  };

  // latar
  g.fillStyle = main; g.fillRect(0, 0, W, H);
  const shade = g.createLinearGradient(0, 0, W, H);
  shade.addColorStop(0, "rgba(255,255,255,.10)"); shade.addColorStop(1, "rgba(0,0,0,.10)");
  g.fillStyle = shade; g.fillRect(0, 0, W, H);
  g.globalAlpha = .07; mark(690, -80, 520, "#fff"); mark(-150, H - 440, 500, "#fff"); g.globalAlpha = 1;

  // kepala
  const head = story ? 188 : 84, cardY = head + (story ? 102 : 90), cardH = story ? 1140 : 960;
  box(56, head, 60, 60, 14, "#fff"); mark(56, head, 60, main);
  text("Rasionalisasi SNBP", 134, head + 43, 40, 700, "#fff");
  chip("SNPMB 2027", 1024, head + 7, "rgba(255,255,255,.18)", "#fff", "right");
  g.save(); g.shadowColor = "rgba(0,0,0,.18)"; g.shadowBlur = 40; g.shadowOffsetY = 16;
  box(48, cardY, 984, cardH, 40, "#fff"); g.restore();

  // judul
  const prof = window.snbpProfile.get(), ctx = getAcademicCtx();
  const pcts = rasioData.map(p => calcPct(p)), lo = Math.min(...pcts), hi = Math.max(...pcts);
  const title = lo >= 70 ? "Pilihanmu tergolong kuat" : lo >= 48 ? "Pilihanmu cukup rasional" : hi >= 48 ? "Ada pilihan yang perlu dicek" : "Pertimbangkan lagi pilihanmu";
  let y = cardY;
  text("Rasionalisasi SNBP 2027", 96, y + 64, 26, 500, main);
  text(title, 96, y + 112, 42, 700, ink, "left", 740);
  text([prof.name, prof.school].filter(Boolean).join(" · ") || "Calon Mahasiswa", 96, y + 152, 24, 400, mute, "left", 740);
  if (!isEdited) chip("DATA CONTOH", 96, y + 168, "#fde68a", "#713f12");
  else chip(isQuick ? "Nilai per mapel perkiraan" : "Nilai isian sendiri", 96, y + 168, "#eef4ee", main, "left", true);
  dot(914, y + 118, 70, "#eef4ee"); mark(854, y + 56, 120, main);

  // tiga ringkasan
  y += 238;
  const sem = ctx.semAvgs.filter(v => v > 0), diff = sem.length > 1 ? sem[sem.length - 1] - sem[0] : 0;
  const trend = sem.length < 2 ? "Tren belum tersedia" : diff > 0 ? "Tren nilai naik" : diff < 0 ? "Tren nilai menurun" : "Nilai stabil";
  const rk = document.getElementById("bentoEligible").textContent.match(/(\d+)\s*\/\s*(\d+)/);
  const top = rk ? (rk[1] / rk[2] * 100).toFixed(1).replace(".", ",").replace(",0", "") : "";
  [["Rata-rata rapor", ctx.overall ? fmt(ctx.overall) : "–", trend, diff < 0 ? "#c62828" : "#2e7d32"],
   ["Peringkat eligible", rk ? rk[1] + " / " + rk[2] : "–", rk ? "Top " + top + "% di sekolah" : "Belum diisi", mute],
   ["Skor TKA (IRT)", rasioTka, "Dipakai dalam simulasi", mute]].forEach(([l, v, s, col], i) => {
    const x = 96 + i * 301;
    box(x, y, 286, 136, 18, soft);
    text(l, x + 22, y + 36, 22, 400, mute);
    text(v, x + 22, y + 86, 42, 700, ink, "left", 244);
    text(s, x + 22, y + 118, 20, 500, col, "left", 244);
  });

  // pilihan prodi + logo kampus
  y += 156;
  const tight = rasioData.length > 1 && keketatan(rasioData[1]).ratio > keketatan(rasioData[0]).ratio;
  const boxH = 70 + rasioData.length * 160 + 72;
  g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.roundRect(96, y, 888, boxH, 24); g.stroke();
  text("Pilihan prodi incaran", 124, y + 46, 28, 500, ink);
  text("Peluang simulasi", 956, y + 45, 22, 400, mute, "right");
  rasioData.forEach((p, i) => {
    const py = y + 70 + i * 160, pct = pcts[i], x = PRODI_DB.find(q => q.id === p.preset);
    box(124, py, 832, 2, 0, line);
    g.strokeStyle = line; g.lineWidth = 2; g.beginPath(); g.roundRect(124, py + 30, 92, 92, 20); g.stroke();
    const img = logoCache[logoIdx(p)];
    if (img) {
      const iw = img.naturalWidth || 72, ih = img.naturalHeight || 72, r = Math.min(72 / iw, 72 / ih);
      g.drawImage(img, 170 - iw * r / 2, py + 76 - ih * r / 2, iw * r, ih * r);
    } else text((p.short || p.uni || "?").trim().slice(0, 4).toUpperCase(), 170, py + 84, 22, 800, main, "center", 80);
    dot(130, py + 36, 19, i ? "#e9eaed" : main);
    text(i + 1, 130, py + 44, 22, 700, i ? ink : "#fff", "center");
    text(dispName(p), 240, py + 56, 32, 700, ink, "left", 716);
    text(p.uni || "", 240, py + 94, 24, 400, ink, "left", 716);
    const [bg, col] = pct >= 70 ? ["#e8f5e9", "#2e7d32"] : pct >= 48 ? ["#fff4dc", "#8a5a00"] : ["#fdecec", "#c62828"];
    const lbl = pctLabel(pct).lbl, w = chip(pct + "% · " + lbl[0] + lbl.slice(1).toLowerCase(), 956, py + 106, bg, col, "right", true);
    text(`Daya tampung ${Number(p.dt).toLocaleString("id-ID")} · Peminat ${Number(p.peminat).toLocaleString("id-ID")}${x && x.src === 2 ? " (perkiraan)" : ""}`, 240, py + 136, 21, 400, mute, "left", 700 - w);
  });
  const by = y + boxH - 64;
  box(120, by, 840, 48, 12, tight ? "#fdecec" : "#eef4ee");
  text(tight ? "Keketatan Pilihan 2 lebih tinggi daripada Pilihan 1." : rasioData.length > 1 ? "Keketatan Pilihan 2 tidak melebihi Pilihan 1." : "Cek lagi data prodi sebelum mendaftar.",
    540, by + 32, 23, 500, tight ? "#c62828" : main, "center", 800);
  y += boxH + 20;

  // poin evaluasi (hanya Story, Feed tidak cukup tinggi)
  if (story) {
    box(96, y, 888, 190, 24, soft);
    text("Poin utama evaluasi", 124, y + 46, 26, 700, ink);
    const kk = rasioData.map((p, i) => `Pilihan ${i + 1} ${keketatan(p).lbl.toLowerCase()} (1:${Math.round(keketatan(p).ratio)})`).join(", ");
    [`Rapor ${ctx.overall ? fmt(ctx.overall) : "–"}: ${trend.toLowerCase()}.`,
     rk ? `Peringkat eligible ${rk[1]} dari ${rk[2]} siswa (top ${top}%).` : "Peringkat eligible belum diisi.",
     `Keketatan: ${kk}.`].forEach((t, i) => {
      dot(132, y + 84 + i * 40, 6, main);
      text(t, 154, y + 92 + i * 40, 23, 400, ink, "left", 800);
    });
    y += 210;
  }
  box(96, cardY + cardH - 62, 888, 2, 0, line);
  text("Angka peluang hanya simulasi, bukan prediksi resmi. Cek data di snpmb.id.", 96, cardY + cardH - 24, 22, 400, mute, "left", 888);

  // ajakan
  const foot = cardY + cardH;
  text("Cek peluang SNBP-mu gratis di", 540, foot + (story ? 74 : 48), 30, 500, "#fff", "center");
  const by2 = foot + (story ? 100 : 68);
  font(700, 30);
  const link = url().replace(/^https?:\/\//, "").replace(/\/(index\.html)?$/, ""), lw = Math.min(800, g.measureText(link).width + 80);
  box(540 - lw / 2, by2, lw, 66, 33, "#fff");
  text(link, 540, by2 + 43, 30, 700, main, "center", lw - 60);
  if (story) text("Gratis tanpa akun · SNBP 2027", 540, by2 + 114, 24, 400, "rgba(255,255,255,.85)", "center");
  return cv;
}

function draw() {
  if (type === "ras") return drawRas();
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
  text("Rata-rata rapor semester 1–5", 96, y + 82, 42, 700, ink);
  text([prof.name, prof.school].filter(Boolean).join(" · ") || "Calon Mahasiswa", 96, y + 128, 28, 400, mute, "left", 880);
  text("Rata-rata keseluruhan", 96, y + 200, 28, 400, mute);
  text(ctx.overall ? fmt(ctx.overall) : "–", 96, y + 300, 104, 800, main);
  {
    const sem = ctx.semAvgs, have = sem.filter(v => v > 0), low = Math.min(70, ...have.map(v => Math.floor(v / 10) * 10));
    [0, .5, 1].forEach(f => { const gy = y + 820 - f * 380; box(150, gy, 830, 2, 0, "#e4e5e8"); text(Math.round(low + f * (100 - low)), 96, gy + 8, 24, 400, mute); });
    sem.forEach((v, i) => {
      const x = 185 + i * 160, h = v > 0 ? Math.max(6, (v - low) / (100 - low) * 380) : 0;
      box(x, y + 820 - h, 96, h, [14, 14, 0, 0], i === 4 ? main : "#cfd2d6");
      text(v > 0 ? fmt(v) : "–", x + 48, y + 804 - h, 30, 700, ink, "center");
      text("Sem " + (i + 1), x + 48, y + 862, 26, 500, mute, "center");
    });
    if (have.length) { box(96, y + 884, 888, 52, 16, soft); text(`Tertinggi ${fmt(Math.max(...have))}  ·  Terendah ${fmt(Math.min(...have))}`, 540, y + 920, 26, 500, ink, "center"); }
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
    if (type === "ras") await loadLogos();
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
