import { BUILDINGS, isFlatBuilding, type BuildingId } from '../data/buildings';
import type { ResourceId } from '../data/resources';

import { workMultiplier } from './characters';
import {
  canAfford,
  canAffordMoney,
  coinLabel,
  costLabel,
  refreshDerivedStats,
  spendMoney,
  spendResources,
  storageCapacity,
  totalStock,
} from './economy';
import { defSize, footprintCenter, footprintTiles, footprintLabel } from './footprint';
import { autoAssignHomes } from './jobs';
import { logChronicle, notify, notifyOncePerDay, pushFx } from './journal';
import { setTerrain, terrainAt } from './map';
import { buildingAt, isWalkable, manhattan } from './pathfinding';
import { indexBuilding, unindexBuilding } from './spatial';
import type { Building, World } from './types';

export interface PlaceCheck {
  ok: boolean;
  reason: string;
}

/**
 * Memeriksa seluruh petak lahan yang akan ditempati bangunan.
 *
 * Bangunan besar tidak boleh menimpa bangunan yang sudah ada, walaupun yang
 * bertabrakan hanya salah satu petak pinggirnya. Bangunan yang sedang
 * dipindahkan (`ignoreId`) dikecualikan agar tidak menabrak dirinya sendiri.
 */
function checkFootprint(world: World, defId: BuildingId, x: number, y: number, ignoreId?: string): PlaceCheck {
  for (const tile of footprintTiles(defId, x, y)) {
    if (tile.x < 0 || tile.y < 0 || tile.x >= world.map.width || tile.y >= world.map.height) {
      return { ok: false, reason: 'Lahan bangunan keluar dari peta' };
    }
    const ground = world.map.tiles[tile.y * world.map.width + tile.x];
    if (ground.terrain === 'air') return { ok: false, reason: 'Lahan bangunan menutupi air' };
    if (ground.terrain === 'hutan') return { ok: false, reason: 'Hutan di lahan bangunan perlu dibuka dulu' };
    if (ground.terrain === 'jalan') return { ok: false, reason: 'Jalan desa tidak boleh ditutup bangunan' };
    const other = buildingAt(world, tile.x, tile.y);
    if (other && other.id !== ignoreId) {
      return { ok: false, reason: `Bertumpuk dengan ${BUILDINGS[other.defId].nama}` };
    }
  }
  return { ok: true, reason: '' };
}

/**
 * Bangunan tinggi wajib menyisakan minimal 1 petak kosong dari bangunan tinggi
 * lain. Aturan ini mencegah sprite saling menutupi dan memberi ruang jalan bagi
 * warga. Ladang, alun-alun, dan jalan bersifat rata sehingga dikecualikan.
 */
export function checkClearance(world: World, defId: BuildingId, x: number, y: number, ignoreId?: string): PlaceCheck {
  if (isFlatBuilding(defId)) return { ok: true, reason: '' };
  const [w, h] = defSize(defId);
  for (const id of world.buildingOrder) {
    const other = world.buildings[id];
    if (!other || other.id === ignoreId || isFlatBuilding(other.defId)) continue;
    const [ow, oh] = defSize(other.defId);
    const gapX = Math.max(other.x - (x + w - 1), x - (other.x + ow - 1)) - 1;
    const gapY = Math.max(other.y - (y + h - 1), y - (other.y + oh - 1)) - 1;
    if (Math.max(gapX, gapY) < 1) {
      return {
        ok: false,
        reason: `Terlalu rapat dengan ${BUILDINGS[other.defId].nama}: sisakan 1 petak kosong agar tidak saling menutupi`,
      };
    }
  }
  return { ok: true, reason: '' };
}

export function canPlace(world: World, defId: BuildingId, x: number, y: number): PlaceCheck {
  const def = BUILDINGS[defId];
  if (x < 0 || y < 0 || x >= world.map.width || y >= world.map.height) {
    return { ok: false, reason: 'Di luar peta' };
  }
  const tile = world.map.tiles[y * world.map.width + x];

  // Jalan dibangun langsung di atas tanah; bukan objek bangunan.
  if (def.road) {
    if (tile.terrain === 'air') return { ok: false, reason: 'Jalan tidak bisa dibangun di air' };
    if (tile.terrain === 'hutan') return { ok: false, reason: 'Hutan perlu dibuka dulu' };
    if (tile.terrain === 'jalan') return { ok: false, reason: 'Tile ini sudah berupa jalan' };
    if (buildingAt(world, x, y)) return { ok: false, reason: 'Sudah ada bangunan' };
    if (!canAfford(world, def.biaya)) return { ok: false, reason: `Butuh ${costLabel(def.biaya)}` };
    if (!canAffordMoney(world, def.biayaUang)) {
      return { ok: false, reason: `Butuh ${coinLabel(def.biayaUang)} dari kas kerajaan` };
    }
    return { ok: true, reason: `Bangun ${def.nama} — langsung jadi` };
  }

  const footprint = checkFootprint(world, defId, x, y);
  if (!footprint.ok) return footprint;
  const clearance = checkClearance(world, defId, x, y);
  if (!clearance.ok) return clearance;

  if (!canAfford(world, def.biaya)) {
    return { ok: false, reason: `Butuh ${costLabel(def.biaya)}` };
  }
  if (!canAffordMoney(world, def.biayaUang)) {
    return { ok: false, reason: `Butuh ${coinLabel(def.biayaUang)} dari kas kerajaan` };
  }
  return {
    ok: true,
    reason: `Bangun ${def.nama} (${footprintLabel(defId)} petak, ${def.buildHours} jam-kerja)`,
  };
}

export function placeBuilding(world: World, defId: BuildingId, x: number, y: number): PlaceCheck {
  const check = canPlace(world, defId, x, y);
  if (!check.ok) return check;
  const def = BUILDINGS[defId];

  // Jalan langsung mengubah terrain tanpa membuat bangunan atau pekerjaan konstruksi.
  if (def.road) {
    spendResources(world, def.biaya);
    spendMoney(world, def.biayaUang);
    setTerrain(world.map, x, y, 'jalan');
    logChronicle(world, 'pembangunan', `Jalan desa dibangun di (${x}, ${y}).`);
    notify(world, 'Jalan desa selesai dibangun dan siap mempercepat perjalanan warga.', 'good');
    return { ok: true, reason: 'Jalan desa selesai dibangun.' };
  }

  spendResources(world, def.biaya);
  spendMoney(world, def.biayaUang);

  const id = `b${world.nextId++}`;
  const building: Building = {
    id,
    defId,
    x,
    y,
    status: 'konstruksi',
    buildWorkLeft: def.buildHours,
    buildWorkTotal: def.buildHours,
    workers: [],
    progress: 0,
  };
  world.buildings[id] = building;
  world.buildingOrder.push(id);
  indexBuilding(world.buildingIndex, world.map, building);
  refreshDerivedStats(world);

  // Pindahkan penduduk yang berdiri di petak bangunan baru.
  evictCharacters(world, defId, x, y);

  logChronicle(world, 'pembangunan', `Pembangunan ${def.nama} dimulai di (${x}, ${y}).`);
  notify(world, `${def.nama} mulai dibangun. Pekerja tanpa pekerjaan tetap akan mengerjakannya.`, 'info');

  const hasBuilder = world.characterOrder.some((cid) => {
    const c = world.characters[cid];
    return c && c.alive && !c.workplace;
  });
  if (!hasBuilder) {
    notify(world, 'Semua penduduk punya pekerjaan tetap. Lepaskan satu pekerja agar konstruksi bisa berjalan.', 'warn');
  }
  return check;
}

/** Mengeluarkan warga yang berdiri di mana pun di dalam lahan bangunan. */
function evictCharacters(world: World, defId: BuildingId, x: number, y: number): void {
  const [w, h] = defSize(defId);
  for (const cid of world.characterOrder) {
    const c = world.characters[cid];
    if (!c || !c.alive) continue;
    const px = Math.round(c.pos.x);
    const py = Math.round(c.pos.y);
    if (px < x || py < y || px >= x + w || py >= y + h) continue;
    for (const [dx, dy] of EVICT_DIRECTIONS) {
      if (isWalkable(world, px + dx, py + dy)) {
        c.pos = { x: px + dx, y: py + dy };
        c.path = [];
        break;
      }
    }
  }
}

/** Arah tried-up yang dipakai saat warga tersinggung lahan bangunan baru. */
const EVICT_DIRECTIONS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 0],
  [-1, 0],
  [0, -1],
];

/** Memeriksa apakah sebuah bangunan boleh dipindahkan ke tile lain. */
export function canMoveBuilding(world: World, b: Building, x: number, y: number): PlaceCheck {
  if (x === b.x && y === b.y) return { ok: false, reason: 'Bangunan sudah berada di sini' };
  const footprint = checkFootprint(world, b.defId, x, y, b.id);
  if (!footprint.ok) {
    return {
      ok: false,
      reason: footprint.reason.startsWith('Bertumpuk')
        ? 'Tujuan bertumpuk dengan bangunan lain'
        : `Tidak bisa pindah: ${footprint.reason.toLowerCase()}`,
    };
  }
  const clearance = checkClearance(world, b.defId, x, y, b.id);
  if (!clearance.ok) return { ok: false, reason: `Tidak bisa pindah: ${clearance.reason.toLowerCase()}` };
  return {
    ok: true,
    reason: `Pindahkan ${BUILDINGS[b.defId].nama} ke (${x}, ${y}) — ${footprintLabel(b.defId)} petak`,
  };
}

/** Memindahkan bangunan tanpa biaya. Penghuni dan pekerjaan tetap menempel. */
export function moveBuilding(world: World, buildingId: string, x: number, y: number): PlaceCheck {
  const b = world.buildings[buildingId];
  if (!b) return { ok: false, reason: 'Bangunan tidak ditemukan' };
  const check = canMoveBuilding(world, b, x, y);
  if (!check.ok) return check;

  const def = BUILDINGS[b.defId];
  unindexBuilding(world.buildingIndex, world.map, b);
  b.x = x;
  b.y = y;
  indexBuilding(world.buildingIndex, world.map, b);
  evictCharacters(world, b.defId, x, y);
  logChronicle(world, 'pembangunan', `${def.nama} dipindahkan ke (${x}, ${y}).`);
  notify(world, `${def.nama} dipindahkan ke lokasi baru.`, 'info');
  return { ok: true, reason: `${def.nama} berhasil dipindahkan.` };
}

function refundBuilding(world: World, b: Building): string {
  const def = BUILDINGS[b.defId];
  let room = Math.max(0, storageCapacity(world) - totalStock(world));
  const parts: string[] = [];
  for (const [res, qty] of Object.entries(def.biaya) as [ResourceId, number][]) {
    const refund = Math.min(room, Math.floor(qty * 0.5));
    if (refund <= 0) continue;
    world.stock[res] += refund;
    room -= refund;
    parts.push(`${refund} ${res}`);
  }
  const coins = Math.floor(def.biayaUang * 0.5);
  if (coins > 0) {
    world.money += coins;
    parts.push(`${coins} koin`);
  }
  return parts.join(' + ');
}

/** Membongkar bangunan dan mengembalikan sebagian biaya. */
export function demolishBuilding(world: World, buildingId: string): PlaceCheck {
  const b = world.buildings[buildingId];
  if (!b) return { ok: false, reason: 'Bangunan tidak ditemukan' };
  const def = BUILDINGS[b.defId];

  for (const c of Object.values(world.characters)) {
    if (c.workplace === b.id) c.workplace = null;
    if (c.home === b.id) c.home = null;
  }
  unindexBuilding(world.buildingIndex, world.map, b);
  delete world.buildings[b.id];
  world.buildingOrder = world.buildingOrder.filter((id) => id !== b.id);
  refreshDerivedStats(world);

  const refund = refundBuilding(world, b);
  const suffix = refund ? ` Sebagian bahan dikembalikan: ${refund}.` : '';
  logChronicle(world, 'pembangunan', `${def.nama} dibongkar dari (${b.x}, ${b.y}).${suffix}`);
  notify(world, `${def.nama} dibongkar.${suffix}`, 'warn');
  if ((def.beds ?? 0) > 0) autoAssignHomes(world);
  return { ok: true, reason: `${def.nama} dibongkar.${suffix}` };
}

/** Menghapus jalan desa pada tile tertentu dan mengembalikannya ke rumput. */
export function removeRoad(world: World, x: number, y: number): PlaceCheck {
  if (terrainAt(world.map, x, y) !== 'jalan') {
    return { ok: false, reason: 'Tile ini bukan jalan desa' };
  }
  setTerrain(world.map, x, y, 'rumput');
  logChronicle(world, 'pembangunan', `Jalan desa di (${x}, ${y}) dibongkar.`);
  notify(world, 'Jalan desa dibongkar. Warga kembali melewati tanah biasa.', 'info');
  return { ok: true, reason: 'Jalan desa dibongkar.' };
}

function completeBuilding(world: World, b: Building): void {
  const def = BUILDINGS[b.defId];
  b.status = 'aktif';
  b.buildWorkLeft = 0;
  b.progress = 0;
  refreshDerivedStats(world);
  logChronicle(world, 'pembangunan', `${def.nama} selesai dibangun.`);
  notify(world, `${def.nama} selesai dibangun.`, 'good');
  const center = footprintCenter(b.defId, b.x, b.y);
  pushFx(world, { kind: 'built', buildingId: b.id, x: center.x, y: center.y });
  if ((def.beds ?? 0) > 0) {
    const assigned = autoAssignHomes(world);
    if (assigned > 0) notify(world, `${assigned} penduduk mendapat tempat tinggal baru.`, 'good');
  }
  if (def.workers > 0) {
    notify(world, `${def.nama} butuh ${def.workers} pekerja. Buka bangunan untuk menugaskan.`, 'info');
  }
}

export function runConstruction(world: World): void {
  const sites = world.buildingOrder
    .map((id) => world.buildings[id])
    .filter((b): b is Building => !!b && b.status === 'konstruksi');
  if (sites.length === 0) return;

  const builders = world.characterOrder
    .map((id) => world.characters[id])
    .filter((c) => !!c && c.alive && c.activity === 'membangun');

  if (builders.length === 0) {
    // Hanya peringatkan jika memang tidak ada penduduk bebas sama sekali.
    // Penduduk bebas yang sedang tidur, makan, atau berjalan bukan alasan
    // untuk membanjiri pemain dengan peringatan setiap jam.
    const hasIdleWorker = world.characterOrder.some((id) => {
      const c = world.characters[id];
      return c && c.alive && !c.workplace;
    });
    if (!hasIdleWorker) {
      notifyOncePerDay(
        world,
        'noBuilder',
        'Pembangunan terhenti: semua penduduk punya pekerjaan tetap. Lepaskan satu pekerja agar konstruksi bisa berjalan.',
        'warn',
      );
    }
    return;
  }

  for (const site of sites) {
    const near = builders.filter((c) => manhattan(c.pos, site) <= 2.5);
    if (near.length === 0) continue;
    let work = 0;
    for (const c of near) work += 0.9 * workMultiplier(c);
    site.buildWorkLeft -= work;
    if (site.buildWorkLeft <= 0) completeBuilding(world, site);
  }
}

export function buildingCostText(defId: BuildingId): string {
  const def = BUILDINGS[defId];
  return (Object.entries(def.biaya) as [ResourceId, number][]).map(([res, qty]) => `${qty} ${res}`).join(' + ');
}
