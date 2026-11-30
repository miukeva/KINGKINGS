import { BUILDINGS } from '../data/buildings';

import { manhattan } from './pathfinding';
import type { Character, World } from './types';

/** Jumlah kasur sebuah bangunan (0 bila bukan bangunan hunian). */
export function bedCount(world: World, buildingId: string): number {
  const b = world.buildings[buildingId];
  return b ? (BUILDINGS[b.defId].beds ?? 0) : 0;
}

/** Berapa penduduk hidup yang menempati sebuah bangunan. */
export function occupants(world: World, buildingId: string): number {
  let n = 0;
  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (c && c.alive && c.home === buildingId) n++;
  }
  return n;
}

/** Total kasur pada bangunan hunian yang sudah aktif. */
export function totalBeds(world: World): number {
  let beds = 0;
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b && b.status === 'aktif') beds += BUILDINGS[b.defId].beds ?? 0;
  }
  return beds;
}

/** Kasur kosong yang bisa dipakai penduduk baru. */
export function freeBeds(world: World): number {
  let used = 0;
  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (c && c.alive && c.home) used++;
  }
  return Math.max(0, totalBeds(world) - used);
}

export function assignHome(world: World, characterId: string, buildingId: string): boolean {
  const c = world.characters[characterId];
  const b = world.buildings[buildingId];
  if (!c || !c.alive || !b || b.status !== 'aktif') return false;
  const beds = BUILDINGS[b.defId].beds ?? 0;
  if (beds <= 0) return false;
  if (occupants(world, b.id) >= beds) return false;
  c.home = b.id;
  return true;
}

/**
 * Menempatkan seluruh penduduk tanpa rumah ke rumah yang masih punya kasur.
 *
 * Penghunian setiap rumah dihitung sekali di awal (bukan per pemeriksaan),
 * lalu dipakai ulang saat mengisi rumah berikutnya. Sebelumnya setiap
 * pemeriksaan menyisir seluruh penduduk, sehingga biaya grew kuadratik.
 */
export function autoAssignHomes(world: World): number {
  const houses: { id: string; beds: number; x: number; y: number }[] = [];
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (!b || b.status !== 'aktif') continue;
    const beds = BUILDINGS[b.defId].beds ?? 0;
    if (beds > 0) houses.push({ id, beds, x: b.x, y: b.y });
  }
  if (houses.length === 0) {
    // Tidak ada hunian: lepas semua penempatan agar statistik tetap konsisten.
    let cleared = 0;
    for (const id of world.characterOrder) {
      const c = world.characters[id];
      if (c && c.alive && c.home) {
        c.home = null;
        cleared++;
      }
    }
    return cleared;
  }

  const occupancy = new Map<string, number>();
  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (c && c.alive && c.home) {
      occupancy.set(c.home, (occupancy.get(c.home) ?? 0) + 1);
    }
  }

  let assigned = 0;
  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (!c || !c.alive) continue;

    if (c.home) {
      const current = world.buildings[c.home];
      if (current && current.status === 'aktif' && (BUILDINGS[current.defId].beds ?? 0) > 0) continue;
      occupancy.delete(c.home);
      c.home = null;
    }

    // Rumah terdekat lebih dulu, lalu rumah yang paling longgar.
    let best: { id: string; beds: number; x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (const house of houses) {
      if ((occupancy.get(house.id) ?? 0) >= house.beds) continue;
      const d = manhattan(c.pos, house);
      if (d < bestDist) {
        bestDist = d;
        best = house;
      }
    }
    if (!best) continue;
    c.home = best.id;
    occupancy.set(best.id, (occupancy.get(best.id) ?? 0) + 1);
    assigned++;
  }
  return assigned;
}

export function unassignWorker(world: World, c: Character): void {
  if (c.workplace) {
    const b = world.buildings[c.workplace];
    if (b) b.workers = b.workers.filter((id) => id !== c.id);
  }
  c.workplace = null;
  c.activity = 'menganggur';
  c.intent = null;
  c.target = null;
  c.path = [];
}

export interface AssignResult {
  ok: boolean;
  message: string;
}

export function assignWorker(world: World, characterId: string, buildingId: string): AssignResult {
  const c = world.characters[characterId];
  const b = world.buildings[buildingId];
  if (!c || !c.alive) return { ok: false, message: 'Penduduk tidak tersedia.' };
  if (!b) return { ok: false, message: 'Bangunan tidak ditemukan.' };
  const def = BUILDINGS[b.defId];
  if (def.workers === 0) return { ok: false, message: `${def.nama} tidak membutuhkan pekerja.` };
  if (b.status !== 'aktif') return { ok: false, message: `${def.nama} belum selesai dibangun.` };
  if (b.workers.includes(characterId)) return { ok: true, message: `${c.name} memang sudah bekerja di sini.` };
  if (b.workers.length >= def.workers) return { ok: false, message: 'Semua slot pekerja sudah terisi.' };

  unassignWorker(world, c);
  b.workers.push(characterId);
  c.workplace = b.id;
  return { ok: true, message: `${c.name} ditugaskan sebagai pekerja ${def.nama}.` };
}

/**
 * Penugasan otomatis awal: pilih penduduk dengan skill terbaik untuk tiap slot.
 *
 * Kandidat diurutkan sekali per bangunan, bukan sekali per slot, sehingga
 * penugasan awal tetap murah walau jumlah penduduk bertambah.
 */
export function autoAssignInitialJobs(world: World): void {
  const free: Character[] = [];
  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (c && c.alive && !c.workplace) free.push(c);
  }

  for (const bid of world.buildingOrder) {
    const b = world.buildings[bid];
    if (!b || b.status !== 'aktif') continue;
    const def = BUILDINGS[b.defId];
    const skill = def.recipe?.skill;
    if (!skill) continue;
    if (skill) free.sort((a, c) => c.skills[skill] - a.skills[skill]);
    while (b.workers.length < def.workers && free.length > 0) {
      const chosen = free.shift()!;
      b.workers.push(chosen.id);
      chosen.workplace = b.id;
    }
  }
}
