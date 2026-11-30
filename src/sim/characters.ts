import { FEMALE_NAMES, MALE_NAMES } from '../data/names';
import { SKILL_IDS, type SkillId } from '../data/skills';
import { TRAITS, TRAIT_IDS, type TraitId } from '../data/traits';

import type { Rng } from './core/rng';
import type { Character, Reason, Vec2 } from './types';

/** Tipe alasan kepuasan kini berada di `types.ts`; diekspor ulang agar
 *  importer lama (`sim/characters`) tetap berjalan. */
export type { Reason };

export const NEED = {
  satietyDecay: 3.1,
  satietyDecaySleep: 0.7,
  energyDecay: 4.2,
  energyDecayWork: 5.4,
  energyRecover: 10,
  mealBread: 45,
  mealGrain: 22,
  moveSpeed: 4.2,
  /** Ambang kenyang untuk mencari makan. */
  eatBelow: 35,
  /** Ambang energi untuk mencari tidur. */
  sleepBelow: 22,
  wakeAt: 92,
};

export function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function skillRecord(fill: number): Record<SkillId, number> {
  const out = {} as Record<SkillId, number>;
  for (const id of SKILL_IDS) out[id] = fill;
  return out;
}

/** Level 1 = 0.64, level 5 = 1.00, level 10 = 1.45 */
export function skillFactor(level: number): number {
  return 0.55 + level * 0.09;
}

export function workMultiplier(c: Character): number {
  let m = 1;
  for (const t of c.traits) m += TRAITS[t].workMul;
  // Kepuasan memengaruhi produktivitas (0.85 .. 1.15).
  m *= 0.85 + (c.satisfaction / 100) * 0.3;
  return m;
}

export function learnMultiplier(c: Character): number {
  let m = 1;
  for (const t of c.traits) m += TRAITS[t].learnMul;
  return m;
}

export function gainSkill(c: Character, skill: SkillId, hours: number): boolean {
  c.workedHours[skill] += hours * learnMultiplier(c);
  const needed = 24 + c.skills[skill] * 6;
  if (c.skills[skill] >= 10 || c.workedHours[skill] < needed) return false;
  c.skills[skill] += 1;
  c.workedHours[skill] = 0;
  return true;
}

/**
 * Menghitung seluruh faktor kepuasan sekaligus dengan menjumlahkan nilainya.
 *
 * Fungsi ini adalah sumber kebenaran tunggal untuk kepuasan: panel UI memakai
 * `satisfactionReasons` (yang memanggil fungsi ini dengan array output),
 * sedangkan simulasi hanya butuh skornya. Dengan begitu jalur panas simulasi
 * tidak perlu mengalokasikan array objek di setiap pemanggilan.
 */
function collectSatisfaction(
  c: Character,
  hasHome: boolean,
  comfort: number,
  modifiers: Reason[],
  out: Reason[] | null,
): number {
  let total = 0;

  const hunger = round1((c.needs.satiety - 50) * 0.25);
  total += hunger;
  out?.push({ label: 'Tingkat kenyang', value: hunger });

  const rest = round1((c.needs.energy - 50) * 0.1);
  total += rest;
  out?.push({ label: 'Istirahat', value: rest });

  const home = hasHome ? 8 : -14;
  total += home;
  out?.push({ label: hasHome ? 'Punya rumah' : 'Tidak punya rumah', value: home });

  if (comfort > 0) {
    const rounded = round1(comfort);
    total += rounded;
    out?.push({ label: 'Fasilitas umum', value: rounded });
  }

  for (const m of modifiers) {
    if (m.value === 0) continue;
    total += m.value;
    out?.push(m);
  }

  if (c.lastMeal === 'gandum' && c.lastMealAge < 20) {
    total -= 6;
    out?.push({ label: 'Makan gandum mentah', value: -6 });
  }
  if (c.needs.satiety < 25) {
    total -= 10;
    out?.push({ label: 'Kelaparan', value: -10 });
  }
  if (c.health < 70) {
    total -= 6;
    out?.push({ label: 'Sakit / lemah', value: -6 });
  }
  if (!c.workplace) {
    total -= 3;
    out?.push({ label: 'Tidak punya pekerjaan tetap', value: -3 });
  }

  return total;
}

/** Alasan perubahan kepuasan, ditampilkan di UI (GDD 7.2 & 15.1). */
export function satisfactionReasons(c: Character, hasHome: boolean, comfort = 0, modifiers: Reason[] = []): Reason[] {
  const out: Reason[] = [];
  collectSatisfaction(c, hasHome, comfort, modifiers, out);
  return out;
}

export function computeSatisfaction(c: Character, hasHome: boolean, comfort = 0, modifiers: Reason[] = []): number {
  const total = collectSatisfaction(c, hasHome, comfort, modifiers, null);
  return clamp(56 + total, 0, 100);
}

function uniqueTraits(rng: Rng, count: number): TraitId[] {
  const pool = [...TRAIT_IDS];
  const out: TraitId[] = [];
  while (out.length < count && pool.length > 0) {
    const index = rng.int(0, pool.length - 1);
    out.push(pool.splice(index, 1)[0]);
  }
  return out;
}

export function createCharacter(rng: Rng, opts: { id: string; pos: Vec2; sex?: 'L' | 'P'; age?: number }): Character {
  const sex = opts.sex ?? (rng.chance(0.5) ? 'L' : 'P');
  const names = sex === 'L' ? MALE_NAMES : FEMALE_NAMES;
  const skills = skillRecord(1);
  const primary = rng.pick(SKILL_IDS);
  skills[primary] = rng.int(2, 5);
  const secondary = rng.pick(SKILL_IDS);
  if (secondary !== primary) skills[secondary] = rng.int(1, 3);

  return {
    id: opts.id,
    name: rng.pick(names),
    age: opts.age ?? rng.int(17, 54),
    sex,
    status: 'rakyat',
    traits: uniqueTraits(rng, rng.int(1, 2)),
    skills,
    workedHours: skillRecord(0),
    needs: { satiety: rng.int(55, 90), energy: rng.int(55, 90) },
    health: 100,
    loyalty: rng.int(45, 70),
    satisfaction: 60,
    activity: 'menganggur',
    intent: null,
    reason: 'Baru tiba di permukiman',
    pos: { ...opts.pos },
    path: [],
    target: null,
    workplace: null,
    home: null,
    lastMeal: null,
    lastMealAge: 99,
    palette: rng.int(0, 5),
    alive: true,
  };
}
