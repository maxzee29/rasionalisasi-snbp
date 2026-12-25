/* info.js: panduan SNBP 2027 di beranda. Ketentuan per paparan SNPMB 15 Des 2026; perbarui bila panitia mengubahnya. */
(function () {
"use strict";
const card = (title, body) => `<div class="card info-card"><h3>${title}</h3>${body}</div>`;
const chips = a => `<div class="info-chips">${a.map(x => `<span>${x}</span>`).join("")}</div>`;
const quota = [["A", 40], ["B", 30], ["C / lainnya", 20]].map(([k, v]) => `<div class="info-bar"><span>${k}</span><i><b style="width:${v * 2}%"></b></i><strong>${v}%</strong></div>`).join("");
// [label, keterangan, mulai, selesai]
const dates = [["29 Des 2026", "Pengumuman kuota sekolah (sanggah s.d. 15 Jan)", "2026-12-29"], ["4 Jan – 1 Feb 2027", "Sekolah mengisi PDSS", "2027-01-04", "2027-02-01"], ["13 Jan – 16 Feb 2027", "Registrasi akun SNPMB siswa", "2027-01-13", "2027-02-16"], ["2 – 16 Feb 2027", "Pendaftaran SNBP", "2027-02-02", "2027-02-16"], ["30 Mar 2027", "Pengumuman hasil SNBP", "2027-03-30"]];
const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
const timeline = dates.map(([l, t, a, z]) => `<li class="${today > (z || a) ? "done" : today >= a ? "now" : ""}"><b>${l}</b><span>${t}</span></li>`).join("");
const faq = [
  ["Apa itu rasionalisasi SNBP?", "Membandingkan nilai rapor dan prestasimu dengan daya tampung serta peminat prodi tujuan, supaya pilihanmu realistis. Hasilnya perkiraan, bukan penentu kelulusan."],
  ["Apakah TKA wajib?", "Ya. Untuk SNBP 2027 siswa harus punya nilai TKA lengkap. Panitia belum mencantumkan nilai minimal, dan TKA tidak disebut sebagai komponen berbobot."],
  ["Berapa prodi yang bisa dipilih?", "Maksimal dua prodi dari satu atau dua PTN. Jika memilih dua, salah satunya harus di PTN yang seprovinsi dengan sekolahmu. Jika satu, bebas provinsinya."],
  ["Kalau tidak lolos SNBP?", "Masih ada UTBK-SNBT (pendaftaran 29 Maret – 5 April 2027) dan seleksi mandiri PTN."]
].map(([q, a]) => `<details class="card info-faq"><summary>${q}</summary><p>${a}</p></details>`).join("");
const box = document.createElement("div");
box.className = "info no-print";
box.innerHTML = `<h2>Panduan SNBP 2027</h2>`
  + card("Komponen penilaian", `<div class="info-split"><div><b>Min. 50%</b><span>Rata-rata rapor semua mapel</span></div><div><b>Maks. 50%</b><span>Maks. 2 mapel pendukung, portofolio, dan/atau prestasi</span></div></div><p>Komposisi pastinya ditentukan tiap PTN.</p>`)
  + card("Kuota eligible per akreditasi", quota + "<p>+5% jika sekolah mengisi PDSS dengan e-Rapor lengkap.</p>")
  + card("Nilai TKA (syarat wajib)", chips(["Bahasa Indonesia", "Matematika", "Bahasa Inggris", "Mapel pilihan 1", "Mapel pilihan 2"]))
  + card("Jadwal SNBP 2027", `<ol class="info-time">${timeline}</ol>`)
  + `<h2>Pertanyaan seputar SNBP</h2>${faq}<p class="info-src">Diperbarui 25 Desember 2026. Selalu cek <a href="https://snpmb.id" target="_blank" rel="noopener">snpmb.id</a> untuk ketentuan resmi.</p>`;
document.getElementById("tab-home").append(box);
})();
