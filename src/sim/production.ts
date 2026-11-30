import { BUILDINGS, type Recipe } from '../data/buildings';
import { RESOURCE_IDS, type ResourceId } from '../data/resources';

import { gainSkill, skillFactor, workMultiplier } from './characters';
import { addStock, storageCapacity, totalStock } from './economy';
import { footprintCenter } from './footprint';
import { notify, notifyOncePerDay, pushFx } from './journal';
import { manhattan } from './pathfinding';
import { seasonOf, weatherFarmMul, weatherOf } from './seasons';
import type { Building, Character, World } from './types';

/** Karakter dianggap berada di bangunan jika berdiri di tile interaksinya. */
export function isPresent(c: Character, b: Building): boolean {
  return manhattan(c.pos, b) <= 2.5;
}

/** Titik hutan terdekat beserta jaraknya (Manhattan) dari sebuah titik. */
export interface ForestSpot {
  x: number;
  y: number;
}

/**
 * Mencari petak hutan terdekat dalam radius tertentu.
 *
 * Mengembalikan `null` bila tidak ada tegakan yang bisa ditebang. Pencarian
 * berhenti lebih awal begitu petak terdekat ditemukan karena semua petak
 * dalam radius punya jarak yang pasti.
 */
export function nearestForest(world: World, x: number, y: number, radius: number): ForestSpot | null {
  const map = world.map;
  let best: ForestSpot | null = null;
  let bestDist = Infinity;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const tx = x + dx;
      const ty = y + dy;
      if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) continue;
      const tile = map.tiles[ty * map.width + tx];
      if (!tile || tile.terrain !== 'hutan' || tile.forest < 1) continue;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < bestDist) {
        bestDist = d;
        best = { x: tx, y: ty };
        if (d === 0) return best;
      }
    }
  }
  return best;
}

/**
 * Menyelesaikan satu batch produksi.
 *
 * `forest` boleh diisi bila resep membutuhkan hutan; pemanggil sudah
 * mencarinya lebih awal sehingga pencarian tidak terulang.
 */
function tryProduceBatch(world: World, b: Building, recipe: Recipe, forest: ForestSpot | null): boolean {
  const inputs = (recipe.inputs ?? {}) as Partial<Record<ResourceId, number>>;
  for (const res of RESOURCE_IDS) {
    const qty = inputs[res] ?? 0;
    if (qty > 0 && world.stock[res] < qty) return false;
  }

  const outputs = recipe.outputs;
  let outputAmount = 0;
  let inputAmount = 0;
  for (const res of RESOURCE_IDS) {
    outputAmount += outputs[res] ?? 0;
    inputAmount += inputs[res] ?? 0;
  }
  if (totalStock(world) - inputAmount + outputAmount > storageCapacity(world)) {
    notifyOncePerDay(world, 'storageFull', 'Gudang penuh. Produksi terhenti sampai ada ruang penyimpanan.', 'warn');
    return false;
  }

  if (recipe.requiresForest && !forest) return false;

  // Kalau tegakan yang sudah dipakai habis, cari ulang seperti perilaku lama.
  let spot = forest;
  if (recipe.requiresForest && spot) {
    const tile = world.map.tiles[spot.y * world.map.width + spot.x];
    if (tile.forest < 1) {
      spot = nearestForest(world, b.x, b.y, 2);
      if (!spot) return false;
    }
  }

  for (const res of RESOURCE_IDS) {
    const qty = inputs[res] ?? 0;
    if (qty > 0) {
      world.stock[res] -= qty;
      world.flows[res].consumed += qty;
    }
  }
  const center = footprintCenter(b.defId, b.x, b.y);
  for (const res of RESOURCE_IDS) {
    const qty = outputs[res] ?? 0;
    if (qty > 0) {
      const accepted = addStock(world, res, qty);
      if (accepted > 0)
        pushFx(world, { kind: 'produce', buildingId: b.id, resource: res, amount: accepted, x: center.x, y: center.y });
    }
  }

  if (spot) {
    const tile = world.map.tiles[spot.y * world.map.width + spot.x];
    tile.forest = Math.max(0, tile.forest - 1);
    if (tile.forest === 0) notify(world, 'Satu petak hutan habis ditebang dan akan tumbuh kembali.', 'info');
  }
  return true;
}

/** Pengali hasil dari musim, cuaca, dan efek sementara (kemarau, dst). */
export function productionMultiplier(world: World, recipe: Recipe): number {
  const season = seasonOf(world);
  if (recipe.skill === 'farming') {
    let mul = season.farmMul * weatherFarmMul(weatherOf(world));
    for (const effect of world.effects) {
      if (effect.farmMul && effect.untilDay >= world.clock.day) mul *= effect.farmMul;
    }
    return mul;
  }
  if (recipe.skill === 'woodcutting') return season.woodMul;
  return 1;
}

/**
 * Produksi per jam.
 *
 * Hanya berjalan pada jam kerja (06.00–18.00) dan hanya menghitung pekerja
 * yang benar-benar sudah tiba di lokasi.
 */
export function runHourlyProduction(world: World): void {
  const hour = world.clock.hourOfDay;
  if (hour < 6 || hour >= 18) return;

  const multiplierCache = new Map<string, number>();

  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (!b || b.status !== 'aktif') continue;
    const def = BUILDINGS[b.defId];
    const recipe = def.recipe;
    if (!recipe) continue;

    // Hutan dicari sekali per bangunan, lalu dipakai lagi saat batch dibuat.
    const forest = recipe.requiresForest ? nearestForest(world, b.x, b.y, 2) : null;
    if (recipe.requiresForest && !forest) {
      notifyOncePerDay(world, `noForest:${b.id}`, `${def.nama} tidak menemukan hutan di sekitarnya.`, 'warn');
      continue;
    }

    let effort = 0;
    let present = 0;
    for (const wid of b.workers) {
      const c = world.characters[wid];
      if (!c || !c.alive || c.activity !== 'bekerja' || !isPresent(c, b)) continue;
      present++;
      effort += skillFactor(c.skills[recipe.skill]) * workMultiplier(c);
      if (gainSkill(c, recipe.skill, 1)) {
        notify(world, `${c.name} meningkatkan keterampilan ${recipe.skill} menjadi ${c.skills[recipe.skill]}.`, 'good');
      }
    }
    if (present === 0) continue;

    let multiplier = multiplierCache.get(recipe.skill);
    if (multiplier === undefined) {
      multiplier = productionMultiplier(world, recipe);
      multiplierCache.set(recipe.skill, multiplier);
    }

    b.progress += recipe.perWorkerHour * effort * multiplier;
    let guard = 0;
    while (b.progress >= 1 && guard++ < 30) {
      if (!tryProduceBatch(world, b, recipe, forest)) {
        b.progress = Math.min(b.progress, 0.999);
        break;
      }
      b.progress -= 1;
    }
  }
}
