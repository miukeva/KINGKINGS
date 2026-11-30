import {
  iconBad,
  iconDeath,
  iconEconomy,
  iconGeneral,
  iconGood,
  iconInfo,
  iconMoon,
  iconSun,
  iconWarn,
} from './drawers/kingdom';
import {
  drawFemale,
  drawMale,
  iconBed,
  iconEnergy,
  iconHealth,
  iconIdle,
  iconLoyalty,
  iconPopulation,
  iconSatisfaction,
  iconSleep,
  iconWalk,
  iconWorker,
} from './drawers/people';
import { iconCivic, iconCenter, iconCrown, iconHousing, iconIndustry, iconMillstone, iconRoad } from './drawers/places';
import { iconBread, iconFlour, iconFood, iconStorage, iconWater, iconWheat, iconWood } from './drawers/resources';
import {
  iconBuild,
  iconChronicle,
  iconClose,
  iconExport,
  iconFilterAll,
  iconFilterHungry,
  iconFilterIdle,
  iconFilterWork,
  iconHelp,
  iconImport,
  iconLoad,
  iconMap,
  iconMoney,
  iconMove,
  iconPause,
  iconPlay,
  iconSave,
  iconSearch,
  iconSettings,
  iconSpeed,
  iconTime,
  iconTrash,
  iconZoom,
} from './drawers/ui';
import { canvas } from './palette';
import type { Drawer, IconId } from './types';

export type { Drawer, IconId } from './types';

/**
 * Registri ikon.
 *
 * `Record<IconId, Drawer>` memberi jaminan compile-time bahwa setiap ikon
 * punya gambar dan tidak ada gambar yatim.
 */
const DRAWERS: Record<IconId, Drawer> = {
  kayu: iconWood,
  gandum: iconWheat,
  tepung: iconFlour,
  roti: iconBread,
  population: iconPopulation,
  satisfaction: iconSatisfaction,
  food: iconFood,
  storage: iconStorage,
  time: iconTime,
  pause: iconPause,
  play: iconPlay,
  speed: iconSpeed,
  chronicle: iconChronicle,
  save: iconSave,
  load: iconLoad,
  trash: iconTrash,
  export: iconExport,
  import: iconImport,
  help: iconHelp,
  map: iconMap,
  build: iconBuild,
  center: iconCenter,
  zoomIn: (ctx) => iconZoom(ctx, 1),
  zoomOut: (ctx) => iconZoom(ctx, -1),
  close: iconClose,
  search: iconSearch,
  filterAll: iconFilterAll,
  filterWork: iconFilterWork,
  filterIdle: iconFilterIdle,
  filterHungry: iconFilterHungry,
  housing: iconHousing,
  pangan: iconWheat,
  industri: iconIndustry,
  penyimpanan: iconStorage,
  sipil: iconCivic,
  satiety: iconBread,
  energy: iconEnergy,
  health: iconHealth,
  loyalty: iconLoyalty,
  male: drawMale,
  female: drawFemale,
  idle: iconIdle,
  walk: iconWalk,
  work: iconIndustry,
  sleep: iconSleep,
  info: iconInfo,
  good: iconGood,
  warn: iconWarn,
  bad: iconBad,
  alert: iconWarn,
  farming: iconWheat,
  milling: iconMillstone,
  baking: iconBread,
  woodcutting: iconIndustry,
  bed: iconBed,
  worker: iconWorker,
  road: iconRoad,
  crown: iconCrown,
  water: iconWater,
  sun: iconSun,
  moon: iconMoon,
  economy: iconEconomy,
  kesejahteraan: iconHealth,
  kematian: iconDeath,
  umum: iconGeneral,
  arrowRight: iconSpeed,
  money: iconMoney,
  settings: iconSettings,
  move: iconMove,
};

/** Cache data-URL ikon agar tiap ikon hanya dirender sekali. */
let cache: Record<IconId, string> | null = null;

/** Data-URL satu ikon, di-render sekali lalu di-cache. */
export function iconDataUrl(id: IconId): string {
  if (!cache) cache = createIcons();
  return cache[id];
}

/** Render seluruh ikon menjadi data-URL (dipakai atlas renderer). */
export function createIcons(): Record<IconId, string> {
  const out = {} as Record<IconId, string>;
  for (const id of Object.keys(DRAWERS) as IconId[]) {
    const { canvas: node, ctx } = canvas();
    DRAWERS[id](ctx);
    out[id] = node.toDataURL();
  }
  return out;
}
