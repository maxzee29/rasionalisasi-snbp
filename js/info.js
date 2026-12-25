/* info.js: panduan SNBP 2027 di beranda. Ketentuan per paparan SNPMB 15 Des 2026; perbarui bila panitia mengubahnya. */
(function () {
"use strict";
const card = (title, body) => `<div class="card info-card"><h3>${title}</h3>${body}</div>`;
const chips = a => `<div class="info-chips">${a.map(x => `<span>${x}</span>`).join("")}</div>`;
const quota = [["A", 40], ["B", 30], ["C / lainnya", 20]].map(([k, v]) => `<div class="info-bar"><span>${k}</span><i><b style="width:${v * 2}%"></b></i><strong>${v}%</strong></div>`).join("");
// hbar([label, nilai, teks]): batang mendatar relatif terhadap nilai maksimum
const hbar = (rows, max) => rows.map(([k, v, t]) => `<div class="info-bar wide"><span>${k}</span><i><b style="width:${Math.max(2, v / max * 100)}%"></b></i><strong>${t}</strong></div>`).join("");
const rank = [29.82, 23.87, 21.62, 20.68, 20.19, 19.70, 19.22, 19.28, 19.98];
const rankChart = `<div class="info-rank">${rank.map((v, i) => `<div><em>${v.toFixed(1).replace(".", ",")}</em><b style="height:${v * 4}px"></b><span>${i * 5}–${i * 5 + 5}</span></div>`).join("")}</div>`;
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
  + card(`Nilai TKA <span class="info-badge">Syarat wajib</span>`, chips(["Bahasa Indonesia", "Matematika", "Bahasa Inggris", "Mapel pilihan 1", "Mapel pilihan 2"]))
  + `<h2>Data tahun lalu</h2>`
  + card("Lolos lewat pilihan ke berapa?", hbar([["Pilihan 1", 91.4, "91%"], ["Pilihan 2", 8.6, "9%"]], 100) + "<p>Dari yang lolos di PTN akademik, SNBP 2026.</p>")
  + card("Tingkat diterima menurut peringkat di sekolah", rankChart + "<p>Sumbu bawah: kelompok peringkat teratas (%). Angka atas: persen pendaftar yang diterima, SNBP 2025. Bukan peluang pribadimu.</p>")
  + card("Dari eligible sampai lolos, SNBP 2026", hbar([["Eligible", 987248, "987.248"], ["Mendaftar", 806242, "806.242"], ["Lolos akademik", 155543, "155.543"], ["Lolos vokasi", 23438, "23.438"]], 987248))
  + `<h2>Pertanyaan seputar SNBP</h2>${faq}<p class="info-src">Diperbarui 25 Desember 2026. Selalu cek <a href="https://snpmb.id" target="_blank" rel="noopener">snpmb.id</a> untuk ketentuan resmi.</p>`;
document.getElementById("tab-home").append(box);
})();
