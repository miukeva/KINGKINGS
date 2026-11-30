# KINGKINGS

[![GitHub](https://img.shields.io/badge/GitHub-miukeva%2FKINGKINGS-181717?logo=github)](https://github.com/miukeva/KINGKINGS)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)

Simulasi kerajaan abad pertengahan yang berfokus pada karakter, ekonomi, dan
kehidupan permukiman. Proyek ini adalah **vertical slice Tahap 1** dari GDD:
satu permukiman kecil yang benar-benar berjalan, bukan seluruh konsep kerajaan.

Status saat ini: **Tahap 1 selesai dan dapat dimainkan** (peta, waktu, karakter,
kebutuhan, pekerjaan, rumah, ladang, rantai pangan, penyimpanan, konstruksi,
kepuasan, kronik, dan save/load).

## Pembaruan terbaru (grafik, UI, dan mekanik)

**Grafik**

- Bangunan tidak lagi saling menutupi: tata letak awal diberi jarak, bangunan tinggi wajib menyisakan 1 petak kosong dari bangunan tinggi lain (ladang, alun-alun, dan jalan dikecualikan), urutan gambar memakai titik depan lahan, dan bangunan/pohon yang menutupi warga, bangunan terpilih, atau hantu penempatan otomatis memudar (mode tembus pandang, tombol `Tab`).
- Empat musim dengan palet tanah, pohon, dan ladang berbeda; hujan, salju, daun gugur, kelopak bunga; bayangan awan lembut; tepi peta berbentuk tebing diorama.
- Konstruksi bertahap (bangunan "naik" dari bawah), debu tukang, teks mengambang produksi, ledakan cahaya saat selesai, dan api saat kebakaran.

**Mekanik**

- Musim (8 hari per musim) memengaruhi hasil ladang, laju lapar, dan kayu bakar; cuaca menyuburkan atau menghambat ladang.
- Peristiwa dengan pilihan (pedagang, panen, pengungsi, tikus, perampok, kebakaran, festival, tukang ahli, kemarau); waktu berhenti sampai dijawab.
- Pasar (beli/jual dengan harga harian dan musiman) dan Menara Jaga (mengurangi kerugian perampok dan api).
- Titah Raja: 13 tujuan berurutan dengan hadiah. Kebijakan pajak Ringan/Normal/Berat. Efek sementara (pesta, kemarau, kedinginan).

**UI**: chip musim dan cuaca, widget Titah, minimap yang bisa diklik, modal peristiwa dan pasar, panel Musim & Kebijakan Pajak.

Simpanan lama tetap bisa dimuat (field baru memakai nilai bawaan).

## Menjalankan

Prasyarat: Node.js 18 atau lebih baru (diuji pada Node 24).

```bash
npm install
npm run dev        # http://localhost:5173
```

Perintah lain:

```bash
npm run build        # bundel produksi ke dist/ (typecheck + vite build)
npm run preview      # jalankan hasil build
npm run typecheck    # TypeScript tanpa emit
npm run lint         # ESLint (flat config)
npm run format       # Prettier — tulis ulang berkas
npm run format:check # Prettier — hanya periksa
npm test             # 49 tes (Vitest)
npm run check        # typecheck + lint + format:check + test
```

## Kontrol

| Aksi                  | Efek                                                    |
| --------------------- | ------------------------------------------------------- |
| Klik kiri             | Pilih bangunan atau penduduk                            |
| Tarik (drag)          | Geser kamera                                            |
| Roda mouse            | Perbesar / perkecil peta (zoom 1,45–4×)                 |
| Spasi                 | Jeda / lanjutkan simulasi                               |
| 1 / 2 / 3             | Kecepatan 1× / 2× / 4× (1× = 1 jam permainan per detik) |
| B                     | Buka / tutup bilah konstruksi                           |
| Q W E R T Y U I O P A | Pintasan menempatkan bangunan (lihat bilah konstruksi)  |
| M                     | Sembunyikan / tampilkan panel samping                   |
| Tab                   | Mode tembus pandang (bangunan di depan warga memudar)   |
| C                     | Pusatkan kamera ke desa                                 |
| Esc / klik kanan      | Batal menempatkan bangunan, tutup panel/modal           |

## Yang benar-benar disimulasikan

- **Waktu**: jam, hari, dan kecepatan simulasi; kebutuhan turun terus-menerus,
  keputusan penduduk diambil setiap jam, pembaruan harian untuk loyalitas,
  pertumbuhan hutan, dan aliran ekonomi.
- **Karakter**: 12 penduduk dengan nama, usia, jenis kelamin, sifat, skill,
  kebutuhan (kenyang, energi, kesehatan, loyalitas), kepuasan, dan riwayat kerja.
- **AI penduduk**: makan > tidur > bekerja > membangun > menganggur, dengan
  perjalanan memakai pencarian jalur BFS 4 arah pada grid isometrik.
- **Ekonomi**: kayu, gandum, tepung, roti. Rantai produksi nyata:
  Ladang → Penggilingan → Toko Roti. Hasil hanya masuk jika ada pekerja yang
  sudah tiba di lokasi, pada jam kerja 06.00–18.00, bahan tersedia, dan gudang
  belum penuh.
- **Konsumsi**: penduduk makan roti (+45 kenyang); jika roti habis mereka makan
  gandum mentah (+22 kenyang, loyalitas turun).
- **Bangunan berkategori**: Hunian (rumah 4 kasur, pondok 2 kasur), Pangan
  (ladang, kebun gandum, penggilingan, toko roti, dapur umum), Industri
  (penebang kayu), Penyimpanan (gudang +260, lumbung padi +140), dan Sipil
  (sumur desa +4 kenyamanan). Bilah konstruksi menampilkan ikon, biaya, dan
  pintasan untuk setiap bangunan.
- **Jalan desa**: petak `jalan` khusus yang membentuk jaringan antar-bangunan.
  Jalan tidak bisa ditutup bangunan dan mempercepat perjalanan warga.
- **Siklus malam**: warga yang punya rumah masuk ke dalam saat tidur dan tidak
  digambar di peta; warga tunawisma tetap terlihat tidur di tanah.
- **Konstruksi**: biaya kayu, jam-kerja, tukang otomatis dari penduduk tanpa
  pekerjaan tetap, progres di peta dan panel.
- **Kepuasan dan penyebabnya**: panel menampilkan kontribusi tiap faktor
  (rumah, pekerjaan, istirahat, kenyang, kualitas makan) agar pemain tahu
  _mengapa_ angka berubah.
- **UI observasi**: daftar rakyat + pencarian, detail karakter/bangunan,
  ringkasan ekonomi, aliran produksi/konsumsi hari terakhir, notifikasi, kronik.
- **Save/load**: 3 slot localStorage + ekspor/impor JSON, dengan versi format
  dan validasi. Simpanan memuat RNG state sehingga simulasi lanjutan deterministik.

## Batas lingkup (belum ada)

Sesuai GDD, hal berikut **sengaja belum dibuat** pada Tahap 1: bangsawan,
keluarga kerajaan, jabatan, pajak, upah, perdagangan, faksi, agama, teknologi,
militer, diplomasi, pernikahan, dan suksesi. Tidak ada UI palsu untuk sistem
tersebut. Rincian rencana ada di `docs/ROADMAP.md`.

## Struktur proyek

```
src/
  sim/            simulasi murni (tanpa DOM): dunia, tick, AI, produksi, save
    core/         clock dan RNG deterministik
  data/           tabel data: bangunan, resource, sifat, skill, nama
  render/         Canvas 2D: kamera, renderer, pixel art prosedural
    icons/        ikon UI prosedural + registri `IconId`
    buildings/    sprite bangunan isometrik + ikon bangunan
  ui/             panel DOM, modal, notifikasi, wiring input
    shortcuts.ts  pintasan keyboard
    mapInteraction.ts  hover / klik / seret / zoom pada kanvas
    saveStorage.ts    localStorage + unduhan berkas (lapisan browser)
  styles/         CSS per bagian, dirangkai lewat `styles/index.css`
  main.ts         loop requestAnimationFrame
tests/
  sim.test.ts        determinisme, produksi, konsumsi, konstruksi, save/load, invarian
  optimization.test.ts  indeks spasial + cache nilai turunan
docs/
  AUDIT.md        laporan Tahap 0 (kondisi proyek, risiko, keputusan)
  ARCHITECTURE.md arsitektur dan alur data
  ROADMAP.md      Tahap 2–6 dan dependensinya
```

## Catatan teknis

- Simulasi tidak menyentuh DOM dan dapat diuji headless; renderer/UI hanya membaca
  `World`.
- RNG ber-seed membuat peta, karakter, dan hasil simulasi dapat direproduksi.
- Pixel art dibuat prosedural saat runtime (offscreen canvas), sehingga tidak ada
  aset biner yang perlu dikelola pada tahap ini.
- Target perangkat rendah: Canvas 2D, satu peta 34×30, 12 karakter, tanpa engine
  berat. Refresh panel dilakukan per jam simulasi, bukan per frame.
- ESLint menegakkan batas kemurnian simulasi: `Math.random()`, `window`, dan
  `document` dilarang di `src/sim/`. Lapisan browser (localStorage, unduhan
  berkas) hidup di `src/ui/saveStorage.ts`.

## Optimasi yang sudah diterapkan

| Area               | Sebelum                           | Sesudah                                               |
| ------------------ | --------------------------------- | ----------------------------------------------------- |
| Pencarian bangunan | Pindai seluruh bangunan (O(n))    | Indeks spasial tile → id (O(1)), `src/sim/spatial.ts` |
| Kapasitas & nyaman | Hitung ulang tiap pemakaian       | Cache di `World.derived`, disegarkan saat berubah     |
| Kepuasan penduduk  | Hitung ulang + alokasi array      | Satu kali kumpulkan, tanpa alokasi                    |
| Pencarian jalur AI | Alokasi buffer tiap panggilan     | Buffer typed-array yang dipakai ulang                 |
| Target AI          | Cari jalur tiap tick              | `Character.target` dilewati bila tujuan sama          |
| Efek cahaya        | `createRadialGradient` tiap frame | Sprite glow di-prerender sekali                       |
| Minimap            | Gambar terrain tiap frame         | Lapisan terrain di-cache, diinvalidasi via hash       |
| DOM topbar         | Tulis `textContent` tiap frame    | Hanya ditulis saat nilainya berubah                   |
