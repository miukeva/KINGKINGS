# Arsitektur

## Prinsip

1. **Simulasi murni**: `src/sim/` tidak mengenal DOM, Canvas, atau browser.
2. **Satu arah dependensi**: `data → sim → render/ui → main`. UI tidak pernah
   menjadi sumber kebenaran; ia hanya membaca `World` dan memanggil aksi.
3. **Data-driven**: angka gameplay ada di `src/data/`, bukan di dalam sistem.
4. **Deterministik**: RNG ber-seed disimpan di `World` dan di save.
5. **Tidak ada UI palsu**: setiap panel membaca state yang benar-benar dipakai
   simulasi.
6. **Batas lapisan ditegakkan alat**: ESLint melarang `Math.random()`,
   `window`, dan `document` di `src/sim/**`.

## Lapisan

```
src/
  data/        tabel statis (bangunan, resource, sifat, skill, nama)
  sim/         aturan dan state dunia (tanpa DOM)
    core/      GameClock, Rng (mulberry32)
  render/      Camera, Renderer, pixel art prosedural
    icons/     ikon UI + registri IconId
    buildings/ sprite isometrik + ikon bangunan
  ui/          panel DOM, modal, notifikasi, input
    shortcuts.ts       pintasan keyboard
    mapInteraction.ts  hover / klik / seret / zoom kanvas
    saveStorage.ts     localStorage + unduhan berkas (lapisan browser)
  styles/      CSS per bagian, dirangkai lewat styles/index.css
  main.ts      loop rAF
```

### `sim/`

| Modul             | Tanggung jawab                                                         |
| ----------------- | ---------------------------------------------------------------------- |
| `types.ts`        | `World`, `Character`, `Building`, `WorldStats`, flow, `Reason`         |
| `world.ts`        | `newWorld(seed)`, tata letak awal, `recomputeStats`, `aliveCharacters` |
| `map.ts`          | peta 34×30: sungai, hutan, tanah, area permukiman                      |
| `spatial.ts`      | indeks spasial tile → id bangunan (lookup O(1))                        |
| `core/clock.ts`   | hari/jam/menit dari `totalHours`                                       |
| `characters.ts`   | pembuatan karakter, kebutuhan, skill, kepuasan, faktor kepuasan        |
| `ai.ts`           | keputusan per jam: makan > tidur > bekerja > membangun > menganggur    |
| `pathfinding.ts`  | BFS 4 arah dengan buffer yang dipakai ulang, `buildingAt`              |
| `production.ts`   | resep per jam, kehadiran pekerja, konsumsi bahan, kapasitas gudang     |
| `economy.ts`      | stok, kapasitas, biaya, flow produksi/konsumsi, cache nilai turunan    |
| `construction.ts` | validasi penempatan, biaya, progres, penyelesaian                      |
| `jobs.ts`         | penugasan pekerja dan rumah                                            |
| `journal.ts`      | kronik dan notifikasi (dengan dedupe per hari)                         |
| `simulation.ts`   | loop tick, kebutuhan kontinu, keputusan per jam, tick harian, kematian |
| `save.ts`         | snapshot JSON berversi (murni, tanpa DOM)                              |

> Catatan: `save.ts` hanya berisi serialisasi/purifikasi murni. Seluruh
> interaksi browser (localStorage, unduhan berkas) berada di
> `src/ui/saveStorage.ts` agar `src/sim/` bebas DOM sepenuhnya.

### `render/`

- `art.ts` membuat tile, pohon, bangunan, karakter, dan ikon resource di
  offscreen canvas saat startup. Tidak ada file gambar eksternal.
- `camera.ts` menyimpan posisi dunia, zoom (`MIN_ZOOM` 1,45 – `MAX_ZOOM` 4),
  konversi layar ↔ tile, dan `zoomBy(factor)`.
- `renderer.ts` menggambar ground, entity ber-depth-sort, overlay penempatan,
  seleksi, progress konstruksi, dan tint malam.
- `effects.ts` menyediakan sprite glow (jendela, obor, bayangan awan) yang di-
  prerender sekali, bukan `createRadialGradient` per frame.
- `icons/` memisahkan ikon UI per tema (`drawers/*.ts`) dari palet dan
  primitif (`palette.ts`) serta registri `IconId` (`index.ts`).
- `buildings/` memisahkan primitive isometrik (`primitives.ts`), tipe
  (`types.ts`), dan sprite per kategori (`sprites/*.ts`).

Renderer menggambar dunia di koordinat isometrik:

```
screenX = (x - y) * 16
screenY = (x + y) * 8
```

Kamera menerapkan `translate(center) → scale(zoom) → translate(-camera)`.
Pemilihan tile membalik transformasi yang sama, sehingga klik tetap akurat saat
zoom/pan.

### `ui/`

- `app.ts` merangkai komponen dan memutuskan kapan panel di-refresh.
- `shortcuts.ts` memegang seluruh pintasan keyboard (Spasi, Tab, 1/2/3, B, C,
  M, Escape, dan pintasan bangunan).
- `mapInteraction.ts` memegang interaksi pointer pada kanvas: hover, klik,
  seret, zoom roda mouse, dan pembatalan lewat klik kanan.
- `context.ts` mendefinisikan `AppContext` dan `UiState` (seleksi, filter,
  placement, modal) beserta pembantu `clearTool()` dan `cancelPlacement()`.
- Panel dibangun ulang saat refresh; posisi gulir dipertahankan bila subjek
  yang dipilih tidak berubah.
- `notifications.ts` menampilkan 3 notifikasi terakhir (1 baris ringkas di
  jendela sempit).
- Modal: kronik, simpan/muat, bantuan.

## Alur tick

`main.ts` memanggil `sim.advance(dt)` setiap frame; `dt` dibatasi 0,25 detik.

```
advance(realSeconds)
  └─ advanceGameHours(hours)
       potong per batas jam
       ├─ clock.advance(step)
       ├─ continuous(step)     // kebutuhan, energi, kesehatan, gerak, kepuasan
       └─ hourTick()
            ├─ dailyTick() jika jam 00:00
            ├─ decideCharacter() untuk tiap penduduk
            ├─ runHourlyProduction()
            ├─ runConstruction()
            └─ recomputeStats()
```

Prinsip penting:

- **Kebutuhan kontinu**, bukan per jam, agar angka tidak “meloncat”.
- **Keputusan per jam** agar AI murah dan dapat diprediksi.
- **Produksi hanya saat jam kerja** (06.00–18.00) dan hanya oleh pekerja yang
  sudah tiba (Manhattan ≤ 2,5 tile).
- **Konstruksi hanya oleh penduduk tanpa pekerjaan tetap** yang berada di lokasi.
- **Tick harian** memindahkan flow hari ini ke `lastDayFlows`, menumbuhkan hutan,
  menyesuaikan loyalitas, dan mengisi rumah kosong.

## Model data utama

```ts
World {
  seed, map, clock, rng, stock,
  characters, characterOrder,
  buildings, buildingOrder,
  buildingIndex,   // indeks spasial tile → id bangunan (tidak diserialisasi)
  derived,         // cache nilai turunan (tidak diserialisasi)
  chronicle, notices, stats,
  flows, lastDayFlows,
  nextId, lastProcessedHour, lastDailyDay, flags
}

Character {
  id, name, age, sex, traits[], skills, workedHours,
  needs { satiety, energy }, health, loyalty, satisfaction,
  activity, reason, intent, path, pos,
  home, workplace, lastMeal, lastMealAge,
  palette, alive, deathCause?,
  target?          // tujuan berjalan terakhir (cache jalur AI)
}

Building {
  id, defId, x, y, status, buildWorkLeft, buildWorkTotal,
  workers[], progress
}
```

`BuildingDef` di `data/buildings.ts` menyatukan biaya, jam-kerja, slot pekerja,
kasur, kapasitas gudang, dan resep. Menambah bangunan baru berarti menambah satu
entri data + sprite di `render/buildings/` (atau memakai sprite rumah sebagai
fallback).

### Indeks spasial dan cache nilai turunan

Dua struktur ini adalah peng optimizations utama pada `World`:

- **`World.buildingIndex`** — array sepanjang `width × height` yang memetakan
  tile ke id bangunan. Dipelihara `src/sim/spatial.ts` setiap kali bangunan
  ditempatkan, dipindahkan, dibongkar, atau terbakar. `buildingAt()` menjadi
  lookup O(1), bukan menyisir seluruh bangunan. Saat memuat simpanan, indeks
  dibangun ulang dengan `rebuildBuildingIndex()`.
- **`World.derived`** — `{ storageCapacity, comfort }`. Dipelihara
  `refreshDerivedStats()` pada `src/sim/economy.ts` setiap tick jam dan setiap
  kali status bangunan berubah. Jalur produksi yang sangat panas tidak lagi
  memindai seluruh bangunan untuk menghitung kapasitas gudang.

Keduanya sengaja **tidak** diserialisasi: keduanya diturunkan dari `buildings`
dan `buildingOrder`, sehingga memuat simpanan lama tetap kompatibel tanpa
menaikkan `SAVE_VERSION`.

## Determinisme

- `Rng` adalah PRNG mulberry32 dengan state 32-bit; `getState`/`setState` dipakai
  save/load.
- Peta memakai RNG turunan seed; karakter memakai RNG dunia.
- Tidak ada `Math.random()` di jalur simulasi.
- Tes membandingkan dua `newWorld(seed)` dan hasil 12 jam setelah load.

## Save/load

- `SAVE_VERSION = 1`, kunci `kingkings.save.v1.slot1..3` (di `src/ui/saveStorage.ts`).
- Snapshot memuat map, clock (`totalHours`), state RNG, stok, karakter, bangunan,
  kronik, notifikasi, flow, statistik, dan counter ID.
- Saat dimuat, `rebuildBuildingIndex()`, `refreshDerivedStats()`, dan
  `recomputeStats()` dijalankan; `GameClock` dipulihkan dari `totalHours`.
- Versi berbeda ditolak dengan pesan yang jelas; JSON rusak tidak membuat game
  crash.
- Ekspor mengunduh `kingkings-hari-N.json`; impor membaca file yang sama.

## Kinerja

- Peta 34×30 = 1.020 tile; renderer menggambar tile tiap frame (tanpa culling
  karena ukuran kecil).
- Depth sort hanya untuk 8 bangunan + 12 karakter.
- Panel DOM diperbarui per jam simulasi atau saat aksi, bukan per frame.
- `topbar.update()` per frame hanya menyentuh `textContent` yang berubah.
- `buildingAt()` O(1) lewat indeks spasial — jalur AI, penempatan bangunan, dan
  klik pemain tidak lagi menyisir seluruh bangunan.
- Pencarian jalur memakai buffer `Int32Array` tingkat modul yang dipakai ulang
  antar-panggilan, dengan cap kunjungan per-call untuk menghindari pengosongan
  array. Tidak ada alokasi per frame.
- `Character.target` menyimpan tujuan berjalan terakhir sehingga AI tidak
  melakukan pencarian jalur ulang bila tujuan belum berubah.
- Efek cahaya (jendela, obor, bayangan awan) di-prerender menjadi sprite sekali
  saja, bukan `createRadialGradient` per frame.
- Lapisan terrain minimap di-cache ke offscreen canvas dan diinvalidasi dengan
  hash ringan ketika peta berubah.
- Pada perangkat target, beban utama adalah Canvas 2D; tidak ada fisika atau
  alokasi besar per frame.

## Tooling

- **TypeScript** — `strict`, `noUnusedLocals`, `noUnusedParameters`.
- **ESLint (flat config)** — aturan `import/order`, `import/no-unresolved`
  (resolver TypeScript), `@typescript-eslint/no-explicit-any`, `eqeqeq`,
  `prefer-const`. `src/sim/**` dilarang memakai `Math.random()`, `window`, dan
  `document` agar kemurnian simulasi tidak bocor.
- **Prettier** — format konsisten (2 spasi, single quote, print width 120).
- **Vitest** — `tests/sim.test.ts` (determinisme & aturan permainan) dan
  `tests/optimization.test.ts` (indeks spasial & cache nilai turunan).
- `npm run check` menjalankan typecheck + lint + format check + test sekaligus.

## Titik perluasan (Tahap 2+)

- `data/traits.ts` dan `skills.ts` sudah dipakai produksi/kepuasan; hubungan
  sosial dapat ditambahkan sebagai graph di `Character`.
- `flags` di `World` disiapkan untuk event sekali-jalan.
- `journal.ts` sudah memiliki kategori kronik; sistem peristiwa dapat menulis
  ke sana.
- Bangunan baru cukup menambah `BuildingDef` + entri `BUILDING_IDS` + sprite di
  `render/buildings/sprites/`.
- Save harus menaikkan `SAVE_VERSION` dan menambahkan migrasi saat skema berubah.
- Bila `World` mendapat field turunan baru, field itu tidak perlu diserialisasi
  selama dapat dihitung ulang dari `buildings`/`buildingOrder` — cukup tambahkan
  pemanggil `refresh*()` pada `src/sim/save.ts` saat restore.
