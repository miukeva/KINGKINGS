import { BUILDINGS, isFlatBuilding } from '../data/buildings';
import type { ResourceId } from '../data/resources';
import type { SkillId } from '../data/skills';

import { addStock, canAffordMoney, refreshDerivedStats, spendMoney, storageCapacity, totalStock } from './economy';
import { footprintCenter } from './footprint';
import { autoAssignHomes, freeBeds } from './jobs';
import { logChronicle, notify, pushFx } from './journal';
import { seasonOf } from './seasons';
import type { ActiveEvent, EventId, World } from './types';
import { aliveCharacters, spawnVillager } from './world';

type Payload = Record<string, number | string>;

export type EventTone = 'good' | 'neutral' | 'risk';

export interface EventChoiceView {
  label: string;
  hint: string;
  tone: EventTone;
  disabled: boolean;
  reason: string;
}

export interface EventView {
  id: EventId;
  judul: string;
  teks: string;
  choices: EventChoiceView[];
}

interface ChoiceDef {
  label: (w: World, p: Payload) => string;
  hint: (w: World, p: Payload) => string;
  tone: EventTone;
  /** Mengembalikan alasan jika pilihan belum bisa diambil, atau null jika bisa. */
  blocked?: (w: World, p: Payload) => string | null;
  /** Menjalankan pilihan dan mengembalikan teks hasil. */
  apply: (w: World, p: Payload) => string;
}

interface EventDef {
  id: EventId;
  judul: string;
  teks: (w: World, p: Payload) => string;
  /** Bobot kemunculan; 0 berarti belum layak muncul. */
  weight: (w: World) => number;
  roll: (w: World) => Payload;
  choices: ChoiceDef[];
}

/* ------------------------------------------------------------------ */
/* Pembantu                                                            */
/* ------------------------------------------------------------------ */

function activeBuildings(world: World, defId?: string) {
  const out = [];
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b && b.status === 'aktif' && (!defId || b.defId === defId)) out.push(b);
  }
  return out;
}

function defenseLevel(world: World): number {
  let level = 0;
  for (const b of activeBuildings(world)) level += BUILDINGS[b.defId].defense ?? 0;
  return Math.min(3, level);
}

function addEffect(
  world: World,
  effect: { id: string; label: string; days: number; mood?: number; farmMul?: number },
): void {
  world.effects = world.effects.filter((e) => e.id !== effect.id);
  world.effects.push({
    id: effect.id,
    label: effect.label,
    untilDay: world.clock.day + effect.days,
    mood: effect.mood,
    farmMul: effect.farmMul,
  });
}

function loseStock(world: World, res: ResourceId, amount: number): number {
  const lost = Math.min(Math.floor(world.stock[res]), Math.max(0, Math.floor(amount)));
  world.stock[res] -= lost;
  world.flows[res].consumed += lost;
  return lost;
}

function hasField(world: World): boolean {
  return activeBuildings(world).some((b) => BUILDINGS[b.defId].field);
}

function room(world: World): number {
  return Math.max(0, storageCapacity(world) - totalStock(world));
}

/** Membakar bangunan: kembali ke status konstruksi sebagian dan perlu dibangun ulang. */
function burnBuilding(world: World, buildingId: string): string {
  const b = world.buildings[buildingId];
  if (!b) return 'Bangunan itu sudah tidak ada.';
  const def = BUILDINGS[b.defId];
  b.status = 'konstruksi';
  b.buildWorkTotal = def.buildHours;
  b.buildWorkLeft = Math.max(4, Math.round(def.buildHours * 0.6));
  b.progress = 0;
  for (const c of Object.values(world.characters)) {
    if (c.workplace === b.id) {
      c.workplace = null;
      c.activity = 'menganggur';
      c.path = [];
      c.intent = null;
      c.target = null;
    }
    if (c.home === b.id) c.home = null;
  }
  b.workers = [];
  autoAssignHomes(world);
  refreshDerivedStats(world);
  const center = footprintCenter(b.defId, b.x, b.y);
  pushFx(world, { kind: 'fire', buildingId: b.id, x: center.x, y: center.y });
  logChronicle(world, 'pembangunan', `${def.nama} hangus terbakar dan harus dibangun ulang.`);
  return `${def.nama} hangus terbakar. Warga mulai membangunnya kembali.`;
}

/* ------------------------------------------------------------------ */
/* Katalog peristiwa                                                   */
/* ------------------------------------------------------------------ */

const EVENTS: EventDef[] = [
  {
    id: 'trader',
    judul: 'Pedagang Keliling',
    teks: (_w, p) =>
      `Rombongan pedagang singgah di alun-alun. Mereka menawarkan 40 gandum seharga ${p.buyCost} koin, dan bersedia membeli 30 kayu seharga ${p.sellGain} koin.`,
    weight: (w) => (w.clock.day >= 3 ? 3 : 0),
    roll: (w) => ({ buyCost: w.rng.int(32, 46), sellGain: w.rng.int(38, 56) }),
    choices: [
      {
        label: (_w, p) => `Beli 40 gandum (${p.buyCost} koin)`,
        hint: () => 'Menambah persediaan pangan.',
        tone: 'good',
        blocked: (w, p) =>
          !canAffordMoney(w, Number(p.buyCost)) ? 'Kas tidak cukup.' : room(w) < 40 ? 'Gudang tidak muat.' : null,
        apply: (w, p) => {
          spendMoney(w, Number(p.buyCost));
          addStock(w, 'gandum', 40);
          return `Membeli 40 gandum dari pedagang seharga ${p.buyCost} koin.`;
        },
      },
      {
        label: (_w, p) => `Jual 30 kayu (+${p.sellGain} koin)`,
        hint: () => 'Mengubah kelebihan kayu menjadi koin.',
        tone: 'good',
        blocked: (w) => (w.stock.kayu < 30 ? 'Kayu tidak cukup.' : null),
        apply: (w, p) => {
          loseStock(w, 'kayu', 30);
          w.money += Number(p.sellGain);
          return `Menjual 30 kayu dan menerima ${p.sellGain} koin.`;
        },
      },
      {
        label: () => 'Tolak dengan sopan',
        hint: () => 'Tidak ada perubahan.',
        tone: 'neutral',
        apply: () => 'Pedagang melanjutkan perjalanan.',
      },
    ],
  },
  {
    id: 'harvest',
    judul: 'Panen Melimpah',
    teks: (_w, p) =>
      `Tanah sedang berbaik hati. Para petani melaporkan hasil panen berlebih sekitar ${p.bonus} gandum. Simpan semuanya, atau rayakan bersama rakyat?`,
    weight: (w) => (hasField(w) && seasonOf(w).id !== 'dingin' ? 3 : 0),
    roll: (w) => ({ bonus: w.rng.int(28, 44) }),
    choices: [
      {
        label: (_w, p) => `Simpan semua (+${p.bonus} gandum)`,
        hint: () => 'Menambah cadangan pangan.',
        tone: 'good',
        apply: (w, p) => {
          const got = addStock(w, 'gandum', Number(p.bonus));
          return `Gudang menerima ${Math.round(got)} gandum tambahan.`;
        },
      },
      {
        label: (_w, p) => `Pesta panen (+${Math.floor(Number(p.bonus) / 2)} gandum, kepuasan +5)`,
        hint: () => 'Kepuasan +5 selama 3 hari.',
        tone: 'good',
        apply: (w, p) => {
          addStock(w, 'gandum', Math.floor(Number(p.bonus) / 2));
          addEffect(w, { id: 'pesta', label: 'Pesta panen', days: 3, mood: 5 });
          return 'Rakyat berpesta di alun-alun. Hati mereka riang selama beberapa hari.';
        },
      },
    ],
  },
  {
    id: 'refugees',
    judul: 'Pengungsi di Gerbang',
    teks: (_w, p) =>
      `${p.n} pengungsi dari desa yang terbakar memohon perlindungan. Mereka siap bekerja, tetapi butuh kasur dan makanan.`,
    weight: (w) => (w.clock.day >= 6 && w.stats.population < 30 ? 2 : 0),
    roll: (w) => ({ n: w.rng.int(2, 3) }),
    choices: [
      {
        label: (_w, p) => `Terima ${p.n} pengungsi`,
        hint: (w, p) =>
          `Butuh ${p.n} kasur (kosong sekarang: ${freeBeds(w)}) dan sekitar ${Number(p.n) * 2} porsi pangan per hari.`,
        tone: 'good',
        apply: (w, p) => {
          const names: string[] = [];
          for (let i = 0; i < Number(p.n); i++) {
            const v = spawnVillager(w, { reason: 'Pengungsi yang mencari perlindungan' });
            names.push(v.name);
          }
          autoAssignHomes(w);
          logChronicle(w, 'kesejahteraan', `${names.join(', ')} datang sebagai pengungsi dan diterima di permukiman.`);
          return `${names.join(', ')} diterima sebagai warga baru.`;
        },
      },
      {
        label: () => 'Tolak: persediaan terbatas',
        hint: () => 'Tidak ada perubahan.',
        tone: 'neutral',
        apply: () => 'Para pengungsi pergi mencari tempat lain.',
      },
    ],
  },
  {
    id: 'rats',
    judul: 'Tikus di Lumbung',
    teks: (w) =>
      `Penjaga gudang menemukan kawanan tikus menggerogoti ${Math.floor(w.stock.gandum)} gandum dan ${Math.floor(w.stock.tepung)} tepung. Cepat bertindak atau kerugian membesar.`,
    weight: (w) => (w.stock.gandum + w.stock.tepung >= 35 ? 2 : 0),
    roll: () => ({}),
    choices: [
      {
        label: () => 'Sewa pemburu tikus (20 koin)',
        hint: () => 'Kerugian hanya 5% gandum dan tepung.',
        tone: 'good',
        blocked: (w) => (!canAffordMoney(w, 20) ? 'Kas tidak cukup.' : null),
        apply: (w) => {
          spendMoney(w, 20);
          const g = loseStock(w, 'gandum', w.stock.gandum * 0.05);
          const t = loseStock(w, 'tepung', w.stock.tepung * 0.05);
          return `Pemburu tikus bekerja cepat. Hanya hilang ${g} gandum dan ${t} tepung.`;
        },
      },
      {
        label: () => 'Biarkan saja',
        hint: () => 'Kerugian 25% gandum dan tepung.',
        tone: 'risk',
        apply: (w) => {
          const g = loseStock(w, 'gandum', w.stock.gandum * 0.25);
          const t = loseStock(w, 'tepung', w.stock.tepung * 0.25);
          return `Tikus berpesta. Hilang ${g} gandum dan ${t} tepung.`;
        },
      },
    ],
  },
  {
    id: 'bandits',
    judul: 'Perampok Meminta Upeti',
    teks: (w, p) =>
      `Sekelompok perampok bersenjata menghadang di jalan masuk dan menuntut ${p.demand} koin. ${
        defenseLevel(w) > 0 ? 'Menara Jaga membuat mereka ragu-ragu.' : 'Desa belum punya menara jaga.'
      }`,
    weight: (w) => (w.clock.day >= 9 && w.money >= 40 ? 2 : 0),
    roll: (w) => ({ demand: Math.max(20, w.rng.int(30, 50) - defenseLevel(w) * 6) }),
    choices: [
      {
        label: (_w, p) => `Bayar upeti (${p.demand} koin)`,
        hint: () => 'Aman, tetapi kas berkurang.',
        tone: 'neutral',
        blocked: (w, p) => (!canAffordMoney(w, Number(p.demand)) ? 'Kas tidak cukup.' : null),
        apply: (w, p) => {
          spendMoney(w, Number(p.demand));
          return `Membayar ${p.demand} koin. Perampok pergi.`;
        },
      },
      {
        label: () => 'Usir dengan kekuatan warga',
        hint: (w) =>
          `Peluang menang ${Math.round(Math.min(0.85, 0.35 + defenseLevel(w) * 0.2) * 100)}%. Jika kalah: kehilangan koin, kayu, dan roti.`,
        tone: 'risk',
        apply: (w, p) => {
          const chance = Math.min(0.85, 0.35 + defenseLevel(w) * 0.2);
          if (w.rng.chance(chance)) {
            addEffect(w, { id: 'bangga', label: 'Bangga mengusir perampok', days: 2, mood: 3 });
            return 'Warga berhasil mengusir perampok! Semangat rakyat naik.';
          }
          const coins = Math.min(w.money, Math.round(Number(p.demand) * 1.5));
          w.money -= coins;
          const kayu = loseStock(w, 'kayu', 15);
          const roti = loseStock(w, 'roti', 8);
          return `Warga kalah. Perampok membawa ${coins} koin, ${kayu} kayu, dan ${roti} roti.`;
        },
      },
    ],
  },
  {
    id: 'fire',
    judul: 'Kebakaran!',
    teks: (w, p) => {
      const b = w.buildings[String(p.buildingId)];
      const nama = b ? BUILDINGS[b.defId].nama : 'sebuah bangunan';
      return `Api berkobar di ${nama}! Warga berlarian membawa ember. ${
        activeBuildings(w, 'well').length > 0 ? 'Sumur desa sangat membantu.' : 'Tanpa sumur, api sulit dipadamkan.'
      }`;
    },
    weight: (w) =>
      w.clock.day >= 8 && activeBuildings(w).filter((b) => !isFlatBuilding(b.defId)).length >= 6 ? 1.5 : 0,
    roll: (w) => {
      const pool = activeBuildings(w).filter((b) => !isFlatBuilding(b.defId));
      const target = pool[w.rng.int(0, pool.length - 1)];
      return { buildingId: target ? target.id : '' };
    },
    choices: [
      {
        label: () => 'Padamkan bersama warga (12 kayu)',
        hint: (w) =>
          `Peluang berhasil ${Math.round(Math.min(0.95, 0.5 + (activeBuildings(w, 'well').length > 0 ? 0.3 : 0) + defenseLevel(w) * 0.1) * 100)}%.`,
        tone: 'good',
        blocked: (w) => (w.stock.kayu < 12 ? 'Kayu tidak cukup.' : null),
        apply: (w, p) => {
          loseStock(w, 'kayu', 12);
          const chance = Math.min(
            0.95,
            0.5 + (activeBuildings(w, 'well').length > 0 ? 0.3 : 0) + defenseLevel(w) * 0.1,
          );
          if (w.rng.chance(chance)) return 'Api berhasil dipadamkan! Bangunan selamat.';
          return burnBuilding(w, String(p.buildingId));
        },
      },
      {
        label: () => 'Selamatkan warga saja',
        hint: () => 'Bangunan pasti terbakar dan perlu dibangun ulang.',
        tone: 'risk',
        apply: (w, p) => burnBuilding(w, String(p.buildingId)),
      },
    ],
  },
  {
    id: 'festival',
    judul: 'Usulan Festival',
    teks: () =>
      'Para tetua mengusulkan festival rakyat untuk mempererat semangat. Perlu persediaan roti dan sedikit koin.',
    weight: (w) => (w.stock.roti >= 25 && w.money >= 25 && w.stats.population >= 8 ? 1.5 : 0),
    roll: () => ({}),
    choices: [
      {
        label: () => 'Adakan festival (25 roti + 25 koin)',
        hint: () => 'Kepuasan +7 selama 4 hari.',
        tone: 'good',
        blocked: (w) => (w.stock.roti < 25 ? 'Roti tidak cukup.' : !canAffordMoney(w, 25) ? 'Kas tidak cukup.' : null),
        apply: (w) => {
          loseStock(w, 'roti', 25);
          spendMoney(w, 25);
          addEffect(w, { id: 'festival', label: 'Festival rakyat', days: 4, mood: 7 });
          return 'Festival meriah! Warga bersorak dan semangat kerja naik.';
        },
      },
      {
        label: () => 'Belum saatnya',
        hint: () => 'Tidak ada perubahan.',
        tone: 'neutral',
        apply: () => 'Para tetua menunda usulan festival.',
      },
    ],
  },
  {
    id: 'craftsman',
    judul: 'Tukang Ahli Singgah',
    teks: (w, p) => {
      const c = w.characters[String(p.workerId)];
      return `Seorang tukang ahli bersedia melatih ${c ? c.name : 'seorang pekerja'} selama beberapa hari dengan upah 30 koin.`;
    },
    weight: (w) => {
      if (w.clock.day < 5) return 0;
      return aliveCharacters(w).some((c) => c.workplace && w.buildings[c.workplace]?.status === 'aktif') ? 1.2 : 0;
    },
    roll: (w) => {
      const workers = aliveCharacters(w).filter((c) => {
        const b = c.workplace ? w.buildings[c.workplace] : null;
        return b && BUILDINGS[b.defId].recipe;
      });
      const worker = workers[w.rng.int(0, workers.length - 1)];
      const b = worker && worker.workplace ? w.buildings[worker.workplace] : null;
      return {
        workerId: worker ? worker.id : '',
        skill: b ? (BUILDINGS[b.defId].recipe?.skill ?? 'farming') : 'farming',
      };
    },
    choices: [
      {
        label: () => 'Pekerjakan (30 koin)',
        hint: (w, p) => {
          const c = w.characters[String(p.workerId)];
          return c ? `${c.name} naik 1 tingkat keterampilan ${p.skill}.` : 'Pekerja naik 1 tingkat keterampilan.';
        },
        tone: 'good',
        blocked: (w, p) =>
          !canAffordMoney(w, 30)
            ? 'Kas tidak cukup.'
            : !w.characters[String(p.workerId)]?.alive
              ? 'Pekerja tidak tersedia.'
              : null,
        apply: (w, p) => {
          const c = w.characters[String(p.workerId)];
          const skill = String(p.skill) as SkillId;
          spendMoney(w, 30);
          if (c && c.skills[skill] < 10) c.skills[skill] += 1;
          return c ? `${c.name} kini lebih mahir dalam ${skill} (tingkat ${c.skills[skill]}).` : 'Pelatihan selesai.';
        },
      },
      {
        label: () => 'Biarkan pergi',
        hint: () => 'Tidak ada perubahan.',
        tone: 'neutral',
        apply: () => 'Tukang ahli melanjutkan perjalanannya.',
      },
    ],
  },
  {
    id: 'drought',
    judul: 'Kemarau Panjang',
    teks: () =>
      'Hujan tak turun berhari-hari dan tanah mulai retak. Hasil ladang akan merosot kecuali ada parit irigasi.',
    weight: (w) => (hasField(w) && seasonOf(w).id === 'panas' ? 2.5 : 0),
    roll: () => ({}),
    choices: [
      {
        label: () => 'Gali parit irigasi (20 kayu + 20 koin)',
        hint: () => 'Hasil ladang hanya turun 15% selama 3 hari.',
        tone: 'good',
        blocked: (w) => (w.stock.kayu < 20 ? 'Kayu tidak cukup.' : !canAffordMoney(w, 20) ? 'Kas tidak cukup.' : null),
        apply: (w) => {
          loseStock(w, 'kayu', 20);
          spendMoney(w, 20);
          addEffect(w, { id: 'kemarau', label: 'Kemarau (ada irigasi)', days: 3, farmMul: 0.85 });
          return 'Parit irigasi digali. Ladang bertahan cukup baik.';
        },
      },
      {
        label: () => 'Pasrah pada alam',
        hint: () => 'Hasil ladang turun 40% selama 3 hari.',
        tone: 'risk',
        apply: (w) => {
          addEffect(w, { id: 'kemarau', label: 'Kemarau panjang', days: 3, farmMul: 0.6 });
          return 'Kemarau menekan hasil ladang selama beberapa hari.';
        },
      },
    ],
  },
];

const EVENT_MAP = new Map(EVENTS.map((e) => [e.id, e]));

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

/** Dipanggil saat pergantian hari. Memunculkan peristiwa bila sudah waktunya. */
export function maybeStartEvent(world: World): void {
  if (world.activeEvent) return;
  const day = world.clock.day;
  if (day < world.nextEventDay) return;

  const pool: { def: EventDef; weight: number }[] = [];
  for (const def of EVENTS) {
    let weight = def.weight(world);
    if (weight <= 0) continue;
    if (world.eventHistory.includes(def.id)) weight *= 0.15;
    pool.push({ def, weight });
  }
  if (pool.length === 0) {
    world.nextEventDay = day + 1;
    return;
  }

  const total = pool.reduce((sum, item) => sum + item.weight, 0);
  let roll = world.rng.next() * total;
  let chosen = pool[pool.length - 1].def;
  for (const item of pool) {
    roll -= item.weight;
    if (roll <= 0) {
      chosen = item.def;
      break;
    }
  }

  const event: ActiveEvent = { id: chosen.id, day, payload: chosen.roll(world) };
  world.activeEvent = event;
  world.eventHistory.push(chosen.id);
  if (world.eventHistory.length > 3) world.eventHistory.shift();
  logChronicle(world, 'umum', `Peristiwa: ${chosen.judul}.`);
  notify(world, `Peristiwa: ${chosen.judul}. Menunggu keputusan.`, 'warn');
}

export function describeEvent(world: World): EventView | null {
  const event = world.activeEvent;
  if (!event) return null;
  const def = EVENT_MAP.get(event.id);
  if (!def) return null;
  return {
    id: def.id,
    judul: def.judul,
    teks: def.teks(world, event.payload),
    choices: def.choices.map((choice) => {
      const reason = choice.blocked ? choice.blocked(world, event.payload) : null;
      return {
        label: choice.label(world, event.payload),
        hint: choice.hint(world, event.payload),
        tone: choice.tone,
        disabled: reason !== null,
        reason: reason ?? '',
      };
    }),
  };
}

export function resolveEvent(world: World, index: number): { ok: boolean; message: string } {
  const event = world.activeEvent;
  if (!event) return { ok: false, message: 'Tidak ada peristiwa.' };
  const def = EVENT_MAP.get(event.id);
  const choice = def?.choices[index];
  if (!def || !choice) return { ok: false, message: 'Pilihan tidak valid.' };
  const reason = choice.blocked ? choice.blocked(world, event.payload) : null;
  if (reason) return { ok: false, message: reason };

  const message = choice.apply(world, event.payload);
  logChronicle(world, 'umum', `${def.judul}: ${message}`);
  notify(world, message, choice.tone === 'risk' ? 'warn' : 'info');
  world.activeEvent = null;
  world.nextEventDay = world.clock.day + world.rng.int(3, 6);
  return { ok: true, message };
}
