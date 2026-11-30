import { deserialize, serialize, type SaveFile } from '../sim/save';
import type { Simulation } from '../sim/simulation';

/**
 * Penyimpanan lokal game.
 *
 * Modul ini adalah lapisan browser (localStorage + unduhan berkas) yang
 * membungkus serialisasi murni di `src/sim/save.ts`. Dengan pemisahan ini,
 * folder `src/sim/` tetap bebas DOM.
 */
const SLOT_PREFIX = 'kingkings.save.v1.slot';

/** Ringkasan singkat sebuah slot simpanan. */
export interface SlotInfo {
  day: number;
  population: number;
  savedAt: number;
  seed: number;
}

/** Akses aman ke localStorage (tidak tersedia di beberapa lingkungan). */
function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/** Simpan permainan ke slot lokal. Mengembalikan false bila penyimpanan gagal. */
export function saveToSlot(slot: number, sim: Simulation): boolean {
  const store = storage();
  if (!store) return false;
  store.setItem(`${SLOT_PREFIX}${slot}`, serialize(sim));
  return true;
}

/** Muat permainan dari slot lokal. */
export function loadFromSlot(slot: number): { sim: Simulation } | { error: string } {
  const store = storage();
  if (!store) return { error: 'Penyimpanan lokal tidak tersedia.' };
  const raw = store.getItem(`${SLOT_PREFIX}${slot}`);
  if (!raw) return { error: 'Slot ini kosong.' };
  return deserialize(raw);
}

/** Ringkasan isi slot untuk ditampilkan di modal simpanan. */
export function slotInfo(slot: number): SlotInfo | null {
  const store = storage();
  if (!store) return null;
  const raw = store.getItem(`${SLOT_PREFIX}${slot}`);
  if (!raw) return null;
  try {
    const file = JSON.parse(raw) as SaveFile;
    return {
      day: file.world.clockTotalHours >= 0 ? Math.floor(file.world.clockTotalHours / 24) + 1 : 1,
      population: file.world.stats.population,
      savedAt: file.savedAt,
      seed: file.world.seed,
    };
  } catch {
    return null;
  }
}

/** Hapus isi sebuah slot. */
export function deleteSlot(slot: number): void {
  storage()?.removeItem(`${SLOT_PREFIX}${slot}`);
}

/** Unduh berkas simpanan ke perangkat pemain. */
export function downloadSave(sim: Simulation): void {
  const blob = new Blob([serialize(sim)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kingkings-hari-${sim.world.clock.day}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
