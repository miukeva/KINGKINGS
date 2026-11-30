import type { ResourceId } from '../data/resources';

import { GameClock } from './core/clock';
import { Rng } from './core/rng';
import { emptyFlows, refreshDerivedStats } from './economy';
import { Simulation } from './simulation';
import { createBuildingIndex, rebuildBuildingIndex } from './spatial';
import type {
  ActiveEffect,
  ActiveEvent,
  EventId,
  Building,
  Character,
  ChronicleEntry,
  Notice,
  ResourceFlow,
  World,
  WorldStats,
} from './types';
import { recomputeStats } from './world';

export const SAVE_VERSION = 1;

interface WorldSnapshot {
  version: number;
  seed: number;
  map: World['map'];
  clockTotalHours: number;
  rngState: number;
  stock: Record<ResourceId, number>;
  characters: Record<string, Character>;
  characterOrder: string[];
  buildings: Record<string, Building>;
  buildingOrder: string[];
  chronicle: ChronicleEntry[];
  notices: Notice[];
  flows: Record<ResourceId, ResourceFlow>;
  lastDayFlows: Record<ResourceId, ResourceFlow>;
  stats: WorldStats;
  nextId: number;
  lastProcessedHour: number;
  lastDailyDay: number;
  flags: Record<string, number>;
  money: number;
  lastTaxIncome: number;
  lastGrowthDay: number;
  lastBirthDay: number;
  taxRate?: 0 | 1 | 2;
  effects?: ActiveEffect[];
  activeEvent?: ActiveEvent | null;
  nextEventDay?: number;
  eventHistory?: EventId[];
  tradedToday?: number;
  questsClaimed?: string[];
  questsDone?: string[];
}

export interface SaveFile {
  version: number;
  savedAt: number;
  paused: boolean;
  speed: number;
  world: WorldSnapshot;
}

function snapshot(world: World): WorldSnapshot {
  return {
    version: world.version,
    seed: world.seed,
    map: structuredClone(world.map),
    clockTotalHours: world.clock.totalHours,
    rngState: world.rng.getState(),
    stock: { ...world.stock },
    characters: structuredClone(world.characters),
    characterOrder: [...world.characterOrder],
    buildings: structuredClone(world.buildings),
    buildingOrder: [...world.buildingOrder],
    chronicle: structuredClone(world.chronicle),
    notices: structuredClone(world.notices),
    flows: structuredClone(world.flows),
    lastDayFlows: structuredClone(world.lastDayFlows),
    stats: { ...world.stats },
    nextId: world.nextId,
    lastProcessedHour: world.lastProcessedHour,
    lastDailyDay: world.lastDailyDay,
    flags: { ...world.flags },
    money: world.money,
    lastTaxIncome: world.lastTaxIncome,
    lastGrowthDay: world.lastGrowthDay,
    lastBirthDay: world.lastBirthDay,
    taxRate: world.taxRate,
    effects: structuredClone(world.effects),
    activeEvent: world.activeEvent ? structuredClone(world.activeEvent) : null,
    nextEventDay: world.nextEventDay,
    eventHistory: [...world.eventHistory],
    tradedToday: world.tradedToday,
    questsClaimed: [...world.questsClaimed],
    questsDone: [...world.questsDone],
  };
}

function restore(data: WorldSnapshot): World {
  const clock = new GameClock(1, 6);
  clock.totalHours = data.clockTotalHours;
  const rng = new Rng(data.seed);
  rng.setState(data.rngState);

  const world: World = {
    version: data.version ?? 1,
    seed: data.seed,
    map: data.map,
    clock,
    rng,
    stock: { ...data.stock },
    characters: data.characters,
    characterOrder: [...data.characterOrder],
    buildings: data.buildings,
    buildingOrder: [...data.buildingOrder],
    buildingIndex: createBuildingIndex(data.map),
    derived: { storageCapacity: 0, comfort: 0 },
    chronicle: data.chronicle,
    notices: data.notices,
    stats: { ...data.stats },
    flows: data.flows ?? emptyFlows(),
    lastDayFlows: data.lastDayFlows ?? emptyFlows(),
    nextId: data.nextId,
    lastProcessedHour: data.lastProcessedHour,
    lastDailyDay: data.lastDailyDay ?? 0,
    flags: data.flags ?? {},
    money: data.money ?? 140,
    lastTaxIncome: data.lastTaxIncome ?? 0,
    lastGrowthDay: data.lastGrowthDay ?? 1,
    lastBirthDay: data.lastBirthDay ?? 1,
    taxRate: data.taxRate ?? 1,
    effects: data.effects ?? [],
    activeEvent: data.activeEvent ?? null,
    nextEventDay: data.nextEventDay ?? 5,
    eventHistory: data.eventHistory ?? [],
    tradedToday: data.tradedToday ?? 0,
    questsClaimed: data.questsClaimed ?? [],
    questsDone: data.questsDone ?? [],
    fx: [],
  };
  rebuildBuildingIndex(world);
  refreshDerivedStats(world);
  recomputeStats(world);
  return world;
}

export function serialize(sim: Simulation): string {
  const file: SaveFile = {
    version: SAVE_VERSION,
    savedAt: Date.now(),
    paused: sim.paused,
    speed: sim.speed,
    world: snapshot(sim.world),
  };
  return JSON.stringify(file);
}

export function deserialize(json: string): { sim: Simulation } | { error: string } {
  try {
    const file = JSON.parse(json) as SaveFile;
    if (!file || typeof file !== 'object' || !file.world) return { error: 'Berkas simpanan tidak valid.' };
    if (file.version !== SAVE_VERSION) {
      return { error: `Versi simpanan ${file.version} tidak didukung (harus ${SAVE_VERSION}).` };
    }
    const world = restore(file.world);
    return { sim: new Simulation(world, file.paused ?? true, file.speed ?? 1) };
  } catch (error) {
    return { error: `Gagal memuat simpanan: ${(error as Error).message}` };
  }
}
