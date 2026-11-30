import { BUILDINGS, type BuildingId } from '../data/buildings';
import { SETTLEMENT_NAME } from '../data/names';

import { computeSatisfaction, createCharacter } from './characters';
import { GameClock } from './core/clock';
import { Rng } from './core/rng';
import { comfortBonus, emptyFlows, moodModifiers, refreshDerivedStats, storageCapacity, totalStock } from './economy';
import { footprintTiles } from './footprint';
import { autoAssignHomes, autoAssignInitialJobs } from './jobs';
import { logChronicle } from './journal';
import { generateMap } from './map';
import { buildingAt } from './pathfinding';
import { createBuildingIndex, indexBuilding } from './spatial';
import type { Building, Character, Vec2, World, WorldStats } from './types';

export const DEFAULT_SEED = 20261113;

/**
 * Tata letak awal. Setiap bangunan nyata dan ikut simulasi.
 *
 * Bangunan disimpan pada tile jangkar (x/y terkecil), sedangkan luasnya
 * mengikuti `BUILDINGS[defId].size`. Petak tidak boleh saling bertumpuk, tidak
 * boleh menutup jalan, dan bangunan tinggi menyisakan minimal 1 petak kosong
 * satu sama lain agar sprite tidak saling menutupi — lihat tes layout.
 */
const START_LAYOUT: { defId: BuildingId; x: number; y: number }[] = [
  // Blok barat: penebang kayu dekat hutan, ladang, dan dua hunian.
  { defId: 'woodcutter', x: 9, y: 9 }, // 1×1
  { defId: 'farm', x: 11, y: 8 }, // 2×2 → 11..12, 8..9 (ladang rata)
  { defId: 'house', x: 11, y: 11 }, // 1×1
  { defId: 'cottage', x: 11, y: 13 }, // 1×1
  // Blok tengah atas: gudang dan sumur dekat alun-alun jalan.
  { defId: 'storehouse', x: 14, y: 9 }, // 2×2 → 14..15, 9..10
  { defId: 'well', x: 14, y: 12 }, // 1×1
  { defId: 'granary', x: 16, y: 12 }, // 1×1
  // Blok timur atas: pengolahan pangan, dipisah satu petak kosong.
  { defId: 'mill', x: 18, y: 8 }, // 2×2 → 18..19, 8..9
  { defId: 'kitchen', x: 18, y: 11 }, // 2×2 → 18..19, 11..12
  { defId: 'cottage', x: 21, y: 9 }, // 1×1
  { defId: 'house', x: 21, y: 12 }, // 1×1
  // Blok tengah bawah: toko roti di sisi alun-alun.
  { defId: 'bakery', x: 15, y: 15 }, // 2×2 → 15..16, 15..16
  // Blok timur bawah: ladang dan rumah.
  { defId: 'farm', x: 18, y: 15 }, // 2×2 → 18..19, 15..16 (ladang rata)
  { defId: 'orchard', x: 20, y: 15 }, // 2×2 → 20..21, 15..16 (ladang rata)
  { defId: 'house', x: 18, y: 17 }, // 1×1
  { defId: 'cottage', x: 20, y: 17 }, // 1×1
];

const VILLAGER_COUNT = 12;

export function aliveCharacters(world: World): Character[] {
  const out: Character[] = [];
  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (c && c.alive) out.push(c);
  }
  return out;
}

export function recomputeStats(world: World): void {
  // Nilai turunan bangunan ikut disegarkan di sini supaya cache tidak pernah
  // tertinggal satu tick.
  refreshDerivedStats(world);

  let population = 0;
  let dead = 0;
  let satisfactionSum = 0;
  let homeless = 0;
  let hungry = 0;
  let employed = 0;
  const comfort = comfortBonus(world);
  const modifiers = moodModifiers(world);

  for (const id of world.characterOrder) {
    const c = world.characters[id];
    if (!c) continue;
    if (!c.alive) {
      dead++;
      continue;
    }
    population++;
    const hasHome = !!c.home;
    c.satisfaction = computeSatisfaction(c, hasHome, comfort, modifiers);
    satisfactionSum += c.satisfaction;
    if (!hasHome) homeless++;
    if (c.needs.satiety < 30) hungry++;
    if (c.workplace) employed++;
  }

  const food = world.stock.roti + world.stock.gandum * 0.5;
  const dailyNeed = Math.max(0.5, population * 2.2);

  world.stats = {
    population,
    dead,
    avgSatisfaction: population > 0 ? satisfactionSum / population : 0,
    homeless,
    hungry,
    employed,
    idle: population - employed,
    storageUsed: totalStock(world),
    storageCapacity: storageCapacity(world),
    foodDays: food / dailyNeed,
    comfort,
    modifiers,
    taxIncome: world.lastTaxIncome,
  } satisfies WorldStats;
}

function pickSpawn(world: World, rng: Rng): Vec2 {
  for (let i = 0; i < 60; i++) {
    const x = 14 + rng.int(-3, 3);
    const y = 14 + rng.int(-3, 3);
    const tile = world.map.tiles[y * world.map.width + x];
    if (!tile || tile.terrain === 'air') continue;
    if (buildingAt(world, x, y)) continue;
    return { x, y };
  }
  return { x: 14, y: 14 };
}

export interface VillagerOptions {
  /** RNG khusus; default memakai RNG dunia. */
  rng?: Rng;
  age?: number;
  pos?: Vec2;
  reason?: string;
}

/**
 * Menambahkan penduduk baru ke dunia. Nama diusahakan unik, posisi jatuh di
 * area permukiman yang tidak terhalang, dan ID selalu baru.
 */
export function spawnVillager(world: World, opts: VillagerOptions = {}): Character {
  const rng = opts.rng ?? world.rng;
  const used = new Set(world.characterOrder.map((id) => world.characters[id]?.name));
  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = createCharacter(rng, {
      id: `c${world.nextId++}`,
      pos: opts.pos ?? pickSpawn(world, rng),
      age: opts.age,
    });
    if (used.has(candidate.name)) continue;
    if (opts.reason) candidate.reason = opts.reason;
    world.characters[candidate.id] = candidate;
    world.characterOrder.push(candidate.id);
    return candidate;
  }
  const fallback = createCharacter(rng, {
    id: `c${world.nextId++}`,
    pos: opts.pos ?? pickSpawn(world, rng),
    age: opts.age,
  });
  if (opts.reason) fallback.reason = opts.reason;
  world.characters[fallback.id] = fallback;
  world.characterOrder.push(fallback.id);
  return fallback;
}

export function newWorld(seed: number): World {
  const rng = new Rng(seed);
  const map = generateMap(seed);

  const world: World = {
    version: 1,
    seed,
    map,
    clock: new GameClock(1, 6),
    rng,
    stock: { kayu: 90, gandum: 30, tepung: 8, roti: 20 },
    characters: {},
    characterOrder: [],
    buildings: {},
    buildingOrder: [],
    buildingIndex: createBuildingIndex(map),
    derived: { storageCapacity: 0, comfort: 0 },
    chronicle: [],
    notices: [],
    stats: {
      population: 0,
      dead: 0,
      avgSatisfaction: 0,
      homeless: 0,
      hungry: 0,
      employed: 0,
      idle: 0,
      storageUsed: 0,
      storageCapacity: 0,
      foodDays: 0,
      comfort: 0,
      modifiers: [],
      taxIncome: 0,
    },
    flows: emptyFlows(),
    lastDayFlows: emptyFlows(),
    nextId: 1,
    lastProcessedHour: 6,
    lastDailyDay: 0,
    flags: {},
    money: 140,
    lastTaxIncome: 0,
    lastGrowthDay: 1,
    lastBirthDay: 1,
    taxRate: 1,
    effects: [],
    activeEvent: null,
    nextEventDay: 5,
    eventHistory: [],
    tradedToday: 0,
    questsClaimed: [],
    questsDone: [],
    fx: [],
  };

  const setTile = (x: number, y: number, terrain: 'rumput' | 'tanah' | 'hutan' | 'jalan', forest = 0): void => {
    const index = y * world.map.width + x;
    if (!world.map.tiles[index]) return;
    world.map.tiles[index] = { terrain, forest };
  };

  // Hutan yang dijamin dekat permukiman agar penebang kayu langsung berfungsi.
  for (let y = 10; y <= 17; y++) {
    for (let x = 4; x <= 8; x++) setTile(x, y, 'hutan', 200);
  }
  // Area permukiman bersih.
  for (let y = 8; y <= 21; y++) {
    for (let x = 10; x <= 21; x++) setTile(x, y, 'rumput');
  }

  // Jaringan jalan desa: dua jalan utama, dua gang, dan jalan keluar peta.
  for (let y = 6; y <= 24; y++) setTile(13, y, 'jalan');
  for (let y = 9; y <= 20; y++) setTile(10, y, 'jalan');
  for (let y = 8; y <= 20; y++) setTile(17, y, 'jalan');
  for (let x = 6; x <= 26; x++) setTile(x, 14, 'jalan');
  for (let x = 9; x <= 20; x++) setTile(x, 18, 'jalan');
  // Alun-alun kecil di persimpangan utama.
  for (let y = 13; y <= 15; y++) {
    for (let x = 12; x <= 14; x++) setTile(x, y, 'jalan');
  }

  for (const spec of START_LAYOUT) {
    const def = BUILDINGS[spec.defId];

    // Validasi tata letak: seluruh petak harus berupa tanah kosong dan tidak
    // bertumpuk dengan bangunan awal lain.
    for (const tile of footprintTiles(spec.defId, spec.x, spec.y)) {
      const ground = world.map.tiles[tile.y * world.map.width + tile.x];
      if (!ground) {
        throw new Error(`Tata letak awal tidak valid: ${def.nama} keluar dari peta.`);
      }
      if (ground.terrain === 'air' || ground.terrain === 'hutan' || ground.terrain === 'jalan') {
        throw new Error(
          `Tata letak awal tidak valid: ${def.nama} di (${spec.x}, ${spec.y}) menutupi ${ground.terrain}.`,
        );
      }
      const clash = buildingAt(world, tile.x, tile.y);
      if (clash) {
        throw new Error(
          `Tata letak awal bertumpuk: ${def.nama} menimpa ${BUILDINGS[clash.defId].nama} di (${tile.x}, ${tile.y}).`,
        );
      }
    }

    const id = `b${world.nextId++}`;
    const building: Building = {
      id,
      defId: spec.defId,
      x: spec.x,
      y: spec.y,
      status: 'aktif',
      buildWorkLeft: 0,
      buildWorkTotal: def.buildHours,
      workers: [],
      progress: 0,
    };
    world.buildings[id] = building;
    world.buildingOrder.push(id);
    indexBuilding(world.buildingIndex, world.map, building);
  }

  for (let i = 0; i < VILLAGER_COUNT; i++) spawnVillager(world, { rng });

  refreshDerivedStats(world);
  autoAssignHomes(world);
  autoAssignInitialJobs(world);
  recomputeStats(world);

  logChronicle(
    world,
    'umum',
    `Permukiman ${SETTLEMENT_NAME} dimulai dengan ${world.stats.population} penduduk dan ${world.stats.employed} pekerja tetap.`,
  );
  logChronicle(world, 'ekonomi', 'Persediaan awal: 90 kayu, 30 gandum, 8 tepung, 20 roti.');
  return world;
}
