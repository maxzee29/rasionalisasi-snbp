// Tambahan: indikator peluang berwarna, label data, rekomendasi alternatif
(() => {
  const anchor = document.querySelector(".rasio-result");
  if (!anchor) return;
  const box = document.createElement("div");
  box.id = "extrasBox";
  box.style.cssText = "display:grid;gap:10px;margin-top:12px";
  anchor.after(box);
  const E = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const N = n => Number(n).toLocaleString("id-ID");
  const tone = v => v >= 70 ? ["Aman", "✓", "#2e8b57"] : v >= 48 ? ["Waspada", "!", "var(--warning)"] : ["Berisiko", "✕", "var(--danger)"];
  const svg = d => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:5px"><path d="${d}"/></svg>`;
  const ICON = { "Pilihan aman": "M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z M8.500 12l2.500 2.500 4.500-5", "Pilihan seimbang": "M12 4v16 M7 20h10 M4 7h16 M4 7l-2.500 6a3 3 0 005 0z M20 7l-2.500 6a3 3 0 005 0z", "Pilihan ambisius": "M3 20l7-12 4 6 2-3 5 9z M10 8V3l5 1.500-5 1.500" };
  let logos = [];
  const card = (title, p, v, extra = "") => {
    const n = logos.push(p) - 1;
    const [t, i, c] = tone(v);
    return `<div style="border:1px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:12px;padding:12px 14px">
      ${extra}<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><div class="campus-logo-md" data-x="${n}" style="flex:none"></div><strong style="flex:1;min-width:0">${E(title)}</strong>
      <span style="background:color-mix(in srgb,${c} 16%,transparent);color:${c};border-radius:8px;padding:2px 10px;font-size:.8rem;font-weight:600;white-space:nowrap">${i} ${t}</span></div>
      <div style="display:flex;align-items:center;gap:10px;margin:8px 0 4px"><div style="flex:1;height:8px;border-radius:4px;background:color-mix(in srgb,currentColor 10%,transparent)"><div style="width:${v}%;height:8px;border-radius:4px;background:${c}"></div></div><b style="color:${c}">${v}%</b></div>
      <small style="color:var(--text-muted)">Kuota ${N(p.dt)} · Peminat ${N(p.peminat)}</small></div>`;
  };
  const dataLabel = p => {
    const x = PRODI_DB.find(d => d.id === p.preset);
    if (!x) return "Data bawaan atau isian manual, belum diverifikasi.";
    if (Number(p.dt) !== x.dt || Number(p.peminat) !== x.peminat) return "Kuota/peminat sudah diubah manual.";
    const src = ["USU", "UPI"].includes(x.c) ? "Kuota SNBP 2026 & peminat terakhir (data SNPMB via analitica.id)."
      : ["Kuota SNBP 2026 & peminat 2025 (cermin data SNPMB).", "Sebagian angka dari data lebih lama.", "Angka perkiraan, wajib dicek."][x.src];
    return `${src} Nilai rapor minimal (${x.minRapor}) adalah PERKIRAAN, bukan angka resmi.`;
  };
  // Rumpun jurusan: urutan penting, aturan yang lebih khusus di atas
  const RUMPUN = [
    ["Kedokteran & Kesehatan", /kedokteran|dokter|higiene|keperawatan|farmasi|gizi|kesehatan|kebidanan|fisioterapi|radiolog/i],
    ["Kependidikan", /pendidikan|pgsd|pgpaud|pg paud|pjkr|bimbingan|kepelatihan|keolahragaan|^pkn$/i],
    ["Kebumian & Kelautan", /fitb|geolog|geodesi|geofisik|geomatika|geograf|meteorolog|klimatolog|oseanograf|kebumian|pertambangan|perminyakan|metalurgi|kelautan|survei|kartografi/i],
    ["Komputer & Informasi", /informatika|komputer|sistem informasi|teknologi informasi|perangkat lunak|data|stei|kecerdasan|multimedia/i],
    ["Pertanian, Pangan & Hayati", /pertanian|agro|pangan|ternak|peternakan|perikanan|perairan|kehutanan|hutan|tanah|hortikultura|biolog|hayati|sith|hewan|veteriner|akuakultur|proteksi tanaman|silvikultur/i],
    ["Seni, Desain & Arsitektur", /desain|seni|arsitektur|musik|film|kriya|fsrd|sappk|perencanaan wilayah|\bpwk\b/i],
    ["Teknik", /teknik|teknologi|rekayasa|fti|ftsl|ftmd|fttm|mekatronika|industri(?! pariwisata)|instrumentasi|otomasi|telekomunikasi|manufaktur/i],
    ["MIPA", /matematika|fisika|kimia|statistik|aktuaria|astronomi|fmipa|mipa/i],
    ["Ekonomi & Bisnis", /ekonomi|akuntansi|manajemen|bisnis|keuangan|perbankan|kewirausahaan|pariwisata|sbm|pajak|pemasaran|logistik/i],
    ["Sosial, Hukum & Politik", /hukum|politik|sosiolog|sosial|komunikasi|administrasi|hubungan internasional|psikolog|antropolog|kriminolog|pemerintahan|perpustakaan|jurnalis/i],
    ["Bahasa & Budaya", /sastra|bahasa|sejarah|filsafat|arkeolog|budaya|linguistik|etnomusik/i]
  ];
  const DEKAT = { "Kebumian & Kelautan": ["Teknik", "MIPA"], "Komputer & Informasi": ["Teknik", "MIPA"], "Teknik": ["Komputer & Informasi", "MIPA"], "MIPA": ["Komputer & Informasi"] };
  const rumpun = name => (RUMPUN.find(([, re]) => re.test(name)) || [""])[0];
  const render = () => {
    const p = rasioData[rasioActiveIdx];
    logos = [];
    let html = card(dispName(p), p, calcPct(p)) + `<small style="color:var(--text-muted)">ⓘ ${E(dataLabel(p))}</small>`;
    const bidang = rumpun(p.name || dispName(p));
    html += `<strong>Alternatif ${bidang ? "rumpun " + E(bidang) : "jurusan serupa"}</strong>`;
    if (!(getAcademicCtx().overall > 0)) html += `<small>Isi nilai rapor dulu untuk melihat rekomendasi.</small>`;
    else if (!bidang) html += `<small>Rumpun prodi ini belum dikenali, jadi belum ada rekomendasi.</small>`;
    else {
      const list = PRODI_DB.filter(x => x.id !== p.preset && x.name !== p.name)
        .map(x => ({ x, g: rumpun(x.name), v: calcPct({ ...x, preset: x.id, sup: [...x.sup] }), r: x.dt / x.peminat }))
        .filter(a => a.g === bidang || (DEKAT[bidang] || []).includes(a.g));
      const jarak = a => a.g === bidang ? 0 : 1;
      [["Pilihan aman", a => a.v >= 70, (a, b) => a.r - b.r],
       ["Pilihan seimbang", a => a.v >= 48 && a.v < 70, (a, b) => a.r - b.r],
       ["Pilihan ambisius", a => a.v < 48, (a, b) => b.v - a.v || b.r - a.r]].forEach(([label, ok, sort]) => {
        const a = list.filter(ok).sort((x, y) => jarak(x) - jarak(y) || sort(x, y))[0];
        html += a ? card(`${a.x.name} · ${CAMPUS_MAP[a.x.c].short}`, { ...a.x, preset: a.x.id, short: CAMPUS_MAP[a.x.c].short, uni: CAMPUS_MAP[a.x.c].uni }, a.v, `<small style="display:block;margin-bottom:8px;color:var(--text-muted)">${svg(ICON[label])}${label}${jarak(a) ? " · bidang terdekat: " + E(a.g) : ""}</small>`)
          : `<small style="color:var(--text-muted)">${label}: belum ada yang cocok.</small>`;
      });
      html += `<small style="color:var(--text-muted)">Peluang adalah simulasi, bukan jaminan lolos.</small>`;
    }
    box.innerHTML = html;
    box.querySelectorAll("[data-x]").forEach(el => setLogoBox(el, logos[el.dataset.x]));
  };
  const base = updateRasioUI;
  updateRasioUI = function (...args) { const out = base.apply(this, args); render(); return out; };
  render();
})();

// Ikon vektor dekoratif pada judul bagian yang belum punya ikon
(() => {
  const P = {
    grafik: "M4 20V4 M4 20h16 M8 16v-5 M12 16V8 M16 16v-7",
    nilai: "M6 3h9l4 4v14H6z M15 3v4h4 M9 12h7 M9 16h7",
    target: "M12 3a9 9 0 100 18 9 9 0 000-18z M12 8a4 4 0 100 8 4 4 0 000-8z M12 12h.01",
    jadwal: "M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5",
    orang: "M12 4a4 4 0 100 8 4 4 0 000-8z M4 21c1-5 4-7 8-7s7 2 8 7",
    data: "M12 3v12 M7 10l5 5 5-5 M5 21h14",
    cek: "M4 12l5 5L20 6",
    lampu: "M9 18h6 M10 21h4 M12 3a6 6 0 00-4 10.500c1 1 1 1.500 1 2.500h6c0-1 0-1.500 1-2.500A6 6 0 0012 3z"
  };
  const RULES = [[/jadwal|timeline|tanggal|hitung mundur/i, "jadwal"], [/grafik|tren|analisis|konsistensi|perbandingan|banding/i, "grafik"],
    [/nilai|rapor|mapel|semester|sertifikat|prestasi/i, "nilai"], [/target|prodi|pilihan|peluang|rasional|kampus|ptn|kuota/i, "target"],
    [/profil|sekolah|eligible|peringkat|konsul|bk/i, "orang"], [/data|ekspor|impor|cadangan|ringkasan|unduh|bagikan/i, "data"], [/checklist|syarat|dokumen/i, "cek"]];
  const decorate = () => document.querySelectorAll(".tab-panel h2, .tab-panel h3, .tab-panel h4, .tab-panel summary").forEach(h => {
    if (h.classList.contains("rr-big") || h.querySelector("svg, img, h2, h3, h4") || h.previousElementSibling?.matches("svg, img") || h.closest("#extrasBox")) return;
    const text = h.textContent.trim();
    if (!text) return;
    const key = (RULES.find(([re]) => re.test(text)) || [0, "lampu"])[1];
    // bungkus ikon + teks judul jadi satu, agar tata letak flex tidak bergeser
    const node = document.createTreeWalker(h, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim() ? 1 : 3 }).nextNode();
    const wrap = document.createElement("span");
    node.replaceWith(wrap);
    wrap.append(node);
    wrap.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:inline-block;vertical-align:-.18em;margin-right:.4em;flex:none"><path d="${P[key]}"/></svg>`);
  });
  decorate();
  // judul yang dirender ulang oleh aplikasi diberi ikon lagi
  let wait;
  new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(decorate, 150); }).observe(document.body, { childList: true, subtree: true });
})();
