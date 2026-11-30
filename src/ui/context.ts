import type { BuildingId } from '../data/buildings';
import type { Renderer } from '../render/renderer';
import type { Simulation } from '../sim/simulation';

export type ModalKind = 'none' | 'chronicle' | 'save' | 'help' | 'event' | 'trade';

/** Alat konstruksi lanjutan yang aktif di peta. */
export type BuildTool = 'move' | 'delete';

export interface UiState {
  hoverTile: { x: number; y: number } | null;
  selectedCharId: string | null;
  selectedBuildingId: string | null;
  placeDef: BuildingId | null;
  placeReason: string;
  filter: string;
  modal: ModalKind;
  /** Panel kiri (Rakyat) sedang terbuka. */
  leftOpen: boolean;
  /** Panel kanan (Ringkasan Kerajaan) sedang terbuka. */
  rightOpen: boolean;
  /** Apakah bilah konstruksi bangunan sedang terbuka. */
  showBuildBar: boolean;
  /** Apakah menu speed dial konstruksi terbuka. */
  constructOpen: boolean;
  /** Apakah menu speed dial pengaturan terbuka. */
  settingsOpen: boolean;
  /** Mode pindah atau bongkar bangunan. */
  tool: BuildTool | null;
  /** Bangunan yang sedang dipilih untuk dipindahkan. */
  moveBuildingId: string | null;
  /** Petunjuk singkat untuk mode move/delete. */
  toolReason: string;
}

export interface AppContext {
  sim: Simulation;
  renderer: Renderer;
  ui: UiState;
  /** Minta panel digambar ulang. */
  refresh(): void;
  /** Tampilkan pesan hasil aksi pemain. */
  feedback(text: string, tone?: 'info' | 'warn' | 'bad' | 'good'): void;
  newGame(seed?: number): void;
  loadSim(sim: Simulation): void;
}

/** Membatalkan mode alat (pindah / bongkar). */
export function clearTool(ui: UiState): void {
  ui.tool = null;
  ui.moveBuildingId = null;
  ui.toolReason = '';
}

/** Membatalkan mode penempatan bangunan. */
export function cancelPlacement(ui: UiState): void {
  ui.placeDef = null;
  ui.placeReason = '';
}
