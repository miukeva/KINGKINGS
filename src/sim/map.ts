import { Rng } from './core/rng';

export type Terrain = 'rumput' | 'tanah' | 'air' | 'hutan' | 'jalan';

export interface Tile {
  terrain: Terrain;
  /** Stok kayu tersisa (0..240) untuk tile hutan. */
  forest: number;
}

export interface GameMap {
  width: number;
  height: number;
  tiles: Tile[];
}

export const MAP_WIDTH = 34;
export const MAP_HEIGHT = 30;

export function inBounds(map: GameMap, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < map.width && y < map.height;
}

export function tileAt(map: GameMap, x: number, y: number): Tile | null {
  return inBounds(map, x, y) ? map.tiles[y * map.width + x] : null;
}

export function terrainAt(map: GameMap, x: number, y: number): Terrain | null {
  return tileAt(map, x, y)?.terrain ?? null;
}

export function setTerrain(map: GameMap, x: number, y: number, terrain: Terrain, forest = 0): void {
  if (!inBounds(map, x, y)) return;
  const tile = map.tiles[y * map.width + x];
  tile.terrain = terrain;
  tile.forest = forest;
}

/**
 * Peta belum memakai sistem wilayah/kerajaan lain (Tahap 5).
 * Satu lembah dengan sungai, beberapa kantong hutan, dan tanah terbuka.
 */
export function generateMap(seed: number): GameMap {
  const rng = new Rng(seed ^ 0x9e3779b9);
  const map: GameMap = {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tiles: Array.from({ length: MAP_WIDTH * MAP_HEIGHT }, () => ({ terrain: 'rumput' as Terrain, forest: 0 })),
  };

  // Sungai berkelok dari utara ke selatan.
  let riverX = Math.floor(MAP_WIDTH * 0.7);
  for (let y = 0; y < MAP_HEIGHT; y++) {
    setTerrain(map, riverX, y, 'air');
    if (rng.chance(0.45)) setTerrain(map, riverX + 1, y, 'air');
    riverX += rng.int(-1, 1);
    riverX = Math.max(6, Math.min(MAP_WIDTH - 3, riverX));
  }

  // Kantong hutan.
  for (let i = 0; i < 10; i++) {
    const cx = rng.int(1, MAP_WIDTH - 2);
    const cy = rng.int(1, MAP_HEIGHT - 2);
    if (Math.abs(cx - 14) < 8 && Math.abs(cy - 15) < 7) continue;
    const radius = rng.int(1, 3);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius + 1) continue;
        if (rng.chance(0.2)) continue;
        const tx = cx + dx;
        const ty = cy + dy;
        if (terrainAt(map, tx, ty) === 'air') continue;
        setTerrain(map, tx, ty, 'hutan', rng.int(120, 240));
      }
    }
  }

  // Bercak tanah terbuka.
  for (let i = 0; i < 12; i++) {
    const cx = rng.int(1, MAP_WIDTH - 2);
    const cy = rng.int(1, MAP_HEIGHT - 2);
    const radius = rng.int(1, 2);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        if (terrainAt(map, cx + dx, cy + dy) === 'rumput') setTerrain(map, cx + dx, cy + dy, 'tanah');
      }
    }
  }

  // Area permukiman awal: bersihkan air dan hutan agar bangunan awal valid.
  for (let y = 8; y <= 21; y++) {
    for (let x = 8; x <= 21; x++) {
      if (terrainAt(map, x, y) === 'air' || terrainAt(map, x, y) === 'hutan') {
        setTerrain(map, x, y, 'rumput');
      }
    }
  }

  return map;
}
