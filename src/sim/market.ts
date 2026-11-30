import { BUILDINGS } from '../data/buildings';
import { RESOURCE_IDS, type ResourceId } from '../data/resources';

import { addStock, canAffordMoney, spendMoney, storageCapacity, totalStock } from './economy';
import { logChronicle, notify } from './journal';
import { seasonOf } from './seasons';
import type { Building, World } from './types';

/** Batas unit yang boleh diperdagangkan per hari, agar pasar tidak jadi mesin uang. */
export const TRADE_DAILY_LIMIT = 80;

export const BASE_PRICE: Record<ResourceId, number> = {
  kayu: 2,
  gandum: 3,
  tepung: 5,
  roti: 8,
};

/** Selisih harga beli dan jual (pedagang mengambil untung). */
const BUY_MARKUP = 1.25;
const SELL_MARKDOWN = 0.7;

export function activeMarket(world: World): Building | null {
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b && b.status === 'aktif' && BUILDINGS[b.defId].trade) return b;
  }
  return null;
}

function hash01(seed: number, a: number, b: number): number {
  let n = Math.imul(seed ^ 0x2f6b1d, 374761393) ^ Math.imul(a * 31 + b + 5, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** Pengali harga: musim (pangan mahal saat dingin) dan gejolak harian. */
export function priceMultiplier(world: World, res: ResourceId): number {
  const season = seasonOf(world).id;
  let seasonal = 1;
  if (res === 'kayu') seasonal = season === 'dingin' ? 1.3 : 1;
  else seasonal = season === 'dingin' ? 1.4 : season === 'gugur' ? 0.8 : season === 'panas' ? 0.95 : 1;
  const noise = 0.9 + 0.2 * hash01(world.seed, world.clock.day, RESOURCE_IDS.indexOf(res));
  return seasonal * noise;
}

export function unitPrices(world: World, res: ResourceId): { buy: number; sell: number } {
  const base = BASE_PRICE[res] * priceMultiplier(world, res);
  return { buy: base * BUY_MARKUP, sell: base * SELL_MARKDOWN };
}

export function quote(world: World, res: ResourceId, qty: number, mode: 'buy' | 'sell'): number {
  const prices = unitPrices(world, res);
  return mode === 'buy' ? Math.ceil(prices.buy * qty) : Math.floor(prices.sell * qty);
}

export interface TradeResult {
  ok: boolean;
  reason: string;
}

export function canTrade(world: World, res: ResourceId, qty: number, mode: 'buy' | 'sell'): TradeResult {
  if (!activeMarket(world)) return { ok: false, reason: 'Bangun Pasar terlebih dahulu.' };
  if (qty <= 0) return { ok: false, reason: 'Jumlah tidak valid.' };
  if (world.tradedToday + qty > TRADE_DAILY_LIMIT) {
    return { ok: false, reason: `Batas dagang harian tercapai (${TRADE_DAILY_LIMIT} unit).` };
  }
  const total = quote(world, res, qty, mode);
  if (mode === 'buy') {
    if (!canAffordMoney(world, total)) return { ok: false, reason: `Kas kurang: butuh ${total} koin.` };
    if (totalStock(world) + qty > storageCapacity(world)) return { ok: false, reason: 'Gudang tidak muat.' };
  } else if (world.stock[res] < qty) {
    return { ok: false, reason: 'Stok tidak cukup.' };
  }
  return { ok: true, reason: '' };
}

export function trade(world: World, res: ResourceId, qty: number, mode: 'buy' | 'sell'): TradeResult {
  const check = canTrade(world, res, qty, mode);
  if (!check.ok) return check;
  const total = quote(world, res, qty, mode);
  if (mode === 'buy') {
    spendMoney(world, total);
    addStock(world, res, qty);
    logChronicle(world, 'ekonomi', `Membeli ${qty} ${res} di pasar seharga ${total} koin.`);
    notify(world, `Membeli ${qty} ${res} (−${total} koin).`, 'info');
  } else {
    world.stock[res] -= qty;
    world.flows[res].consumed += qty;
    world.money += total;
    logChronicle(world, 'ekonomi', `Menjual ${qty} ${res} di pasar seharga ${total} koin.`);
    notify(world, `Menjual ${qty} ${res} (+${total} koin).`, 'good');
  }
  world.tradedToday += qty;
  return { ok: true, reason: '' };
}
