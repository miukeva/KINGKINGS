import { defSize } from './footprint';
import type { GameMap } from './map';
import type { Building, BuildingIndex, World } from './types';

/**
 * Indeks spasial bangunan.
 *
 * `buildingAt` dipanggil sangat sering: pencarian jalur AI menyisir setiap
 * tetangga tile, penempatan bangunan memeriksa seluruh petak lahan, dan klik
 * pemain memetakan posisi layar ke tile. Tanpa indeks, setiap pemanggilan
 * menyisir seluruh bangunan; dengan indeks, lookup menjadi O(1).
 *
 * Indeks disimpan pada `World.buildingIndex` dan harus diperbarui setiap kali
 * bangunan ditambahkan, dipindahkan, dibongkar, atau berubah status.
 */

/** Membuat indeks kosong sized untuk seluruh tile peta. */
export function createBuildingIndex(map: GameMap): BuildingIndex {
  return new Array(map.width * map.height).fill(null);
}

/** Mendaftarkan seluruh petak lahan sebuah bangunan ke indeks. */
export function indexBuilding(index: BuildingIndex, map: GameMap, b: Building): void {
  const [w, h] = defSize(b.defId);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const x = b.x + dx;
      const y = b.y + dy;
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
      index[y * map.width + x] = b.id;
    }
  }
}

/** Melepas petak lahan bangunan dari indeks (dipakai saat bangunan dihapus). */
export function unindexBuilding(index: BuildingIndex, map: GameMap, b: Building): void {
  const [w, h] = defSize(b.defId);
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      const x = b.x + dx;
      const y = b.y + dy;
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
      const slot = y * map.width + x;
      if (index[slot] === b.id) index[slot] = null;
    }
  }
}

/**
 * Membangun ulang indeks dari daftar bangunan.
 *
 * Dipakai setelah memuat simpanan, ketika isi `buildingIndex` tidak ikut
 * diserialisasi.
 */
export function rebuildBuildingIndex(world: World): void {
  world.buildingIndex = createBuildingIndex(world.map);
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b) indexBuilding(world.buildingIndex, world.map, b);
  }
}
