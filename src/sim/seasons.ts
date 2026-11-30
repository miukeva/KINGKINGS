import type { World } from './types';

/** Satu tahun = 4 musim × 8 hari. Singkat supaya siklus panen terasa dalam satu sesi bermain. */
export const DAYS_PER_SEASON = 8;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * 4;

export type SeasonId = 'semi' | 'panas' | 'gugur' | 'dingin';
export type WeatherId = 'cerah' | 'berawan' | 'hujan' | 'salju';

export interface SeasonDef {
  id: SeasonId;
  nama: string;
  deskripsi: string;
  /** Pengali hasil ladang. */
  farmMul: number;
  /** Pengali hasil penebang kayu. */
  woodMul: number;
  /** Pengali laju lapar. */
  hungerMul: number;
  /** Modifier kepuasan seluruh warga. */
  mood: number;
}

export const SEASONS: Record<SeasonId, SeasonDef> = {
  semi: {
    id: 'semi',
    nama: 'Musim Semi',
    deskripsi: 'Tanah subur dan udara sejuk. Waktu terbaik menanam dan membangun.',
    farmMul: 1,
    woodMul: 1,
    hungerMul: 1,
    mood: 0,
  },
  panas: {
    id: 'panas',
    nama: 'Musim Panas',
    deskripsi: 'Hari panjang dan cerah. Ladang berhasil baik, tetapi kemarau bisa datang.',
    farmMul: 1.15,
    woodMul: 1,
    hungerMul: 1,
    mood: 1,
  },
  gugur: {
    id: 'gugur',
    nama: 'Musim Gugur',
    deskripsi: 'Musim panen raya. Timbun pangan dan kayu sebelum dingin tiba.',
    farmMul: 1.35,
    woodMul: 1,
    hungerMul: 1,
    mood: 0,
  },
  dingin: {
    id: 'dingin',
    nama: 'Musim Dingin',
    deskripsi: 'Ladang nyaris beku, warga lebih cepat lapar, dan rumah butuh kayu bakar.',
    farmMul: 0.2,
    woodMul: 0.85,
    hungerMul: 1.2,
    mood: -3,
  },
};

export const SEASON_ORDER: SeasonId[] = ['semi', 'panas', 'gugur', 'dingin'];

export function seasonIndexOfDay(day: number): number {
  return Math.floor(((day - 1) % DAYS_PER_YEAR) / DAYS_PER_SEASON);
}

export function seasonOfDay(day: number): SeasonDef {
  return SEASONS[SEASON_ORDER[seasonIndexOfDay(day)]];
}

export function seasonOf(world: World): SeasonDef {
  return seasonOfDay(world.clock.day);
}

/** Hari ke-berapa dalam musim berjalan (1..8). */
export function dayInSeason(day: number): number {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function daysUntilSeason(day: number, target: SeasonId): number {
  const current = seasonIndexOfDay(day);
  const targetIndex = SEASON_ORDER.indexOf(target);
  const seasonsAhead = (targetIndex - current + 4) % 4;
  const remainingInCurrent = DAYS_PER_SEASON - dayInSeason(day) + 1;
  if (seasonsAhead === 0) return 0;
  return remainingInCurrent + (seasonsAhead - 1) * DAYS_PER_SEASON;
}

export function yearOfDay(day: number): number {
  return Math.floor((day - 1) / DAYS_PER_YEAR) + 1;
}

function hash01(seed: number, day: number): number {
  let n = Math.imul(seed ^ 0x51ed270b, 374761393) ^ Math.imul(day + 17, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export const WEATHER_LABEL: Record<WeatherId, string> = {
  cerah: 'Cerah',
  berawan: 'Berawan',
  hujan: 'Hujan',
  salju: 'Bersalju',
};

/** Cuaca ditentukan deterministik dari seed dan hari, sehingga tidak perlu disimpan. */
export function weatherOfDay(seed: number, day: number): WeatherId {
  const season = seasonOfDay(day).id;
  const r = hash01(seed, day);
  switch (season) {
    case 'semi':
      return r < 0.3 ? 'hujan' : r < 0.55 ? 'berawan' : 'cerah';
    case 'panas':
      return r < 0.12 ? 'hujan' : r < 0.28 ? 'berawan' : 'cerah';
    case 'gugur':
      return r < 0.36 ? 'hujan' : r < 0.64 ? 'berawan' : 'cerah';
    case 'dingin':
      return r < 0.55 ? 'salju' : r < 0.8 ? 'berawan' : 'cerah';
  }
}

export function weatherOf(world: World): WeatherId {
  return weatherOfDay(world.seed, world.clock.day);
}

/** Bonus hasil panen dari cuaca: hujan menyuburkan ladang. */
export function weatherFarmMul(weather: WeatherId): number {
  if (weather === 'hujan') return 1.1;
  if (weather === 'salju') return 0.9;
  return 1;
}
