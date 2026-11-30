import { BASE_STORAGE, BUILDINGS } from '../data/buildings';
import { RESOURCE_IDS, type ResourceId } from '../data/resources';

import { seasonOf } from './seasons';
import type { Reason, ResourceFlow, World } from './types';

export function emptyFlows(): Record<ResourceId, ResourceFlow> {
  const out = {} as Record<ResourceId, ResourceFlow>;
  for (const id of RESOURCE_IDS) out[id] = { produced: 0, consumed: 0 };
  return out;
}

/** Menghitung kapasitas penyimpanan dari nol (memindai seluruh bangunan). */
export function computeStorageCapacity(world: World): number {
  let capacity = BASE_STORAGE;
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b && b.status === 'aktif') capacity += BUILDINGS[b.defId].storage ?? 0;
  }
  return capacity;
}

/** Menghitung bonus kenyamanan dari nol (memindai seluruh bangunan). */
export function computeComfort(world: World): number {
  let comfort = 0;
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b && b.status === 'aktif') comfort += BUILDINGS[b.defId].comfort ?? 0;
  }
  return Math.min(16, comfort);
}

/**
 * Memperbarui cache nilai turunan dunia.
 *
 * Dipanggil setiap tick jam dan setiap kali bangunan berubah status, sehingga
 * `storageCapacity`/`comfortBonus` tidak perlu memindai seluruh bangunan
 * berulang kali di dalam jalur produksi yang sangat panas.
 */
export function refreshDerivedStats(world: World): void {
  world.derived.storageCapacity = computeStorageCapacity(world);
  world.derived.comfort = computeComfort(world);
}

/** Kapasitas penyimpanan total (dari cache). */
export function storageCapacity(world: World): number {
  return world.derived.storageCapacity;
}

/** Bonus kepuasan dari fasilitas umum aktif (dari cache). */
export function comfortBonus(world: World): number {
  return world.derived.comfort;
}

export function totalStock(world: World): number {
  let total = 0;
  for (const id of RESOURCE_IDS) total += world.stock[id];
  return total;
}

/** Menambah stok sebatas kapasitas gudang. Mengembalikan jumlah yang diterima. */
export function addStock(world: World, resource: ResourceId, amount: number): number {
  const room = Math.max(0, storageCapacity(world) - totalStock(world));
  const accepted = Math.min(amount, room);
  world.stock[resource] += accepted;
  world.flows[resource].produced += accepted;
  return accepted;
}

export function canAfford(world: World, cost: Partial<Record<ResourceId, number>>): boolean {
  for (const [res, qty] of Object.entries(cost) as [ResourceId, number][]) {
    if (world.stock[res] < qty) return false;
  }
  return true;
}

export function spendResources(world: World, cost: Partial<Record<ResourceId, number>>): void {
  for (const [res, qty] of Object.entries(cost) as [ResourceId, number][]) {
    world.stock[res] = Math.max(0, world.stock[res] - qty);
  }
}

export function costLabel(cost: Partial<Record<ResourceId, number>>): string {
  return (Object.entries(cost) as [ResourceId, number][]).map(([res, qty]) => `${qty} ${res}`).join(' + ');
}

/** Rata-rata koin pajak per penduduk per hari pada kepuasan 50%. */
export const TAX_PER_CAPITA = 2.4;

/**
 * Perkiraan pajak yang bisa ditarik pada pergantian hari berikutnya.
 * Penduduk yang lebih puas membayar lebih banyak; permukiman yang sejahtera
 * juga mendapat sedikit tambahan dari fasilitas umum.
 */
export function dailyTaxIncome(world: World): number {
  const population = world.stats.population;
  if (population <= 0) return 0;
  const moodFactor = 0.4 + (world.stats.avgSatisfaction / 100) * 1.4;
  const comfortFactor = 1 + world.stats.comfort * 0.01;
  const policy = TAX_POLICIES[world.taxRate].incomeMul;
  return Math.round(population * TAX_PER_CAPITA * moodFactor * comfortFactor * policy);
}

export interface TaxPolicy {
  nama: string;
  deskripsi: string;
  incomeMul: number;
  mood: number;
}

/** Kebijakan pajak: pendapatan tinggi dibayar dengan kepuasan rakyat. */
export const TAX_POLICIES: readonly TaxPolicy[] = [
  { nama: 'Ringan', deskripsi: 'Rakyat lega: kepuasan +3, tetapi pajak hanya 60%.', incomeMul: 0.6, mood: 3 },
  { nama: 'Normal', deskripsi: 'Seimbang: pajak penuh tanpa pengaruh pada kepuasan.', incomeMul: 1, mood: 0 },
  { nama: 'Berat', deskripsi: 'Kas melimpah (150%), tetapi kepuasan turun 6.', incomeMul: 1.5, mood: -6 },
];

/** Modifier kepuasan global: musim, kebijakan pajak, dan efek sementara. */
export function moodModifiers(world: World): Reason[] {
  const out: Reason[] = [];
  const season = seasonOf(world);
  if (season.mood !== 0) out.push({ label: season.nama, value: season.mood });
  const tax = TAX_POLICIES[world.taxRate];
  if (tax.mood !== 0) out.push({ label: `Pajak ${tax.nama.toLowerCase()}`, value: tax.mood });
  for (const effect of world.effects) {
    if (effect.mood && effect.untilDay >= world.clock.day) out.push({ label: effect.label, value: effect.mood });
  }
  return out;
}

export function canAffordMoney(world: World, amount: number): boolean {
  return world.money >= amount;
}

export function spendMoney(world: World, amount: number): void {
  world.money = Math.max(0, world.money - amount);
}

export function coinLabel(amount: number): string {
  return `${amount} koin`;
}
