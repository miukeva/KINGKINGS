import { inBounds, terrainAt } from './map';
import type { Building, Vec2, World } from './types';

/**
 * Bangunan yang menempati tile tertentu.
 *
 * Bangunan besar menutupi beberapa petak, jadi pencarian memakai seluruh
 * luas lahannya, bukan hanya jangkar. Implementasi memakai indeks spasial
 * `World.buildingIndex` sehingga lookup tetap O(1) walau jumlah bangunan
 * bertambah.
 */
export function buildingAt(world: World, x: number, y: number): Building | null {
  const map = world.map;
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return null;
  const id = world.buildingIndex[y * map.width + x];
  if (!id) return null;
  return world.buildings[id] ?? null;
}

/** True bila tile berada di dalam lahan bangunan tertentu. */
export function isWalkable(world: World, x: number, y: number): boolean {
  if (!inBounds(world.map, x, y)) return false;
  if (terrainAt(world.map, x, y) === 'air') return false;
  return buildingAt(world, x, y) === null;
}

/* ------------------------------------------------------------------ */
/* Pencarian jalur (BFS 4 arah)                                        */
/* ------------------------------------------------------------------ */

/**
 * Buffer BFS yang dipakai ulang antar-panggilan.
 *
 * `findPath` dipanggil untuk setiap penduduk setiap jam. Alokasi ulang
 * `Uint8Array`/`Int32Array` berukuran peta di tiap panggilan menghasilkan
 * tekanan garbage yang tidak perlu. Buffer di bawah memakai "stamp" untuk
 * menandai simpul yang sudah dikunjungi, sehingga tidak perlu di-nol-kan
 * ulang setiap pencarian.
 */
let visitStamp = new Uint32Array(0);
let parentTile = new Int32Array(0);
let bfsQueue = new Int32Array(0);
let stamp = 0;

function ensureScratch(total: number): void {
  if (visitStamp.length >= total) return;
  const size = Math.max(total, 1024);
  visitStamp = new Uint32Array(size);
  parentTile = new Int32Array(size);
  bfsQueue = new Int32Array(size);
  stamp = 0;
}

const DIRS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * BFS 4 arah. Bangunan memblokir; karakter berdiri di tile interaksi
 * di depan bangunan, bukan di dalamnya.
 */
export function findPath(world: World, from: Vec2, to: Vec2): Vec2[] | null {
  const map = world.map;
  const w = map.width;
  const h = map.height;
  const total = w * h;
  ensureScratch(total);

  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  const goal = { x: Math.round(to.x), y: Math.round(to.y) };
  if (!inBounds(map, goal.x, goal.y)) return null;
  if (start.x === goal.x && start.y === goal.y) return [];
  if (!inBounds(map, start.x, start.y)) return null;

  if (stamp >= 0xfffffffe) {
    visitStamp.fill(0);
    stamp = 0;
  }
  stamp++;

  const startIdx = start.y * w + start.x;
  const goalIdx = goal.y * w + goal.x;
  visitStamp[startIdx] = stamp;
  parentTile[startIdx] = -1;

  let head = 0;
  let tail = 0;
  bfsQueue[tail++] = startIdx;
  let found = startIdx === goalIdx;

  while (head < tail && !found) {
    const current = bfsQueue[head++];
    const cx = current % w;
    const cy = (current - cx) / w;
    for (let d = 0; d < DIRS.length; d++) {
      const nx = cx + DIRS[d][0];
      const ny = cy + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const idx = ny * w + nx;
      if (visitStamp[idx] === stamp) continue;
      if (idx !== goalIdx && !isWalkable(world, nx, ny)) continue;
      visitStamp[idx] = stamp;
      parentTile[idx] = current;
      if (idx === goalIdx) {
        found = true;
        break;
      }
      bfsQueue[tail++] = idx;
    }
  }

  if (!found) return null;

  const path: Vec2[] = [];
  let node = goalIdx;
  while (node !== startIdx) {
    const x = node % w;
    path.push({ x, y: (node - x) / w });
    const p = parentTile[node];
    if (p < 0) return null;
    node = p;
  }
  path.reverse();
  return path;
}

/** Kandidat tile interaksi di sekitar jangkar bangunan (urutan prioritas). */
const INTERACTION_CANDIDATES: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

/** Tile tempat karakter berdiri saat berinteraksi dengan bangunan. */
export function interactionTile(world: World, b: Building): Vec2 | null {
  for (let i = 0; i < INTERACTION_CANDIDATES.length; i++) {
    const x = b.x + INTERACTION_CANDIDATES[i][0];
    const y = b.y + INTERACTION_CANDIDATES[i][1];
    if (isWalkable(world, x, y)) return { x, y };
  }
  return null;
}

export function manhattan(a: Vec2, b: Vec2): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
