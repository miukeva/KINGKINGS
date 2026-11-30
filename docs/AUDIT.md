# Tahap 0 — Audit dan Perencanaan

Dokumen ini merangkum audit awal sebelum implementasi, sesuai GDD bagian 18
dan 21. Keputusan teknis di sini sudah disetujui sebelum kode ditulis.

## 1. Kondisi proyek saat audit

- `D:\KINGKINGS` **kosong**: tidak ada engine, kode, aset, atau konfigurasi.
- Satu-satunya sumber desain adalah `D:\Kingdom_Simulation_GDD.md`.
- Tidak ada sistem yang sudah berjalan, sehingga tidak ada kode/aset lama yang
  perlu dipertahankan atau ditimpa.
- `git` tidak terpasang di mesin; versi proyek tidak dikelola lewat repository.

## 2. Lingkungan

| Komponen | Kondisi                                                 |
| -------- | ------------------------------------------------------- |
| OS       | Windows                                                 |
| Node.js  | v24.20.0                                                |
| npm      | 11.19.0                                                 |
| CPU      | AMD Ryzen 3 7320U (4 core / 8 thread, kelas hemat daya) |
| RAM      | 5,7 GB                                                  |
| GPU      | Radeon 610M (integrated)                                |
| Python   | hanya stub Microsoft Store (tidak dipakai)              |

Konsekuensi: hindari engine/editor berat, build yang lambat, dan aset 3D.
Simulasi harus ringan di CPU dan renderer harus hemat memori.

## 3. Keputusan teknologi

**TypeScript + Vite 6 + Canvas 2D + DOM UI.**

Alasan:

1. Perangkat lemah: tidak perlu editor/engine besar; Vite dev server ringan.
2. Simulasi murni TypeScript mudah diuji headless (Vitest) dan deterministik.
3. Canvas 2D cukup untuk peta isometrik 2.5D dan pixel art 32×16.
4. DOM lebih tepat untuk panel data padat (daftar karakter, tooltip, modal)
   daripada menggambar UI di canvas.
5. Satu bahasa untuk simulasi, render, dan UI; iterasi cepat.

Alternatif yang dipertimbangkan: Godot 4 (cocok untuk game, tetapi menambah
runtime/editor dan memisahkan logika dari pengujian web) dan Unity (terlalu
berat untuk perangkat target dan untuk vertical slice).

Keputusan desain lain yang sudah disetujui:

- Peta isometrik 2.5D, tile 32×16 px.
- Pixel art buatan tangan secara gaya, digambar prosedural saat runtime agar
  tidak ada aset biner pada tahap ini.
- Bahasa UI: Indonesia. Identifier kode: Inggris.
- Nama "Sungai Hijau" dipakai sebagai nama permukiman placeholder yang jelas.

## 4. Arsitektur yang disarankan

Tiga lapisan dengan arah dependensi satu arah:

```
data/  →  sim/  →  render/ + ui/  →  main.ts
```

- `sim/` tidak boleh mengimpor DOM, Canvas, atau `ui/`.
- `render/` dan `ui/` hanya membaca `World`; aksi pemain masuk lewat fungsi
  simulasi (mis. `placeBuilding`, `assignWorker`).
- Semua angka gameplay berada di `data/` (bangunan, resource, sifat, skill),
  bukan tersebar sebagai konstanta di sistem.

Rincian ada di `ARCHITECTURE.md`.

## 5. Risiko teknis dan mitigasi

| Risiko                        | Dampak                                   | Mitigasi                                                                            |
| ----------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------- |
| Ledakan kompleksitas AI       | Sulit di-debug, perilaku tidak konsisten | AI rule-based sederhana; satu keputusan per jam; alasan aktivitas ditampilkan di UI |
| Sistem tidak saling terhubung | Fitur terasa palsu                       | Setiap panel membaca state simulasi; tidak ada angka dummy                          |
| UI terlalu padat              | Sulit dibaca di layar kecil              | Panel bisa disembunyikan (M), layout responsif, detail per subjek                   |
| Scope terlalu besar           | Tahap 1 tidak selesai                    | Batas lingkup ditulis di README/help; hanya Tahap 1 yang dibuat                     |
| Save/load tidak konsisten     | Progres rusak                            | Format JSON berversi, validasi saat muat, tes round-trip + divergensi 12 jam        |
| Performa di perangkat lemah   | Frame drop                               | Satu peta 34×30, 12 karakter, refresh DOM per jam, Canvas 2D                        |
| Determinisme                  | Bug sulit direproduksi                   | RNG ber-seed disimpan di save; tes membandingkan dua dunia                          |
| Aset seni                     | Waktu produksi besar                     | Pixel art prosedural, mudah diganti nanti                                           |
| Saldo ekonomi                 | Pasar/gudang mentok terlalu cepat        | Angka di `data/`, mudah di-tuning; panel aliran ekonomi membantu diagnosis          |

Catatan lingkungan: npm memperingatkan bahwa install script esbuild tidak
disetujui, tetapi `vite build` tetap berjalan normal.

## 6. Rencana file yang dibuat

```
package.json, tsconfig.json, vite.config.ts, index.html
src/main.ts, src/style.css
src/data/{buildings,resources,traits,skills,names}.ts
src/sim/{types,world,map,characters,ai,pathfinding,production,economy,
         construction,jobs,journal,simulation,save}.ts
src/sim/core/{clock,rng}.ts
src/render/{art,camera,renderer}.ts
src/ui/{app,context,dom,topbar,leftPanel,rightPanel,detailPanels,
        buildBar,notifications,modals}.ts
tests/sim.test.ts
docs/{AUDIT,ARCHITECTURE,ROADMAP}.md
README.md
```

Urutan implementasi: data → map/clock/RNG → karakter & kebutuhan → ekonomi &
produksi → konstruksi & pekerjaan → save/load → render → UI → pengujian →
dokumentasi.

## 7. Kriteria pengujian Tahap 1

Kriteria selesai GDD dan status verifikasinya:

| Kriteria                              | Status | Bukti                                                       |
| ------------------------------------- | ------ | ----------------------------------------------------------- |
| Karakter dapat menjalankan pekerjaan  | Lulus  | Pekerja berjalan ke bangunan, produksi hanya saat hadir     |
| Produksi menambah stok                | Lulus  | Tes ladang + verifikasi UI 1 hari                           |
| Konsumsi mengurangi stok              | Lulus  | Tes makan roti/gandum + stok turun di UI                    |
| Kebutuhan berubah sesuai kondisi      | Lulus  | Decay per jam, tidur memulihkan energi, tes invarian        |
| Pemain dapat melihat penyebab masalah | Lulus  | Panel penyebab kepuasan, status produksi, catatan, kronik   |
| Save/load mengembalikan keadaan benar | Lulus  | Tes round-trip dan divergensi 12 jam; diuji juga di browser |

Pengujian tambahan: determinisme seed, produksi di luar jam kerja, kapasitas
gudang, penempatan bangunan tidak valid, penolakan versi save, dan invarian
stok/kebutuhan.
