/* onboarding.js: wizard "Analisis SNBP" (intro + 5 langkah). Dimuat setelah app.js. */
(function () {
"use strict";
const DONE = "snbpOnboardingDone", KEY = "snbp_wizard_v1";
const $ = id => document.getElementById(id);
const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const opt = (a, pre) => a.map(v => [String(v), (pre || "") + v]);
const LISTS = {
  akred: [["A", "Akreditasi A"], ["B", "Akreditasi B"], ["C", "Akreditasi C"], ["-", "Belum Terakreditasi"]],
  prov: opt("Aceh,Sumatera Utara,Sumatera Barat,Riau,Kepulauan Riau,Jambi,Sumatera Selatan,Kepulauan Bangka Belitung,Bengkulu,Lampung,DKI Jakarta,Banten,Jawa Barat,Jawa Tengah,DI Yogyakarta,Jawa Timur,Bali,Nusa Tenggara Barat,Nusa Tenggara Timur,Kalimantan Barat,Kalimantan Tengah,Kalimantan Selatan,Kalimantan Timur,Kalimantan Utara,Sulawesi Utara,Gorontalo,Sulawesi Tengah,Sulawesi Barat,Sulawesi Selatan,Sulawesi Tenggara,Maluku,Maluku Utara,Papua,Papua Barat,Papua Barat Daya,Papua Selatan,Papua Tengah,Papua Pegunungan".split(",")),
  sem: opt([1, 2, 3, 4, 5], "Semester "),
  tingkat: opt(["Sekolah", "Kabupaten", "Provinsi", "Nasional", "Internasional"])
};
const TITLES = ["Informasi Sekolah", "Input Prestasi", "Pilih Jenis Sekolah", "Input Nilai", "Pilih Program Studi"];
const HINTS = [
  ["Petunjuk pengisian untuk siswa SMA", "Isi nilai akhir rapor semester 1–5 sesuai mapel yang kamu ambil, skala 0–100."],
  ["Petunjuk Pengisian untuk siswa Aliyah/Pesantren", "Isi nilai mapel umum yang tersedia sesuai rapor madrasah, skala 0–100. Mapel yang tidak ada boleh dikosongkan."],
  ["Petunjuk Pengisian untuk siswa SMK", "Isi nilai mapel umum yang sesuai dengan rapormu. Mapel kejuruan belum tersedia di kalkulator ini."]
];
const ART = '<svg class="wz-art" viewBox="0 0 200 130" aria-hidden="true"><circle cx="100" cy="62" r="60" fill="var(--primary-soft)"/><rect x="45" y="30" width="110" height="72" rx="8" fill="var(--bg-card)" stroke="var(--primary)" stroke-width="4"/><path d="M30 108h140" stroke="var(--primary)" stroke-width="7" stroke-linecap="round"/><path d="M62 88V70M76 88V58M90 88V76" stroke="var(--primary-light)" stroke-width="8"/><path d="M106 82l13-15 10 8 17-25" fill="none" stroke="var(--primary)" stroke-width="4" stroke-linecap="round"/></svg>';
const BOX = '<svg class="wz-art" viewBox="0 0 200 110" aria-hidden="true"><path d="M50 62l20-28h60l20 28z" fill="var(--bg-input)"/><rect x="50" y="58" width="100" height="46" rx="10" fill="var(--primary-soft)"/><path d="M85 80h30" stroke="var(--primary-muted)" stroke-width="7" stroke-linecap="round"/><path d="M80 56c55-25 30-52 12-35s25 35 55-12" fill="none" stroke="var(--border)" stroke-width="4" stroke-linecap="round"/></svg>';

const dlg = document.createElement("dialog"), sheet = document.createElement("dialog");
dlg.className = "wz no-print"; sheet.className = "wz-sheet no-print";
dlg.setAttribute("aria-label", "Analisis SNBP");
document.body.append(dlg, sheet);

let d, n = 0, sub = false, prevN = -1;
const persist = () => store.set(KEY, JSON.stringify(d));
function load() {
  d = Object.assign({ prov: "", sem: "", punya: "", jenis: "", list: [], picks: [], camp: [] }, loadJSON(KEY, {}));
  const p = window.snbpProfile.get();
  d.name = p.name || ""; d.school = p.school || ""; d.akred = p.akred || d.akred || "";
  if (!d.picks.length && store.get("snbp_onboarded_v1") === "true")
    d.picks = rasioData.map(x => x.preset).filter(id => window.snbpTarget.db().some(y => y.id === id));
}
const filled = i => isEdited && subjects.some(s => s.s[i] !== null);
const hasTka = () => [0, 1, 2, 3, 4].some(i => $("tka" + i).value.trim());
const ready = () => [true, d.akred && d.prov && d.sem, sub ? d.list.length : d.punya, d.jenis, [0, 1, 2, 3, 4].some(filled), d.picks[0]][n];

const drop = (key, label, val) => `<div class="wz-field"><span class="cp-label">${label}</span><button type="button" class="cp-trigger wz-dd" data-dd="${key}" aria-expanded="false"><span class="cp-text"><strong>${esc((LISTS[key].find(o => o[0] === val) || [0, "Pilih"])[1])}</strong></span><span aria-hidden="true">▾</span></button><div class="wz-menu" role="listbox" hidden>${LISTS[key].map(o => `<button type="button" class="cp-opt" role="option" aria-selected="${o[0] === val}" data-set="${key}" data-val="${esc(o[0])}">${esc(o[1])}</button>`).join("")}</div></div>`;
const radio = (key, val, label) => `<label class="wz-radio"><input type="radio" name="wz-${key}" data-radio="${key}" value="${val}"${d[key] === val ? " checked" : ""}><span>${label}</span></label>`;
const action = (label, act, done, arg) => `<button type="button" class="wz-card" data-act="${act}" data-arg="${arg == null ? "" : arg}"><span>${label}</span><b aria-label="${done ? "Edit" : "Tambah"}">${done ? "✎" : "+"}</b></button>`;

function body() {
  if (n === 0) return `${ART}<h2 tabindex="-1">Hi!, ${esc(d.name || "Calon Mahasiswa")}!</h2><p>Kamu akan mulai menganalisis nilai rapormu, sediakan data-data berikut terlebih dahulu.</p>
    ${window.snbpProfile.get().name ? "" : `<input class="wz-input" id="wzName" maxlength="40" placeholder="Nama panggilan (opsional)" aria-label="Nama panggilan" value="${esc(d.name)}">`}
    <ul class="wz-info"><li>Nilai rapor semester 1–5</li><li>Akreditasi Sekolah</li><li>Data prestasimu (jika ada)</li></ul>
    ${HINTS.map((h, i) => `<details class="wz-acc"><summary><b>${i + 1}</b>${h[0]}</summary><p>${h[1]}</p></details>`).join("")}`;
  if (n === 1) return drop("akred", "Pilihlah akreditasi sekolahmu saat ini", d.akred) + drop("prov", "Provinsi Asal Sekolah", d.prov) + drop("sem", "Semester Saat Ini", d.sem);
  if (n === 2 && !sub) return `<p>Apakah kamu pernah mendapatkan sertifikat? Jika pernah, pilih pilihan 'punya prestasi', dan jika tidak pilih pilihan 'tidak punya prestasi'.</p>${radio("punya", "ya", "Punya Prestasi")}${radio("punya", "tidak", "Tidak Punya Prestasi")}`;
  if (n === 2) return (d.list.length ? d.list.map((x, i) => `<div class="wz-card"><span>${esc(x.nama)}<small>${esc([x.juara, x.tingkat, x.tahun].filter(Boolean).join(" · "))}</small></span><span><button type="button" data-act="pres" data-arg="${i}" aria-label="Edit">✎</button><button type="button" data-act="del" data-arg="${i}" aria-label="Hapus">×</button></span></div>`).join("")
    : `${BOX}<h3>Belum ada prestasi</h3><p>Tambahkan 3 prestasi terbaik yang kamu miliki dengan klik tombol tambah prestasi.</p>`) + (d.list.length < 3 ? '<button type="button" class="wz-btn wz-mid" data-act="pres">+ Tambah Prestasi</button>' : "");
  if (n === 3) return `<p>Pilihlah jenis sekolah kamu saat ini</p>${radio("jenis", "SMA", "SMA")}${radio("jenis", "SMK", "SMK")}${radio("jenis", "MA", "ALIYAH/PESANTREN")}${d.jenis ? `<label class="wz-field"><span class="cp-label">Nama sekolah (opsional)</span><input class="wz-input" id="wzSchool" maxlength="60" placeholder="Contoh: SMAN 1 Bandung" value="${esc(d.school)}"></label>` : ""}`;
  if (n === 4) {
    const sems = [0, 1, 2, 3, 4].filter(filled);
    return (sems.length || hasTka() ? "" : `${BOX}<h3>Belum Ada Nilai</h3>`) + `<p>Lengkapi semua nilai <strong>Tes Kemampuan Akademik (wajib untuk SNBP 2027) dan Rapor</strong> kamu dari semester 1 hingga semester 5</p>`
      + action("Tes Kemampuan Akademik", "tka", hasTka()) + action("Nilai Rapor", "rapor", false) + sems.map(i => action("Semester " + (i + 1), "rapor", true, i)).join("")
      + (sems.length ? "" : '<button type="button" class="wz-later" data-act="later">Isi nanti</button>');
  }
  const trig = (id, label) => `<div class="cp-field"><span class="cp-label">${label}</span><button type="button" class="cp-trigger" id="${id}" aria-haspopup="dialog" aria-expanded="false" aria-controls="cpDlg"><span class="cp-logo" aria-hidden="true"></span><span class="cp-text"><strong></strong><small></small></span><svg class="icon cp-chevron" viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg></button></div>`;
  return `<p>Pilih 2 program studi dari PTN impianmu. Kamu bisa memilih program studi yang berbeda dengan jurusanmu di sekolah. Nilaimu akan dikonversi sesuai program studi pilihanmu.</p>`
    + [0, 1].map(i => `<div class="wz-target"><h3>${i ? "Pilihan 2 (opsional)" : "Pilihan 1 (utama)"}</h3>${trig("wzC" + i, "Universitas")}${trig("wzP" + i, "Fakultas / Prodi")}</div>`).join("");
}
function targets() {
  if (n !== 5) return;
  const db = window.snbpTarget.db();
  [0, 1].forEach(i => {
    const hit = db.find(x => x.id === d.picks[i]);
    if (hit) d.camp[i] = hit.c;
    window.snbpPicker.campus("wzC" + i, () => d.camp[i] || "", k => { if (k !== d.camp[i]) { d.camp[i] = k; d.picks[i] = ""; } persist(); redraw(); });
    window.snbpPicker.prodi("wzP" + i, d.camp[i], () => d.picks[i] || "", d.picks[1 - i], k => { d.picks[i] = k; persist(); redraw(); });
  });
}
const logos = root => root.querySelectorAll("[data-logo]").forEach(e => paintLogo(e, e.dataset.logo, CAMPUS_MAP[e.dataset.logo].short));

const C = 2 * Math.PI * 34;
function render(focus) {
  const slide = n !== prevN;
  dlg.innerHTML = `<header>${n ? '<button type="button" data-act="close" aria-label="Tutup">×</button>' : "<span></span>"}<h1>Analisis SNBP</h1></header>
    <main class="${slide ? "wz-slide" : ""}">${n ? `<div class="wz-head"><div class="wz-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34"/><circle class="wz-arc" cx="40" cy="40" r="34" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - Math.max(prevN, 0) / 5)}"/></svg><b>${n}/5</b></div><h2 tabindex="-1">${TITLES[n - 1]}</h2></div>` : ""}${body()}</main>
    <footer>${n ? '<button type="button" class="wz-btn soft" data-act="back">Kembali</button>' : ""}<button type="button" class="wz-btn" data-act="next"${ready() ? "" : " disabled"}>${n === 0 ? "Mulai Pengisian" : n === 5 ? "Lihat Hasil" : "Lanjut"}</button></footer>`;
  logos(dlg); targets();
  const arc = dlg.querySelector(".wz-arc");
  if (arc) { arc.getBoundingClientRect(); arc.style.strokeDashoffset = C * (1 - n / 5); }
  prevN = n;
  if (focus) { const h = dlg.querySelector("h2"); if (h) h.focus({ preventScroll: true }); }
}
const go = (step, s) => { n = step; sub = !!s; render(true); dlg.querySelector("main").scrollTop = 0; };
const redraw = () => { const top = dlg.querySelector("main").scrollTop; render(); dlg.querySelector("main").scrollTop = top; };

function openSheet(title, html, save) {
  sheet.innerHTML = `<header><h3>${title}</h3><button type="button" data-x aria-label="Tutup">×</button></header><div class="wz-sheet-body">${html}</div><p class="wz-err" role="alert"></p>${save ? '<button type="button" class="wz-btn" data-save>Simpan</button>' : ""}`;
  sheet.querySelector("[data-x]").onclick = () => sheet.close();
  if (save) sheet.querySelector("[data-save]").onclick = () => { const err = save(); if (err) sheet.querySelector(".wz-err").textContent = err; else { sheet.close(); persist(); redraw(); } };
  logos(sheet);
  sheet.showModal();
}
const field = (id, label, val, extra) => `<label class="wz-field"><span class="cp-label">${label}</span><input class="wz-input" id="${id}" value="${esc(val)}" autocomplete="off" ${extra || ""}></label>`;
const read = id => $(id).value.trim();

function presSheet(i) {
  const x = Object.assign({ nama: "", tingkat: "Sekolah", juara: "", tahun: "" }, d.list[i]);
  openSheet("Prestasi", field("wzPn", "Nama Prestasi", x.nama, 'maxlength="80"') + drop("tingkat", "Tingkat", x.tingkat) + field("wzPj", "Peringkat/Juara", x.juara, 'maxlength="30"') + field("wzPt", "Tahun", x.tahun, 'inputmode="numeric" maxlength="4"'), () => {
    const y = { nama: read("wzPn"), tingkat: sheet.querySelector('[data-set="tingkat"][aria-selected="true"]').dataset.val, juara: read("wzPj"), tahun: read("wzPt") };
    if (!y.nama) return "Nama prestasi wajib diisi.";
    if (y.tahun && !/^20\d\d$/.test(y.tahun)) return "Tahun harus 4 angka, misalnya 2025.";
    if (i == null) d.list.push(y); else d.list[i] = y;
  });
}
function tkaSheet() {
  const pil = Array.from($("tkaSel3").options).filter(o => o.value).map(o => [o.value, o.label]);
  LISTS.p3 = LISTS.p4 = pil;
  const names = ["Bahasa Indonesia", "Matematika", "Bahasa Inggris"];
  openSheet("Tes Kemampuan Akademik", [0, 1, 2, 3, 4].map(i => (i < 3 ? "" : drop("p" + i, "Mapel pilihan " + (i - 2), $("tkaSel" + i).value)) + field("wzT" + i, (i < 3 ? names[i] : "Skor mapel pilihan " + (i - 2)) + " (200–800)", $("tka" + i).value, 'inputmode="decimal" maxlength="6"')).join(""), () => {
    const sel = i => { const o = sheet.querySelector(`[data-set="p${i}"][aria-selected="true"]`); return o ? o.dataset.val : ""; };
    for (let i = 0; i < 5; i++) {
      const t = read("wzT" + i).replace(",", ".");
      if (t && !(t >= 200 && t <= 800)) return "Skor harus 200–800.";
      if (t && i > 2 && !sel(i)) return "Pilih mapel pilihannya dulu.";
    }
    if (sel(3) && sel(3) === sel(4)) return "Mapel pilihan tidak boleh sama.";
    // tulis lewat kontrol #tkaCard supaya logika app.js yang menyimpan & menghitung
    [3, 4].forEach(i => { const e = $("tkaSel" + i); e.value = ""; e.dispatchEvent(new Event("change")); });
    [3, 4].forEach(i => { const e = $("tkaSel" + i); e.value = sel(i); e.dispatchEvent(new Event("change")); });
    [0, 1, 2, 3, 4].forEach(i => { const e = $("tka" + i); e.value = read("wzT" + i); e.dispatchEvent(new Event("input")); });
  });
}
function raporSheet(i) {
  const base = isEdited ? subjects : copyDemo();
  const rows = base.map((s, j) => [s, j]).filter(r => r[0].mask[i] === "1");
  openSheet("Nilai Semester " + (i + 1), rows.map(([s, j]) => field("wzR" + j, esc(s.name), isEdited && s.s[i] !== null ? s.s[i] : "", 'inputmode="decimal" maxlength="5"')).join("")
    + field("wzNew", "Mapel lain yang belum ada (opsional)", "", 'maxlength="40"') + field("wzNewV", "Nilai mapel lain", "", 'inputmode="decimal" maxlength="5"'), () => {
    const vals = rows.map(([, j]) => { const t = read("wzR" + j).replace(",", "."); return t === "" ? null : Number(t); });
    if (vals.some(v => v !== null && !(v >= 0 && v <= 100))) return "Nilai harus angka 0 sampai 100.";
    const name = read("wzNew"), t = read("wzNewV").replace(",", "."), nv = Number(t);
    if ((name || t) && !(name && t && nv >= 0 && nv <= 100)) return "Isi nama mapel lain beserta nilainya (0 sampai 100).";
    if (name && base.some(s => s.name.toLowerCase() === cleanName(name).toLowerCase())) return "Mata pelajaran itu sudah ada.";
    if (!isEdited && !name && vals.every(v => v === null)) return "Isi minimal satu nilai.";
    if (!isEdited) { subjects = copyDemo(); subjects.forEach(s => s.s = [null, null, null, null, null]); }
    rows.forEach(([, j], k) => subjects[j].s[i] = vals[k]);
    if (name) { const err = addSubject(name); if (err) return err; subjects[subjects.length - 1].s[i] = nv; }
    saveSubjects(false); updateKPIs(); renderTable(); renderCharts(); window.refreshAll();
  });
}
function pickSemester() {
  openSheet("Pilih Semester", [0, 1, 2, 3, 4].map(i => `<button type="button" class="cp-opt" data-s="${i}">Semester ${i + 1}${filled(i) ? " ✓" : ""}</button>`).join(""));
  sheet.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { sheet.close(); raporSheet(+b.dataset.s); });
}
function close(finished) {
  persist(); store.set(DONE, "true"); store.set("snbp_onboarded_v1", "true");
  const p = { name: d.name, school: d.school };
  if (d.akred) p.akred = d.akred === "-" ? "" : d.akred;
  window.snbpProfile.set(p);
  if (finished) { window.snbpTarget.apply(d.picks); window.refreshAll(); switchTab("home"); }
  dlg.classList.add("leaving");
  setTimeout(() => { dlg.close(); dlg.classList.remove("leaving"); document.body.style.overflow = ""; }, 320);
}
function open() {
  load(); n = 0; sub = false; prevN = -1;
  document.body.style.overflow = "hidden";
  render(); dlg.showModal();
}

// dropdown kustom (dipakai di wizard dan sheet)
function onDrop(e, root) {
  const dd = e.target.closest("[data-dd]"), set = e.target.closest("[data-set]");
  root.querySelectorAll("[data-dd]").forEach(b => { const show = b === dd && b.nextElementSibling.hidden; b.nextElementSibling.hidden = !show; b.setAttribute("aria-expanded", show); });
  if (!set) return;
  const box = set.closest(".wz-field");
  box.querySelectorAll("[data-set]").forEach(o => o.setAttribute("aria-selected", o === set));
  box.querySelector("strong").textContent = set.textContent;
  if (root === dlg) { d[set.dataset.set] = set.dataset.val; persist(); dlg.querySelector('[data-act="next"]').disabled = !ready(); }
}
sheet.addEventListener("click", e => onDrop(e, sheet));
dlg.addEventListener("click", e => {
  onDrop(e, dlg);
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, i = b.dataset.arg ? +b.dataset.arg : null;
  if (a === "close") close(false);
  else if (a === "back") { if (n === 3 && d.punya === "ya") go(2, true); else if (sub) go(2); else go(n - 1); }
  else if (a === "next") { if (n === 5) close(true); else if (n === 2 && !sub && d.punya === "ya") go(2, true); else go(n + 1); }
  else if (a === "later") go(5);
  else if (a === "pres") presSheet(i);
  else if (a === "del") { d.list.splice(i, 1); persist(); redraw(); }
  else if (a === "tka") tkaSheet();
  else if (a === "rapor") { if (i === null) pickSemester(); else raporSheet(i); }
});
dlg.addEventListener("change", e => { const k = e.target.dataset.radio; if (k) { d[k] = e.target.value; persist(); if (k === "jenis") redraw(); else dlg.querySelector('[data-act="next"]').disabled = !ready(); } });
dlg.addEventListener("input", e => { if (e.target.id === "wzName") d.name = e.target.value.trim(); if (e.target.id === "wzSchool") d.school = e.target.value.trim(); });
dlg.addEventListener("cancel", e => { e.preventDefault(); close(false); });

$("profRedo").addEventListener("click", () => { $("profileDlg").close(); open(); });
if (store.get(DONE) !== "true" && store.get("snbp_onboarded_v1") !== "true") open();
})();
