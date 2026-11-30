import type { BuildingId } from '../data/buildings';
import type { ResourceId } from '../data/resources';

import { addStock } from './economy';
import { totalBeds } from './jobs';
import { logChronicle, notify, pushFx } from './journal';
import type { World } from './types';

export interface QuestReward {
  koin?: number;
  kayu?: number;
  roti?: number;
}

export interface QuestDef {
  id: string;
  judul: string;
  deskripsi: string;
  target: number;
  progress(world: World): number;
  reward: QuestReward;
  /** Titah lain yang hadiahnya harus sudah diklaim lebih dulu. */
  requires?: string[];
}

function activeCount(world: World, defId: BuildingId): number {
  let n = 0;
  for (const id of world.buildingOrder) {
    const b = world.buildings[id];
    if (b && b.status === 'aktif' && b.defId === defId) n++;
  }
  return n;
}

function hasBuilding(defId: BuildingId): Pick<QuestDef, 'target' | 'progress'> {
  return { target: 1, progress: (w) => Math.min(1, activeCount(w, defId)) };
}

/** Rangkaian titah raja: arahan jangka pendek yang memberi tujuan dan hadiah nyata. */
export const QUESTS: QuestDef[] = [
  {
    id: 'home',
    judul: 'Rumah untuk Semua',
    deskripsi: 'Tambah daya tampung hunian hingga 22 kasur.',
    target: 22,
    progress: (w) => totalBeds(w),
    reward: { koin: 30 },
  },
  {
    id: 'bread',
    judul: 'Lumbung Roti',
    deskripsi: 'Kumpulkan 60 roti di gudang.',
    target: 60,
    progress: (w) => w.stock.roti,
    reward: { koin: 40 },
  },
  {
    id: 'market',
    judul: 'Jalur Dagang',
    deskripsi: 'Bangun Pasar agar bisa membeli dan menjual bahan.',
    ...hasBuilding('market'),
    reward: { koin: 50 },
  },
  {
    id: 'pop16',
    judul: 'Dusun yang Ramai',
    deskripsi: 'Capai 16 penduduk.',
    target: 16,
    progress: (w) => w.stats.population,
    reward: { koin: 50, kayu: 20 },
    requires: ['home'],
  },
  {
    id: 'wood',
    judul: 'Timbunan Kayu Bakar',
    deskripsi: 'Simpan 120 kayu sebelum musim dingin.',
    target: 120,
    progress: (w) => w.stock.kayu,
    reward: { koin: 40 },
  },
  {
    id: 'chapel',
    judul: 'Rumah Ibadah',
    deskripsi: 'Bangun Kapel untuk menenangkan hati rakyat.',
    ...hasBuilding('chapel'),
    reward: { koin: 70 },
  },
  {
    id: 'tower',
    judul: 'Penjaga Desa',
    deskripsi: 'Dirikan Menara Jaga untuk menghadapi perampok dan api.',
    ...hasBuilding('watchtower'),
    reward: { koin: 40, kayu: 20 },
    requires: ['market'],
  },
  {
    id: 'sawmill',
    judul: 'Industri Kayu',
    deskripsi: 'Bangun Penggergajian untuk produksi kayu lebih cepat.',
    ...hasBuilding('sawmill'),
    reward: { koin: 40 },
  },
  {
    id: 'winter',
    judul: 'Lewati Musim Dingin',
    deskripsi: 'Bertahan sampai hari ke-33 dengan minimal 10 penduduk.',
    target: 33,
    progress: (w) => (w.stats.population >= 10 ? Math.min(33, w.clock.day) : 0),
    reward: { koin: 120 },
  },
  {
    id: 'sat85',
    judul: 'Rakyat Bahagia',
    deskripsi: 'Naikkan kepuasan rata-rata hingga 85%.',
    target: 85,
    progress: (w) => Math.round(w.stats.avgSatisfaction),
    reward: { koin: 80 },
    requires: ['chapel'],
  },
  {
    id: 'pop24',
    judul: 'Desa Makmur',
    deskripsi: 'Capai 24 penduduk.',
    target: 24,
    progress: (w) => w.stats.population,
    reward: { koin: 100, kayu: 40 },
    requires: ['pop16'],
  },
  {
    id: 'manor',
    judul: 'Rumah Gedong',
    deskripsi: 'Bangun Rumah Gedong, kediaman terhormat.',
    ...hasBuilding('manor'),
    reward: { koin: 80 },
    requires: ['pop16'],
  },
  {
    id: 'rich',
    judul: 'Kas Berlimpah',
    deskripsi: 'Kumpulkan 300 koin di kas kerajaan.',
    target: 300,
    progress: (w) => w.money,
    reward: { kayu: 60, roti: 30 },
    requires: ['market'],
  },
];

export interface QuestView {
  def: QuestDef;
  progress: number;
  done: boolean;
  claimed: boolean;
}

function questUnlocked(world: World, def: QuestDef): boolean {
  return (def.requires ?? []).every((id) => world.questsClaimed.includes(id));
}

/** Sampai 3 titah aktif: yang sudah selesai (menunggu klaim) ditampilkan lebih dulu. */
export function activeQuests(world: World, limit = 3): QuestView[] {
  const views: QuestView[] = [];
  for (const def of QUESTS) {
    if (world.questsClaimed.includes(def.id)) continue;
    if (!questUnlocked(world, def)) continue;
    const progress = Math.min(def.target, def.progress(world));
    views.push({ def, progress, done: world.questsDone.includes(def.id), claimed: false });
  }
  views.sort((a, b) => Number(b.done) - Number(a.done));
  return views.slice(0, limit);
}

/** Dipanggil tiap jam: menandai titah terpenuhi dan mengumumkannya sekali. */
export function checkQuests(world: World): void {
  for (const def of QUESTS) {
    if (world.questsDone.includes(def.id) || world.questsClaimed.includes(def.id)) continue;
    if (!questUnlocked(world, def)) continue;
    if (def.progress(world) < def.target) continue;
    world.questsDone.push(def.id);
    notify(world, `Titah selesai: ${def.judul}. Klaim hadiahnya di panel Titah.`, 'good');
    logChronicle(world, 'umum', `Titah raja terpenuhi: ${def.judul}.`);
  }
}

export function rewardText(reward: QuestReward): string {
  const parts: string[] = [];
  if (reward.koin) parts.push(`${reward.koin} koin`);
  if (reward.kayu) parts.push(`${reward.kayu} kayu`);
  if (reward.roti) parts.push(`${reward.roti} roti`);
  return parts.join(' + ');
}

export function claimQuest(world: World, id: string): { ok: boolean; message: string } {
  const def = QUESTS.find((q) => q.id === id);
  if (!def) return { ok: false, message: 'Titah tidak ditemukan.' };
  if (world.questsClaimed.includes(id)) return { ok: false, message: 'Hadiah sudah diklaim.' };
  if (!world.questsDone.includes(id)) return { ok: false, message: 'Titah belum terpenuhi.' };
  if (def.reward.koin) {
    world.money += def.reward.koin;
    pushFx(world, { kind: 'coin', amount: def.reward.koin });
  }
  for (const res of ['kayu', 'roti'] as ResourceId[]) {
    const qty = def.reward[res as 'kayu' | 'roti'];
    if (qty) addStock(world, res, qty);
  }
  world.questsClaimed.push(id);
  world.questsDone = world.questsDone.filter((q) => q !== id);
  const text = rewardText(def.reward);
  logChronicle(world, 'umum', `Hadiah titah "${def.judul}" diterima: ${text}.`);
  notify(world, `Hadiah diterima: ${text}.`, 'good');
  return { ok: true, message: `Hadiah diterima: ${text}.` };
}
