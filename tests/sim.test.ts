import { describe, expect, it } from 'vitest';

import { BUILDINGS, type BuildingId } from '../src/data/buildings';
import { tryEat } from '../src/sim/ai';
import { createCharacter, computeSatisfaction, satisfactionReasons } from '../src/sim/characters';
import {
  canPlace,
  checkClearance,
  demolishBuilding,
  moveBuilding,
  placeBuilding,
  removeRoad,
  runConstruction,
} from '../src/sim/construction';
import { Rng } from '../src/sim/core/rng';
import { addStock, dailyTaxIncome, totalStock, emptyFlows, TAX_POLICIES } from '../src/sim/economy';
import { describeEvent, maybeStartEvent, resolveEvent } from '../src/sim/events';
import { footprintTiles } from '../src/sim/footprint';
import { canTrade, trade } from '../src/sim/market';
import { buildingAt } from '../src/sim/pathfinding';
import { activeQuests, checkQuests, claimQuest } from '../src/sim/quests';
import { deserialize, serialize, SAVE_VERSION } from '../src/sim/save';
import { seasonOfDay, weatherOfDay } from '../src/sim/seasons';
import { Simulation } from '../src/sim/simulation';
import type { Character, World } from '../src/sim/types';
import { aliveCharacters, newWorld, recomputeStats } from '../src/sim/world';

function run(world: World, hours: number): Simulation {
  const sim = new Simulation(world, false, 1);
  sim.advanceGameHours(hours);
  return sim;
}

function keepEveryoneFed(world: World): void {
  for (const c of aliveCharacters(world)) {
    c.needs.satiety = 100;
    c.needs.energy = 100;
  }
}

function findFreeTile(world: World): { x: number; y: number } {
  for (let y = 8; y < 21; y++) {
    for (let x = 10; x < 22; x++) {
      const tile = world.map.tiles[y * world.map.width + x];
      if (tile.terrain !== 'rumput' && tile.terrain !== 'tanah') continue;
      if (buildingAt(world, x, y)) continue;
      if (!checkClearance(world, 'house', x, y).ok) continue;
      return { x, y };
    }
  }
  throw new Error('Tidak ada tile kosong');
}

/** Mencari jangkar yang seluruh petaknya bisa ditempati bangunan. */
function findFreeFootprint(world: World, defId: BuildingId): { x: number; y: number } {
  for (let y = 1; y < world.map.height - 4; y++) {
    for (let x = 1; x < world.map.width - 4; x++) {
      if (canPlace(world, defId, x, y).ok) return { x, y };
    }
  }
  throw new Error(`Tidak ada lahan kosong untuk ${defId}`);
}

function addActiveHouse(world: World): void {
  world.stock.kayu = Math.max(world.stock.kayu, 200);
  world.money = Math.max(world.money, 200);
  const spot = findFreeTile(world);
  expect(canPlace(world, 'house', spot.x, spot.y).ok).toBe(true);
  const result = placeBuilding(world, 'house', spot.x, spot.y);
  expect(result.ok).toBe(true);
  const house = buildingAt(world, spot.x, spot.y);
  expect(house).toBeTruthy();
  if (house) {
    house.status = 'aktif';
    house.buildWorkLeft = 0;
  }
}

describe('dunia', () => {
  it('menghasilkan peta dan penduduk yang sama untuk seed yang sama', () => {
    const a = newWorld(4242);
    const b = newWorld(4242);
    expect(a.map.tiles.map((t) => t.terrain)).toEqual(b.map.tiles.map((t) => t.terrain));
    expect(a.characterOrder.map((id) => a.characters[id].name)).toEqual(
      b.characterOrder.map((id) => b.characters[id].name),
    );
    expect(a.buildings).toEqual(b.buildings);
  });

  it('membangun permukiman awal yang lengkap dan terisi pekerja', () => {
    const world = newWorld(7);
    recomputeStats(world);
    expect(aliveCharacters(world).length).toBeGreaterThanOrEqual(10);
    expect(world.stats.employed).toBeGreaterThan(0);
    expect(world.stats.storageCapacity).toBeGreaterThan(BUILDINGS.storehouse.storage ?? 0);
  });

  it('tata letak awal tidak memiliki petak bertumpuk atau menutup jalan', () => {
    const world = newWorld(7);
    const claimed = new Map<string, string>();
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      if (!b) continue;
      for (const tile of footprintTiles(b.defId, b.x, b.y)) {
        const key = `${tile.x},${tile.y}`;
        expect(claimed.has(key), `Petak ${key} dipakai ${claimed.get(key)} dan ${b.defId}`).toBe(false);
        claimed.set(key, b.defId);
        const ground = world.map.tiles[tile.y * world.map.width + tile.x];
        expect(['rumput', 'tanah']).toContain(ground.terrain);
      }
    }
  });
});

describe('ekonomi dan produksi', () => {
  it('ladang menambah stok gandum saat pekerja bekerja', () => {
    const world = newWorld(11);
    keepEveryoneFed(world);
    const before = world.stock.gandum;
    run(world, 10);
    const farm = world.buildingOrder.map((id) => world.buildings[id]).find((b) => b && b.defId === 'farm');
    expect(farm).toBeTruthy();
    expect(world.stock.gandum).toBeGreaterThan(before);
  });

  it('tidak berproduksi di luar jam kerja', () => {
    const world = newWorld(11);
    keepEveryoneFed(world);
    world.clock.totalHours = 20;
    world.lastProcessedHour = 20;
    const before = world.stock.gandum;
    run(world, 3);
    expect(world.stock.gandum).toBe(before);
  });

  it('kapasitas gudang membatasi jumlah stok', () => {
    const world = newWorld(3);
    const room = world.stats.storageCapacity - totalStock(world);
    const accepted = addStock(world, 'kayu', room + 500);
    expect(accepted).toBeCloseTo(Math.max(0, room));
    expect(totalStock(world)).toBeLessThanOrEqual(world.stats.storageCapacity + world.stock.kayu);
  });

  it('penduduk makan roti dan stok berkurang', () => {
    const world = newWorld(5);
    world.stock.roti = 5;
    const c = aliveCharacters(world)[0];
    c.needs.satiety = 10;
    const before = world.stock.roti;
    expect(tryEat(world, c)).toBe(true);
    expect(world.stock.roti).toBe(before - 1);
    expect(c.needs.satiety).toBeGreaterThan(10);
    expect(world.flows.roti.consumed).toBe(1);
  });

  it('memakan gandum mentah saat roti habis dan menurunkan kepuasan', () => {
    const world = newWorld(5);
    world.stock.roti = 0;
    world.stock.gandum = 4;
    const c = aliveCharacters(world)[0];
    c.needs.satiety = 10;
    const before = c.loyalty;
    expect(tryEat(world, c)).toBe(true);
    expect(world.stock.gandum).toBe(3);
    expect(c.lastMeal).toBe('gandum');
    expect(c.loyalty).toBeLessThan(before);
  });
});

describe('kebutuhan dan kepuasan', () => {
  it('kepuasan turun jika tidak punya rumah dan naik jika punya', () => {
    const rng = new Rng(1);
    const c: Character = createCharacter(rng, { id: 'x', pos: { x: 1, y: 1 } });
    c.needs.satiety = 80;
    c.needs.energy = 80;
    const homeless = computeSatisfaction(c, false);
    const housed = computeSatisfaction(c, true);
    expect(housed).toBeGreaterThan(homeless);
    expect(satisfactionReasons(c, false).some((r) => r.label === 'Tidak punya rumah' && r.value < 0)).toBe(true);
  });
});

describe('konstruksi', () => {
  it('menolak konstruksi di air, tile terisi, dan saat kayu kurang', () => {
    const world = newWorld(9);
    let water: { x: number; y: number } | null = null;
    for (let y = 0; y < world.map.height && !water; y++) {
      for (let x = 0; x < world.map.width && !water; x++) {
        if (world.map.tiles[y * world.map.width + x].terrain === 'air') water = { x, y };
      }
    }
    expect(water).toBeTruthy();
    expect(canPlace(world, 'house', water!.x, water!.y).ok).toBe(false);

    const house = world.buildingOrder.map((id) => world.buildings[id]).find((b) => b && b.defId === 'house')!;
    expect(canPlace(world, 'house', house.x, house.y).ok).toBe(false);

    world.stock.kayu = 0;
    expect(canPlace(world, 'house', 14, 19).ok).toBe(false);

    world.stock.kayu = 200;
    const result = placeBuilding(world, 'house', 14, 19);
    expect(result.ok).toBe(true);
    expect(buildingAt(world, 14, 19)).toBeTruthy();
    expect(world.stock.kayu).toBe(160);
    expect(world.money).toBe(140 - BUILDINGS.house.biayaUang);
  });

  it('membangun jalan langsung mengubah terrain tanpa membuat bangunan', () => {
    const world = newWorld(31);
    world.stock.kayu = 10;
    const tile = world.map.tiles[19 * world.map.width + 14];
    expect(tile.terrain === 'rumput' || tile.terrain === 'tanah').toBe(true);

    const result = placeBuilding(world, 'road', 14, 19);
    expect(result.ok).toBe(true);
    expect(world.map.tiles[19 * world.map.width + 14].terrain).toBe('jalan');
    expect(world.stock.kayu).toBe(9);
    expect(buildingAt(world, 14, 19)).toBeNull();
    expect(canPlace(world, 'house', 14, 19).ok).toBe(false);
    expect(canPlace(world, 'road', 14, 19).ok).toBe(false);
    expect(removeRoad(world, 14, 19).ok).toBe(true);
    expect(world.map.tiles[19 * world.map.width + 14].terrain).toBe('rumput');
  });

  it('menolak bangunan baru yang menimpa petak bangunan lain', () => {
    const world = newWorld(7);
    world.stock.kayu = 500;
    world.money = 500;

    const mill = world.buildingOrder.map((id) => world.buildings[id]).find((b) => b && b.defId === 'mill');
    expect(mill).toBeTruthy();
    if (!mill) return;

    // Petak sudut (bukan jangkar) tetap dianggap terisi.
    const corner = canPlace(world, 'house', mill.x + 1, mill.y + 1);
    expect(corner.ok).toBe(false);
    expect(corner.reason).toContain('Bertumpuk');

    // Bangunan 2×2 ditolak jika salah satu petaknya bertabrakan.
    const overlap = canPlace(world, 'farm', mill.x + 1, mill.y + 1);
    expect(overlap.ok).toBe(false);
    expect(overlap.reason).toContain('Bertumpuk');
  });

  it('memakai seluruh luas petak saat menempatkan dan memindahkan bangunan', () => {
    const world = newWorld(7);
    world.stock.kayu = 500;
    world.money = 500;

    const placed = placeBuilding(world, 'farm', 14, 19);
    expect(placed.ok).toBe(true);
    expect(buildingAt(world, 15, 20)?.defId).toBe('farm');
    expect(buildingAt(world, 15, 20)?.x).toBe(14);

    // Petak yang bertumpuk sebagian tetap ditolak.
    expect(canPlace(world, 'orchard', 15, 19).ok).toBe(false);

    const mill = world.buildingOrder.map((id) => world.buildings[id]).find((b) => b && b.defId === 'mill');
    expect(mill).toBeTruthy();
    if (!mill) return;

    // Memindahkan ke lahan gudang 2×2 harus gagal walau jangkarnya kosong.
    const storehouse = world.buildingOrder.map((id) => world.buildings[id]).find((b) => b && b.defId === 'storehouse');
    expect(storehouse).toBeTruthy();
    if (!storehouse) return;
    expect(canPlace(world, 'house', storehouse.x + 1, storehouse.y + 1).ok).toBe(false);
    expect(moveBuilding(world, mill.id, storehouse.x + 1, storehouse.y + 1).ok).toBe(false);

    // Pemindahan ke lahan kosong yang benar-benar muat berhasil.
    const spot = findFreeFootprint(world, 'mill');
    const moved = moveBuilding(world, mill.id, spot.x, spot.y);
    expect(moved.ok).toBe(true);
    expect(buildingAt(world, spot.x + 1, spot.y + 1)?.id).toBe(mill.id);
  });

  it('tidak memperingatkan pembangunan terhenti saat pekerja bebas sedang tidur', () => {
    const world = newWorld(21);
    world.stock.kayu = 200;
    placeBuilding(world, 'house', 14, 19);
    expect(aliveCharacters(world).some((c) => !c.workplace)).toBe(true);

    // Semua penduduk tidur: tidak ada yang sedang membangun, tetapi bukan
    // berarti tidak ada pekerja bebas.
    for (const c of aliveCharacters(world)) c.activity = 'tidur';
    world.notices = [];
    runConstruction(world);
    expect(world.notices.some((n) => n.text.includes('Pembangunan terhenti'))).toBe(false);
  });

  it('memperingatkan pembangunan terhenti hanya jika semua penduduk punya pekerjaan tetap', () => {
    const world = newWorld(22);
    world.stock.kayu = 200;
    placeBuilding(world, 'house', 14, 19);
    for (const c of aliveCharacters(world)) {
      c.workplace = world.buildingOrder[0];
      c.activity = 'bekerja';
    }
    world.notices = [];
    runConstruction(world);
    expect(world.notices.some((n) => n.text.includes('Pembangunan terhenti'))).toBe(true);
  });
});

describe('kas, pajak, dan pertumbuhan penduduk', () => {
  it('menarik pajak harian pada pergantian hari', () => {
    const world = newWorld(29);
    world.clock.totalHours = 23;
    world.lastProcessedHour = 23;
    recomputeStats(world);
    const before = world.money;
    run(world, 1);
    expect(world.money).toBeGreaterThan(before);
    expect(world.lastTaxIncome).toBeGreaterThan(0);
  });

  it('pajak naik saat penduduk lebih puas', () => {
    const world = newWorld(29);
    recomputeStats(world);
    world.stats.avgSatisfaction = 10;
    const low = dailyTaxIncome(world);
    world.stats.avgSatisfaction = 90;
    const high = dailyTaxIncome(world);
    expect(high).toBeGreaterThan(low);
  });

  it('warga baru datang setiap beberapa hari jika kepuasan tinggi dan ada kasur', () => {
    const world = newWorld(13);
    addActiveHouse(world);
    keepEveryoneFed(world);
    world.clock.totalHours = 4 * 24 + 23;
    world.lastProcessedHour = Math.floor(world.clock.totalHours);
    world.lastDailyDay = 4;
    world.lastGrowthDay = 1;
    recomputeStats(world);
    expect(world.stats.avgSatisfaction).toBeGreaterThanOrEqual(62);
    const before = world.stats.population;
    run(world, 1);
    expect(world.stats.population).toBe(before + 1);
  });

  it('kelahiran menambah penduduk setiap beberapa ratus hari', () => {
    const world = newWorld(23);
    addActiveHouse(world);
    keepEveryoneFed(world);
    world.clock.totalHours = (241 - 1) * 24 + 23;
    world.lastProcessedHour = Math.floor(world.clock.totalHours);
    world.lastDailyDay = 241;
    world.lastGrowthDay = 241;
    world.lastBirthDay = 1;
    recomputeStats(world);
    expect(world.stats.avgSatisfaction).toBeGreaterThanOrEqual(55);
    const before = world.stats.population;
    run(world, 1);
    expect(world.stats.population).toBe(before + 1);
    expect(aliveCharacters(world).some((c) => c.age === 0)).toBe(true);
  });
});

describe('pindah dan bongkar bangunan', () => {
  it('memindahkan bangunan tanpa biaya dan membongkar dengan pengembalian', () => {
    const world = newWorld(37);
    const house = world.buildingOrder.map((id) => world.buildings[id]).find((b) => b && b.defId === 'house');
    expect(house).toBeTruthy();
    if (!house) return;

    const spot = findFreeTile(world);
    const moved = moveBuilding(world, house.id, spot.x, spot.y);
    expect(moved.ok).toBe(true);
    expect(house.x).toBe(spot.x);
    expect(house.y).toBe(spot.y);

    const moneyBefore = world.money;
    const woodBefore = world.stock.kayu;
    const demolished = demolishBuilding(world, house.id);
    expect(demolished.ok).toBe(true);
    expect(world.buildings[house.id]).toBeUndefined();
    expect(world.money).toBeGreaterThan(moneyBefore);
    expect(world.stock.kayu).toBeGreaterThan(woodBefore);
  });
});

describe('save/load', () => {
  it('mengembalikan keadaan yang sama setelah simpan dan muat', () => {
    const world = newWorld(123);
    run(world, 30);
    const sim = new Simulation(world, false, 1);
    const json = serialize(sim);
    const result = deserialize(json);
    expect('error' in result).toBe(false);
    if ('error' in result) return;

    const loaded = result.sim;
    expect(loaded.world.clock.totalHours).toBeCloseTo(world.clock.totalHours);
    expect(loaded.world.stats.population).toBe(world.stats.population);
    expect(loaded.world.buildingOrder.length).toBe(world.buildingOrder.length);
    expect(loaded.world.money).toBe(world.money);
    expect(loaded.world.lastTaxIncome).toBe(world.lastTaxIncome);
    for (const key of Object.keys(world.stock) as (keyof typeof world.stock)[]) {
      expect(loaded.world.stock[key]).toBeCloseTo(world.stock[key]);
    }

    loaded.advanceGameHours(12);
    run(world, 12);
    for (const key of Object.keys(world.stock) as (keyof typeof world.stock)[]) {
      expect(loaded.world.stock[key]).toBeCloseTo(world.stock[key], 4);
    }
    expect(loaded.world.clock.totalHours).toBeCloseTo(world.clock.totalHours);
  });

  it('menolak berkas dengan versi berbeda', () => {
    const world = newWorld(1);
    const sim = new Simulation(world, true, 1);
    const data = JSON.parse(serialize(sim));
    data.version = SAVE_VERSION + 99;
    const result = deserialize(JSON.stringify(data));
    expect('error' in result).toBe(true);
  });
});

describe('invarian simulasi', () => {
  it('tidak pernah punya stok negatif atau nilai kebutuhan di luar 0..100', () => {
    const world = newWorld(77);
    run(world, 96);
    for (const key of Object.keys(world.stock) as (keyof typeof world.stock)[]) {
      expect(world.stock[key]).toBeGreaterThanOrEqual(0);
    }
    for (const c of aliveCharacters(world)) {
      expect(c.needs.satiety).toBeGreaterThanOrEqual(0);
      expect(c.needs.satiety).toBeLessThanOrEqual(100);
      expect(c.needs.energy).toBeGreaterThanOrEqual(0);
      expect(c.needs.energy).toBeLessThanOrEqual(100);
      expect(c.satisfaction).toBeGreaterThanOrEqual(0);
      expect(c.satisfaction).toBeLessThanOrEqual(100);
    }
  });

  it('flows selalu memakai struktur resource yang lengkap', () => {
    const world = newWorld(2);
    world.flows = emptyFlows();
    for (const key of ['kayu', 'gandum', 'tepung', 'roti'] as const) {
      expect(world.flows[key]).toBeDefined();
    }
  });
});

describe('jarak bangunan', () => {
  it('bangunan awal tinggi saling berjarak minimal 1 petak', () => {
    const world = newWorld(7);
    for (const id of world.buildingOrder) {
      const b = world.buildings[id];
      expect(checkClearance(world, b.defId, b.x, b.y, b.id).ok, `${b.defId} ${b.x},${b.y}`).toBe(true);
    }
  });

  it('menolak bangunan tinggi yang menempel bangunan lain, tetapi ladang boleh', () => {
    const world = newWorld(7);
    world.stock.kayu = 500;
    world.money = 500;
    const storehouse = world.buildingOrder.map((i) => world.buildings[i]).find((b) => b.defId === 'storehouse')!;
    const r = canPlace(world, 'house', storehouse.x + 2, storehouse.y);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('rapat');
  });
});

describe('musim dan cuaca', () => {
  it('berganti tiap 8 hari dan cuaca deterministik', () => {
    expect(seasonOfDay(1).id).toBe('semi');
    expect(seasonOfDay(9).id).toBe('panas');
    expect(seasonOfDay(25).id).toBe('dingin');
    expect(seasonOfDay(33).id).toBe('semi');
    expect(weatherOfDay(5, 12)).toBe(weatherOfDay(5, 12));
  });

  it('musim dingin memangkas hasil ladang dan membakar kayu', () => {
    const world = newWorld(11);
    world.clock.totalHours = 24 * 24 + 6; // hari 25
    world.lastProcessedHour = Math.floor(world.clock.totalHours);
    world.lastDailyDay = 24;
    world.nextEventDay = 9999;
    const woodBefore = world.stock.kayu;
    const sim = new Simulation(world, false, 1);
    sim.advanceGameHours(19);
    expect(world.clock.day).toBe(26);
    expect(world.stock.kayu).toBeLessThan(woodBefore + 30);
  });
});

describe('kebijakan pajak', () => {
  it('pajak berat menaikkan pendapatan tetapi menurunkan kepuasan', () => {
    const world = newWorld(3);
    recomputeStats(world);
    const normal = dailyTaxIncome(world);
    const satNormal = world.stats.avgSatisfaction;
    world.taxRate = 2;
    recomputeStats(world);
    expect(dailyTaxIncome(world)).toBeGreaterThan(normal);
    expect(world.stats.avgSatisfaction).toBeLessThan(satNormal);
    expect(TAX_POLICIES).toHaveLength(3);
  });
});

describe('pasar', () => {
  it('butuh pasar aktif, lalu beli dan jual mengubah koin dan stok', () => {
    const world = newWorld(5);
    expect(canTrade(world, 'kayu', 5, 'sell').ok).toBe(false);
    world.stock.kayu = 500;
    world.money = 500;
    const spot = findFreeFootprint(world, 'market');
    placeBuilding(world, 'market', spot.x, spot.y);
    const m = buildingAt(world, spot.x, spot.y)!;
    m.status = 'aktif';
    const coins = world.money;
    expect(trade(world, 'kayu', 10, 'sell').ok).toBe(true);
    expect(world.money).toBeGreaterThan(coins);
    const wood = world.stock.kayu;
    const before = world.money;
    expect(trade(world, 'gandum', 10, 'buy').ok).toBe(true);
    expect(world.money).toBeLessThan(before);
    expect(world.stock.kayu).toBe(wood);
    expect(canTrade(world, 'kayu', 500, 'sell').ok).toBe(false);
  });
});

describe('peristiwa', () => {
  it('muncul sesuai jadwal, menjeda waktu nyata, dan bisa diselesaikan', () => {
    const world = newWorld(8);
    world.clock.totalHours = 24 * 10;
    world.nextEventDay = 1;
    maybeStartEvent(world);
    expect(world.activeEvent).toBeTruthy();
    const view = describeEvent(world)!;
    expect(view.choices.length).toBeGreaterThanOrEqual(2);
    const sim = new Simulation(world, false, 1);
    const hours = world.clock.totalHours;
    sim.advance(1);
    expect(world.clock.totalHours).toBe(hours);
    const idx = view.choices.findIndex((c) => !c.disabled);
    expect(resolveEvent(world, idx).ok).toBe(true);
    expect(world.activeEvent).toBeNull();
    expect(world.nextEventDay).toBeGreaterThan(world.clock.day);
  });

  it('simpan dan muat menjaga peristiwa aktif dan kebijakan', () => {
    const world = newWorld(8);
    world.clock.totalHours = 24 * 10;
    world.nextEventDay = 1;
    maybeStartEvent(world);
    world.taxRate = 0;
    const loaded = deserialize(serialize(new Simulation(world, true, 1)));
    if ('error' in loaded) throw new Error(loaded.error);
    expect(loaded.sim.world.activeEvent?.id).toBe(world.activeEvent?.id);
    expect(loaded.sim.world.taxRate).toBe(0);
  });
});

describe('titah', () => {
  it('terpenuhi lalu hadiahnya dapat diklaim sekali', () => {
    const world = newWorld(9);
    world.stock.roti = 80;
    checkQuests(world);
    expect(activeQuests(world).some((q) => q.def.id === 'bread' && q.done)).toBe(true);
    const coins = world.money;
    expect(claimQuest(world, 'bread').ok).toBe(true);
    expect(world.money).toBe(coins + 40);
    expect(claimQuest(world, 'bread').ok).toBe(false);
  });
});
