# Rasionalisasi SNBP 2027

Dashboard untuk memperkirakan posisi dan peluang SNBP dari nilai rapor Semester 1–5, pilihan PTN–prodi, dan simulasi TKA. Berjalan sepenuhnya di browser; data disimpan di `localStorage` perangkatmu.

**Live demo:** https://rasionalisasi-snbp.vercel.app/

> Semua angka peluang adalah simulasi sederhana, **bukan prediksi resmi SNPMB**. Data daya tampung, peminat, dan nilai minimal sebagian berupa referensi atau perkiraan. Cek selalu di [snpmb.id](https://snpmb.id) dan laman resmi kampus.

## Fitur

- Input nilai rapor 18 mapel (edit langsung, impor CSV / tempel Excel, ekspor CSV) dengan panduan 2 slide, isian per semester, dan layar Hasil Rapor
- Rata-rata, grafik tren, peringkat mapel, dan cek konsistensi
- Rasionalisasi Pilihan 1 & 2: peluang, rasio keketatan, urutan pilihan, rincian TPB ITB
- Nilai TKA 2026 dan slider simulasi IRT 200–800
- What-If Semester 5 (+0 sampai +5) dengan peringkat rekomendasi real-time
- Perbandingan side-by-side hingga 3 prodi
- Riwayat skenario pilihan prodi (simpan & muat ulang)
- Simpan ringkasan sebagai gambar PNG, cetak/PDF, cadangan & pulihkan data (JSON)
- Tema terang/gelap, warna aksen, liquid glass, dropdown kustom, pintasan melayang di HP
- Menghormati `prefers-reduced-motion`

## Struktur

```
├── index.html
├── css/
│   ├── base.css          # variabel, tema, tipografi, reset
│   ├── components.css    # kartu, tombol, dropdown, tabel, liquid glass, intro, floating bar
│   └── animations.css    # keyframes, transisi, progress bar, shimmer, reduced-motion
├── js/
│   ├── data-ptn.js       # data PTN/prodi, rincian TPB, path logo
│   ├── ui-effects.js     # animateNumber, shimmer, toast, <ui-select>
│   └── app.js            # state, kalkulasi, intro, CSV, fitur interaktif
├── scripts/optimize-logos.py
└── assets/logos/         # WebP maks. 256px (+ 1 SVG)
```

## Menjalankan secara lokal

Tanpa build step. Jalankan server statis dari folder proyek:

```bash
python -m http.server 8000
# buka http://localhost:8000
```

Membuka `index.html` langsung (`file://`) juga bisa, tetapi logo pada gambar ekspor diganti inisial karena batasan keamanan canvas.

## Optimasi logo

Taruh PNG/JPG baru di `assets/logos/`, lalu:

```bash
pip install Pillow
python scripts/optimize-logos.py            # buat .webp
python scripts/optimize-logos.py --delete   # sekaligus hapus sumbernya
```

Daftarkan path logo baru di `LOGO_PATHS` (`js/data-ptn.js`).

## Tech stack

HTML5 · CSS3 modular · Vanilla JavaScript (tanpa framework/dependensi) · Python Pillow
