import type { BuildingId } from '../data/buildings';
import type { ResourceId } from '../data/resources';
import type { SkillId } from '../data/skills';
import type { TraitId } from '../data/traits';

import type { GameClock } from './core/clock';
import type { Rng } from './core/rng';
import type { GameMap } from './map';

export type Activity = 'menganggur' | 'berjalan' | 'bekerja' | 'makan' | 'tidur' | 'membangun';

export interface Vec2 {
  x: number;
  y: number;
}

/** Alasan perubahan kepuasan; ditampilkan di UI dan dipakai simulasi. */
export interface Reason {
  label: string;
  value: number;
}

/**
 * Indeks spasial bangunan: satu entri per tile peta berisi id bangunan yang
 * menempatinya, atau `null` bila petak kosong.
 *
 * Lookup petak terribly hot (pencarian jalur, penempatan, klik pemain), jadi
 * memakai indeks membuat `buildingAt` menjadi O(1) alih-alih menyisir seluruh
 * bangunan.
 */
export type BuildingIndex = (string | null)[];

/** Nilai turunan dari bangunan yang di-cache agar tidak dihitung tiap jam. */
export interface DerivedStats {
  /** Kapasitas penyimpanan total (basis + seluruh gudang aktif). */
  storageCapacity: number;
  /** Bonus kepuasan global dari fasilitas umum aktif. */
  comfort: number;
}

export interface Character {
  id: string;
  name: string;
  age: number;
  sex: 'L' | 'P';
  status: 'rakyat' | 'bangsawan' | 'kerajaan';
  traits: TraitId[];
  skills: Record<SkillId, number>;
  workedHours: Record<SkillId, number>;
  needs: { satiety: number; energy: number };
  health: number;
  loyalty: number;
  /** Nilai turunan yang diperbarui tiap jam untuk UI. */
  satisfaction: number;
  activity: Activity;
  /** Aktivitas tujuan saat sedang berjalan. */
  intent: Activity | null;
  reason: string;
  pos: Vec2;
  path: Vec2[];
  /** Tujuan terakhir yang sedang dituju; dipakai AI untuk avoiding path ulang. */
  target?: Vec2 | null;
  workplace: string | null;
  home: string | null;
  lastMeal: 'roti' | 'gandum' | null;
  lastMealAge: number;
  palette: number;
  alive: boolean;
  deathCause?: string;
}

export interface Building {
  id: string;
  defId: BuildingId;
  x: number;
  y: number;
  status: 'konstruksi' | 'aktif';
  buildWorkLeft: number;
  buildWorkTotal: number;
  workers: string[];
  /** Progres batch produksi (0..1). */
  progress: number;
}

export type ChronicleCategory = 'pembangunan' | 'ekonomi' | 'kesejahteraan' | 'kematian' | 'umum';

export interface ChronicleEntry {
  id: number;
  day: number;
  hour: number;
  minute: number;
  category: ChronicleCategory;
  text: string;
}

export type NoticeTone = 'info' | 'warn' | 'bad' | 'good';

export interface Notice {
  id: number;
  text: string;
  tone: NoticeTone;
  day: number;
  hour: number;
}

export interface ResourceFlow {
  produced: number;
  consumed: number;
}

export interface WorldStats {
  population: number;
  dead: number;
  avgSatisfaction: number;
  homeless: number;
  hungry: number;
  employed: number;
  idle: number;
  storageUsed: number;
  storageCapacity: number;
  foodDays: number;
  /** Bonus kepuasan dari fasilitas umum aktif. */
  comfort: number;
  /** Modifier kepuasan global (musim, pajak, efek sementara). */
  modifiers: Reason[];
  /** Pajak yang berhasil ditarik pada pergantian hari terakhir. */
  taxIncome: number;
}
/** Efek sementara pada permukiman: pesta, kemarau, kedinginan, dan sejenisnya. */
export interface ActiveEffect {
  id: string;
  label: string;
  /** Efek berlaku sampai akhir hari ini (inklusif). */
  untilDay: number;
  /** Modifier kepuasan seluruh warga. */
  mood?: number;
  /** Pengali hasil ladang. */
  farmMul?: number;
}

export type EventId =
  'trader' | 'harvest' | 'refugees' | 'rats' | 'bandits' | 'fire' | 'festival' | 'craftsman' | 'drought';

export interface ActiveEvent {
  id: EventId;
  day: number;
  /** Angka acak yang ditetapkan saat peristiwa muncul agar hasil konsisten saat simpan/muat. */
  payload: Record<string, number | string>;
}

/** Efek visual sesaat dari simulasi. Tidak disimpan. */
export interface SimFx {
  kind: 'produce' | 'built' | 'fire' | 'coin';
  buildingId?: string;
  resource?: string;
  amount?: number;
  x?: number;
  y?: number;
}

export interface World {
  version: number;
  seed: number;
  map: GameMap;
  clock: GameClock;
  rng: Rng;
  stock: Record<ResourceId, number>;
  characters: Record<string, Character>;
  characterOrder: string[];
  buildings: Record<string, Building>;
  buildingOrder: string[];
  /** Indeks tile → id bangunan; dikelola oleh `sim/spatial.ts`. */
  buildingIndex: BuildingIndex;
  /** Cache nilai turunan bangunan (kapasitas & kenyamanan). */
  derived: DerivedStats;
  chronicle: ChronicleEntry[];
  notices: Notice[];
  stats: WorldStats;
  flows: Record<ResourceId, ResourceFlow>;
  lastDayFlows: Record<ResourceId, ResourceFlow>;
  nextId: number;
  /** Jam bulat terakhir yang sudah diproses. */
  lastProcessedHour: number;
  lastDailyDay: number;
  flags: Record<string, number>;
  /** Kas kerajaan dalam koin. Dipakai untuk biaya pembangunan. */
  money: number;
  /** Pajak terakhir yang sudah masuk ke kas. */
  lastTaxIncome: number;
  /** Hari terakhir warga baru datang. */
  lastGrowthDay: number;
  /** Hari terakhir kelahiran tercatat. */
  lastBirthDay: number;
  /** Tingkat pajak: 0 ringan, 1 normal, 2 berat. */
  taxRate: 0 | 1 | 2;
  effects: ActiveEffect[];
  activeEvent: ActiveEvent | null;
  nextEventDay: number;
  /** Peristiwa terakhir, agar tidak berulang beruntun. */
  eventHistory: EventId[];
  /** Unit yang sudah diperdagangkan hari ini (batas harian pasar). */
  tradedToday: number;
  /** Titah yang hadiahnya sudah diklaim. */
  questsClaimed: string[];
  /** Titah yang sudah terpenuhi dan diumumkan. */
  questsDone: string[];
  /** Antrian efek visual untuk renderer. */
  fx: SimFx[];
}
