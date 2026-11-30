import { BUILDINGS } from '../data/buildings';

import { clamp, NEED } from './characters';
import { notify, notifyOncePerDay } from './journal';
import { findPath, interactionTile, manhattan } from './pathfinding';
import type { Building, Character, World } from './types';

export const WORK_START = 6;
export const WORK_END = 18;

/** Bangunan tempat karakter bekerja (harus sudah selesai dibangun). */
function workplaceOf(world: World, c: Character): Building | null {
  if (!c.workplace) return null;
  const b = world.buildings[c.workplace];
  if (!b || b.status !== 'aktif') return null;
  return b;
}

/** Site konstruksi terdekat dari posisi karakter. */
function nearestSite(world: World, c: Character): Building | null {
  let best: Building | null = null;
  let bestDist = Infinity;
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (!b || b.status !== 'konstruksi') continue;
    const d = manhattan(c.pos, b);
    if (d < bestDist) {
      bestDist = d;
      best = b;
    }
  }
  return best;
}

/** Menandai karakter sudah tiba dan menjalankan aktivitas tujuannya. */
function arrive(c: Character, intent: Character['intent'], reason: string): void {
  c.activity = intent === 'membangun' ? 'membangun' : intent === 'tidur' ? 'tidur' : 'bekerja';
  c.intent = null;
  c.target = null;
  c.path = [];
  c.reason = reason;
}

/**
 * Mengarahkan karakter berjalan ke sebuah tile.
 *
 * Jalur dihitung ulang hanya bila tujuan berubah atau jalur sebelumnya sudah
 * habis. Tanpa pemeriksaan ini, setiap karakter mencari jalur baru tiap jam
 * meski tujuannya tidak berubah; pencarian jalur adalah salah satu operasi
 * termahal di simulasi.
 */
function walkTo(
  world: World,
  c: Character,
  target: { x: number; y: number },
  intent: Character['intent'],
  reason: string,
): void {
  const dist = manhattan(c.pos, target);
  if (dist <= 0.75) {
    arrive(c, intent, reason);
    return;
  }
  const sameTarget = c.target != null && c.target.x === target.x && c.target.y === target.y;
  if (c.activity === 'berjalan' && c.intent === intent && sameTarget && c.path.length > 0) return;

  const path = findPath(world, c.pos, target);
  if (!path || path.length === 0) {
    c.activity = 'menganggur';
    c.intent = null;
    c.target = null;
    c.path = [];
    c.reason = 'Tidak menemukan jalan';
    return;
  }
  c.path = path;
  c.intent = intent;
  c.target = { x: target.x, y: target.y };
  c.activity = 'berjalan';
  c.reason = reason;
}

/** Mengarahkan karakter bekerja di sebuah bangunan. */
function goWork(world: World, c: Character, b: Building): void {
  const target = interactionTile(world, b);
  const def = BUILDINGS[b.defId];
  if (!target) {
    c.activity = 'menganggur';
    c.intent = null;
    c.target = null;
    c.path = [];
    c.reason = `Tidak ada akses ke ${def.nama}`;
    return;
  }
  const isSite = b.status === 'konstruksi';
  const intent = isSite ? 'membangun' : 'bekerja';
  const reason = isSite ? `Membangun ${def.nama}` : `Bekerja: ${def.nama}`;

  if (manhattan(c.pos, target) <= 0.75) {
    arrive(c, intent, reason);
    return;
  }
  walkTo(world, c, target, intent, `Menuju ${def.nama}`);
}

/** Mengarahkan karakter tidur, di rumah bila memiliki rumah. */
function startSleep(world: World, c: Character): void {
  const home = c.home ? world.buildings[c.home] : null;
  if (!home || home.status !== 'aktif') {
    c.activity = 'tidur';
    c.path = [];
    c.intent = null;
    c.target = null;
    c.reason = 'Tidur di tanah (tidak punya rumah)';
    return;
  }
  const target = interactionTile(world, home);
  if (!target) {
    c.activity = 'tidur';
    c.path = [];
    c.intent = null;
    c.target = null;
    c.reason = 'Tidur tanpa akses ke rumah';
    return;
  }
  if (manhattan(c.pos, target) <= 0.75) {
    arrive(c, 'tidur', 'Tidur di rumah');
    return;
  }
  walkTo(world, c, target, 'tidur', 'Pulang untuk tidur');
}

/** Dicoba ketika seorang penduduk merasa lapar. Mengembalikan true bila berhasil makan. */
export function tryEat(world: World, c: Character): boolean {
  const meal: 'roti' | 'gandum' | null = world.stock.roti >= 1 ? 'roti' : world.stock.gandum >= 1 ? 'gandum' : null;
  if (!meal) {
    c.reason = 'Kelaparan: tidak ada makanan';
    notifyOncePerDay(world, 'noFood', 'Persediaan pangan habis. Penduduk mulai kelaparan.', 'bad');
    return false;
  }
  world.stock[meal] -= 1;
  world.flows[meal].consumed += 1;
  c.needs.satiety = clamp(c.needs.satiety + (meal === 'roti' ? NEED.mealBread : NEED.mealGrain));
  c.lastMeal = meal;
  c.lastMealAge = 0;
  c.activity = 'makan';
  c.reason = meal === 'roti' ? 'Makan roti' : 'Makan gandum mentah (roti habis)';
  if (meal === 'gandum') {
    c.loyalty = clamp(c.loyalty - 0.4);
    notifyOncePerDay(world, 'rawGrain', 'Roti habis. Penduduk terpaksa makan gandum mentah.', 'warn');
    notify(world, `${c.name} makan gandum mentah.`, 'warn');
  }
  return true;
}

/** Rule-based decision: makan > tidur > bekerja > membangun > menganggur. */
export function decideCharacter(world: World, c: Character): void {
  if (!c.alive) return;
  const hour = world.clock.hourOfDay;

  if (c.activity === 'makan') c.activity = 'menganggur';

  if (c.activity === 'tidur') {
    const morning = hour >= WORK_START && hour < WORK_END;
    const rested = c.needs.energy >= NEED.wakeAt;
    const tooHungry = c.needs.satiety < 20;
    if (!(rested || (morning && c.needs.energy >= 60) || (morning && tooHungry))) return;
    c.activity = 'menganggur';
    c.reason = 'Bangun';
  }

  if (c.needs.satiety < NEED.eatBelow) {
    if (tryEat(world, c)) return;
  }

  if (hour >= 20 || hour < 5 || c.needs.energy < NEED.sleepBelow) {
    startSleep(world, c);
    return;
  }

  if (hour >= WORK_START && hour < WORK_END) {
    const building = workplaceOf(world, c);
    if (building && building.workers.includes(c.id)) {
      goWork(world, c, building);
      return;
    }
    const site = nearestSite(world, c);
    if (site) {
      goWork(world, c, site);
      return;
    }
  }

  if (c.activity !== 'menganggur' && c.activity !== 'berjalan') {
    c.activity = 'menganggur';
    c.path = [];
    c.intent = null;
    c.target = null;
  }
  c.reason = c.workplace ? 'Di luar jam kerja' : 'Tidak punya pekerjaan tetap';
}
