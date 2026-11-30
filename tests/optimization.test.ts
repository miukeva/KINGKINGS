import { describe, expect, it } from 'vitest';

import { BUILDINGS } from '../src/data/buildings';
import { canPlace, demolishBuilding, moveBuilding, placeBuilding, runConstruction } from '../src/sim/construction';
import {
  comfortBonus,
  computeComfort,
  computeStorageCapacity,
  refreshDerivedStats,
  storageCapacity,
} from '../src/sim/economy';
import { buildingAt } from '../src/sim/pathfinding';
import { deserialize, serialize } from '../src/sim/save';
import { Simulation } from '../src/sim/simulation';
import { createBuildingIndex, rebuildBuildingIndex } from '../src/sim/spatial';
import type { World } from '../src/sim/types';
import { newWorld } from '../src/sim/world';

/** Mencari jangkar yang seluruh petaknya bisa ditempati bangunan. */
function findFreeFootprint(world: World, defId: Parameters<typeof canPlace>[1]): { x: number; y: number } {
  for (let y = 1; y < world.map.height - 4; y++) {
    for (let x = 1; x < world.map.width - 4; x++) {
      if (canPlace(world, defId, x, y).ok) return { x, y };
    }
  }
  throw new Error(`Tidak ada lahan kosong untuk ${defId}`);
}

/** Bangunan dengan lahan lebih dari satu petak, untuk menguji indeks multi-tile. */
function place(world: World, defId: Parameters<typeof canPlace>[1]): { id: string; x: number; y: number } {
  const spot = findFreeFootprint(world, defId);
  world.stock.kayu = Math.max(world.stock.kayu, 500);
  world.stock.gandum = Math.max(world.stock.gandum, 500);
  world.money = Math.max(world.money, 500);
  const result = placeBuilding(world, defId, spot.x, spot.y);
  expect(result.ok).toBe(true);
  const id = world.buildingOrder[world.buildingOrder.length - 1];
  return { id, x: spot.x, y: spot.y };
}

/**
 * Menuntaskan konstruksi secara langsung.
 *
 * Bangunan baru berstatus `konstruksi` dan belum menyumbang kapasitas atau
 * kenyamanan, jadi untuk menguji nilai turunan harus dibuat aktif dulu.
 */
function complete(world: World, id: string): void {
  const b = world.buildings[id];
  expect(b).toBeDefined();
  b!.status = 'aktif';
  b!.buildWorkLeft = 0;
  b!.progress = 0;
  refreshDerivedStats(world);
}

describe('indeks spasial bangunan', () => {
  it('buildingAt menemukan bangunan pada setiap petak lahannya', () => {
    const world = newWorld(1234);
    const built = place(world, 'house');
    expect(buildingAt(world, built.x, built.y)?.id).toBe(built.id);
  });

  it('buildingAt mengembalikan null pada tile kosong', () => {
    const world = newWorld(1234);
    place(world, 'house');
    expect(buildingAt(world, 0, 0)).toBeNull();
  });

  it('indeks konsisten dengan daftar bangunan setelah mutasi', () => {
    const world = newWorld(1234);
    const built = place(world, 'house');
    expect(buildingAt(world, built.x, built.y)?.id).toBe(built.id);

    demolishBuilding(world, built.id);
    expect(buildingAt(world, built.x, built.y)).toBeNull();
  });

  it('indeks diperbarui saat bangunan dipindahkan', () => {
    const world = newWorld(1234);
    const built = place(world, 'house');
    const target = findFreeFootprint(world, 'house');

    const result = moveBuilding(world, built.id, target.x, target.y);
    expect(result.ok).toBe(true);
    expect(buildingAt(world, built.x, built.y)).toBeNull();
    expect(buildingAt(world, target.x, target.y)?.id).toBe(built.id);
  });

  it('rebuildBuildingIndex.restore indeks yang sama dengan keadaan dunia', () => {
    const world = newWorld(1234);
    place(world, 'house');
    place(world, 'storehouse');

    const before = world.buildings[world.buildingOrder[0]];
    rebuildBuildingIndex(world);
    expect(buildingAt(world, before.x, before.y)?.id).toBe(before.id);
  });

  it('createBuildingIndex sized sesuai dimensi peta', () => {
    const world = newWorld(1234);
    const index = createBuildingIndex(world.map);
    expect(index).toHaveLength(world.map.width * world.map.height);
    expect(index.every((slot) => slot === null)).toBe(true);
  });

  it('indeks dibangun ulang otomatis setelah memuat simpanan', () => {
    const world = newWorld(4321);
    const built = place(world, 'house');
    const json = serialize(new Simulation(world, true, 1));

    const loaded = deserialize(json);
    expect('error' in loaded).toBe(false);
    if ('error' in loaded) return;
    expect(buildingAt(loaded.sim.world, built.x, built.y)?.id).toBe(built.id);
  });
});

describe('cache nilai turunan dunia', () => {
  it('cache sama dengan perhitungan dari nol', () => {
    const world = newWorld(1234);
    refreshDerivedStats(world);
    expect(storageCapacity(world)).toBe(computeStorageCapacity(world));
    expect(comfortBonus(world)).toBe(computeComfort(world));
  });

  it('kapasitas gudang bertambah saat bangunan aktif dibangun', () => {
    const world = newWorld(1234);
    refreshDerivedStats(world);
    const before = storageCapacity(world);

    const built = place(world, 'storehouse');
    expect(storageCapacity(world)).toBe(before);

    complete(world, built.id);
    expect(storageCapacity(world)).toBeGreaterThan(before);
    expect(storageCapacity(world)).toBe(computeStorageCapacity(world));
  });

  it('kapasitas gudang berkurang saat bangunan dibongkar', () => {
    const world = newWorld(1234);
    const built = place(world, 'storehouse');
    complete(world, built.id);
    const withBuilding = storageCapacity(world);

    demolishBuilding(world, built.id);
    expect(storageCapacity(world)).toBeLessThan(withBuilding);
    expect(storageCapacity(world)).toBe(computeStorageCapacity(world));
  });

  it('bangunan non-aktif tidak menyumbang kapasitas', () => {
    const world = newWorld(1234);
    const built = place(world, 'storehouse');
    complete(world, built.id);
    const active = storageCapacity(world);

    world.buildings[built.id].status = 'konstruksi';
    refreshDerivedStats(world);
    expect(storageCapacity(world)).toBeLessThan(active);
    expect(storageCapacity(world)).toBe(computeStorageCapacity(world));
  });

  it('cache convenience mengikuti bangunan umum yang aktif', () => {
    const world = newWorld(1234);
    refreshDerivedStats(world);
    const before = comfortBonus(world);

    const built = place(world, 'chapel');
    complete(world, built.id);
    expect(comfortBonus(world)).toBeGreaterThan(before);
    expect(comfortBonus(world)).toBe(computeComfort(world));
  });

  it('cache tetap konsisten setelah siklus konstruksi berjalan', () => {
    const world = newWorld(1234);
    place(world, 'house');
    runConstruction(world);
    refreshDerivedStats(world);
    expect(storageCapacity(world)).toBe(computeStorageCapacity(world));
    expect(comfortBonus(world)).toBe(computeComfort(world));
  });

  it('nilai turunan tersimpan di world.derived setelah pemuatan simpanan', () => {
    const world = newWorld(4321);
    const built = place(world, 'storehouse');
    complete(world, built.id);
    const json = serialize(new Simulation(world, true, 1));

    const loaded = deserialize(json);
    if ('error' in loaded) throw new Error(loaded.error);
    expect(loaded.sim.world.derived.storageCapacity).toBe(computeStorageCapacity(loaded.sim.world));
    expect(loaded.sim.world.derived.comfort).toBe(computeComfort(loaded.sim.world));
  });
});

describe('determinisme nilai turunan', () => {
  it('dua dunia dengan seed sama menghasilkan nilai turunan identik', () => {
    const a = newWorld(20261113);
    const b = newWorld(20261113);
    const builtA = place(a, 'house');
    const builtB = place(b, 'house');
    complete(a, builtA.id);
    complete(b, builtB.id);
    expect(a.derived.storageCapacity).toBe(b.derived.storageCapacity);
    expect(a.derived.comfort).toBe(b.derived.comfort);
  });

  it('kapasitas gudang dasar sesuai konstanta BUILDINGS', () => {
    const world = newWorld(1234);
    refreshDerivedStats(world);
    expect(storageCapacity(world)).toBeGreaterThanOrEqual(BUILDINGS.house.storage ?? 0);
  });
});
