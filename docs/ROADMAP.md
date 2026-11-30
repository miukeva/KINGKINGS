# Roadmap

Roadmap mengikuti GDD bagian 18. Prinsipnya: satu tahap harus benar-benar
berjalan sebelum tahap berikutnya dimulai. Jangan menambah UI untuk sistem yang
belum tersimulasi.

## Tahap 1 — Vertical slice simulasi dasar ✅

Sudah diimplementasikan dan diuji:

- [x] Peta isometrik dan navigasi (pan, zoom, pilih)
- [x] Waktu simulasi, jeda, kecepatan 1×/2×/4×
- [x] 12 karakter dengan data, sifat, skill, kebutuhan
- [x] AI sederhana dan pathfinding
- [x] Pekerjaan, penugasan, pelepasan
- [x] Rumah dan penempatan otomatis
- [x] Ladang, penggilingan, toko roti, penebang kayu
- [x] Produksi dan konsumsi pangan yang benar-benar mengubah stok
- [x] Penyimpanan bersama dan batas kapasitas
- [x] Konstruksi dengan biaya dan tukang otomatis
- [x] UI karakter, bangunan, ekonomi, notifikasi, kronik
- [x] Kepuasan beserta penyebab yang terlihat
- [x] Save/load 3 slot + ekspor/impor, berversi
- [x] Tes determinisme, ekonomi, konstruksi, save/load, invarian

Perbaikan kecil yang masih terbuka (tidak menghalangi Tahap 2):

- Tuning ulang rasio ladang → penggilingan → toko roti agar surplus gandum
  tidak selalu memenuhi gudang dalam 2 hari.
- Menampilkan data aliran ekonomi hanya setelah satu hari penuh.
- Menambah variasi sprite dan animasi berjalan.
- Audit aksesibilitas (kontras, fokus keyboard pada panel).

## Tahap 2 — Simulasi sosial

Tujuan: penduduk menjadi individu yang punya hubungan dan riwayat, bukan hanya
pekerja.

| Fitur                               | Dependensi          | Catatan implementasi                                       |
| ----------------------------------- | ------------------- | ---------------------------------------------------------- |
| Graph hubungan (kenal, suka, benci) | `Character`         | Simpan sebagai map `charId → nilai`; update dari interaksi |
| Keluarga dan rumah tangga           | hubungan, rumah     | Pasangan/anak, nama keluarga, warisan rumah                |
| Interaksi sosial                    | AI, pathfinding     | Kunjungan, makan bersama, percakapan singkat               |
| Agenda sederhana                    | hubungan, kebutuhan | Tujuan pribadi (mencari pasangan, kaya, jabatan)           |
| Peristiwa dan riwayat               | `journal.ts`        | Event engine + kronik; efek dapat diamati                  |
| Kepuasan & loyalitas lanjutan       | sistem di atas      | Faktor sosial masuk ke `satisfactionReasons`               |

Kriteria selesai: sifat dan hubungan punya efek yang bisa diamati; peristiwa
penting tercatat; perilaku karakter konsisten; tidak ada UI sosial yang tidak
membaca state nyata.

**Titik mulai yang disarankan**: graph hubungan + interaksi makan bersama,
karena keduanya memakai sistem kebutuhan/rumah yang sudah ada.

## Tahap 3 — Pemerintahan dan ekonomi lanjutan

- Keluarga kerajaan dan bangsawan sebagai karakter nyata (bukan menu terpisah).
- Jabatan, penunjukan, dan konsekuensi loyalitas.
- Pajak, upah, dan anggaran.
- Produksi lanjutan (perkakas, pakaian, ale) dan perdagangan.
- Kebijakan dan faksi dengan agenda.
- Harga dan kelangkaan.

Dependensi: Tahap 2 (hubungan, loyalitas), sistem ekonomi yang sudah ada.

## Tahap 4 — Agama, pengetahuan, dan intrik

- Agama, pemuka agama, dan pengaruh sosial.
- Buku, pembelajaran, teknologi.
- Konspirasi, kejahatan, peristiwa politik.

Dependensi: Tahap 3 (faksi, jabatan) dan kronik yang lebih kaya.

## Tahap 5 — Militer dan diplomasi

- Perekrutan, perlengkapan, komandan, pertempuran.
- Logistik perang yang terhubung ke ekonomi.
- Kerajaan eksternal dan diplomasi.

Dependensi: Tahap 3–4. Peta saat ini 34×30 dan belum punya wilayah kerajaan
lain; perlu perluasan peta/wilayah.

## Tahap 6 — Generasi dunia dan penyempurnaan

- Suksesi lengkap dan generasi karakter.
- Simulasi wilayah lebih luas dan AI kerajaan lain.
- Chronicle lanjutan, balancing, optimasi, tutorial, dan UX.

Dependensi: semua tahap sebelumnya.

## Keputusan desain yang masih terbuka

Dari GDD bagian 22, keputusan berikut belum dikunci dan sebaiknya dijawab
sebelum tahap terkait:

1. Nama final dan identitas visual.
2. Dunia historis realistis atau fiksi; tingkat fantasi.
3. Skala peta dan jumlah kerajaan.
4. Jumlah karakter target per simulasi.
5. Struktur hukum dan suksesi.
6. Kompleksitas agama.
7. Detail sistem perang.
8. Kondisi menang/kalah atau tujuan sandbox.
9. Gaya visual final.
10. Model kontrol dan detail UI akhir.

## Aturan kerja

- Satu tahap = satu rangkaian perubahan yang dapat dijalankan dan diuji.
- Setiap fitur baru harus terhubung ke simulasi; dilarang membuat panel/angka
  dummy tanpa label.
- `npm run typecheck`, `npm test`, dan uji manual di browser dilakukan setelah
  perubahan berarti.
- Skema save yang berubah harus menaikkan `SAVE_VERSION` dan menyediakan migrasi
  atau penolakan yang jelas.
