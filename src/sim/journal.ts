import type { ChronicleCategory, Notice, NoticeTone, SimFx, World } from './types';

const MAX_CHRONICLE = 400;
const MAX_NOTICES = 6;

export function logChronicle(world: World, category: ChronicleCategory, text: string): void {
  world.chronicle.push({
    id: world.nextId++,
    day: world.clock.day,
    hour: world.clock.hourOfDay,
    minute: world.clock.minute,
    category,
    text,
  });
  if (world.chronicle.length > MAX_CHRONICLE) world.chronicle.splice(0, world.chronicle.length - MAX_CHRONICLE);
}

export function notify(world: World, text: string, tone: NoticeTone = 'info'): void {
  const last = world.notices[world.notices.length - 1];
  if (last && last.text === text) return;
  world.notices.push({
    id: world.nextId++,
    text,
    tone,
    day: world.clock.day,
    hour: world.clock.hourOfDay,
  });
  if (world.notices.length > MAX_NOTICES) world.notices.splice(0, world.notices.length - MAX_NOTICES);
}

/** Notifikasi yang sama maksimal sekali per hari simulasi. */
export function notifyOncePerDay(world: World, key: string, text: string, tone: NoticeTone = 'info'): void {
  if (world.flags[key] === world.clock.day) return;
  world.flags[key] = world.clock.day;
  notify(world, text, tone);
}

export type { Notice };

const MAX_FX = 80;

/** Antrian efek visual sesaat untuk renderer; dibuang otomatis jika tidak ada yang menguras. */
export function pushFx(world: World, fx: SimFx): void {
  if (!world.fx) world.fx = [];
  world.fx.push(fx);
  if (world.fx.length > MAX_FX) world.fx.splice(0, world.fx.length - MAX_FX);
}
