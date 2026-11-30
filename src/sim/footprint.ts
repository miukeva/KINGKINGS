import { BUILDINGS, type BuildingId } from '../data/buildings';

import type { Building } from './types';

/** Titik tile pada peta. */
export interface TilePoint {
  x: number;
  y: number;
}

/**
 * Ukuran lahan sebuah bangunan dalam petak tile.
 *
 * Bangunan disimpan dengan satu titik jangkar, yaitu tile paling "atas" pada
 * layar (x dan y terkecil). Seluruh petak dari jangkar sampai
 * (x + lebar - 1, y + tinggi - 1) dianggap ditempati.
 */
export function defSize(defId: BuildingId): [number, number] {
  const size = BUILDINGS[defId].size;
  return [Math.max(1, size[0]), Math.max(1, size[1])];
}

/** Daftar tile yang ditempati sebuah bangunan berdasarkan jangkar dan ukurannya. */
export function footprintTiles(defId: BuildingId, x: number, y: number): TilePoint[] {
  const [w, h] = defSize(defId);
  const tiles: TilePoint[] = [];
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) tiles.push({ x: x + dx, y: y + dy });
  }
  return tiles;
}

/** Apakah tile (x, y) termasuk lahan bangunan. */
export function footprintCovers(b: Building, x: number, y: number): boolean {
  const [w, h] = defSize(b.defId);
  return x >= b.x && x < b.x + w && y >= b.y && y < b.y + h;
}

/** Label ringkas seperti "2×2" untuk ditampilkan di UI. */
export function footprintLabel(defId: BuildingId): string {
  const [w, h] = defSize(defId);
  return `${w}×${h}`;
}

/** Jumlah tile yang ditempati. */
export function footprintArea(defId: BuildingId): number {
  const [w, h] = defSize(defId);
  return w * h;
}

/** Titik tengah lahan; dipakai untuk menggambar sprite dan efek. */
export function footprintCenter(defId: BuildingId, x: number, y: number): { x: number; y: number } {
  const [w, h] = defSize(defId);
  return { x: x + (w - 1) / 2, y: y + (h - 1) / 2 };
}
