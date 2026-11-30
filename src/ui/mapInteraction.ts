import { BUILDINGS } from '../data/buildings';
import {
  canMoveBuilding,
  canPlace,
  demolishBuilding,
  moveBuilding,
  placeBuilding,
  removeRoad,
} from '../sim/construction';
import { inBounds, terrainAt } from '../sim/map';
import { buildingAt } from '../sim/pathfinding';
import type { Character, World } from '../sim/types';
import { aliveCharacters } from '../sim/world';

import { cancelPlacement, clearTool, type AppContext } from './context';

/** Faktor zoom per putaran roda mouse. */
const WHEEL_ZOOM = 1.12;
/** Ambang perpindahan pointer (piksel) sebelum klik dianggap seret. */
const DRAG_THRESHOLD = 4;
/** Radius pencarian karakter di sekitar tile yang diklik. */
const CHARACTER_PICK_RADIUS = 0.9;

/**
 * Callback render ringan yang dipakai modul ini untuk menyegarkan
 * teks petunjuk tanpa memuat ulang seluruh panel.
 */
export interface MapInteractionHooks {
  /** Teks petunjuk alat (pindah / bongkar) berubah. */
  onToolHintChanged(): void;
  /** Alasan penempatan bangunan berubah. */
  onPlaceHintChanged(): void;
}

export interface MapInteraction {
  /** Perbarui tile yang sedang disorot beserta petunjuknya. */
  updateHover(clientX: number, clientY: number): void;
}

/**
 * Seluruh interaksi pointer pada kanvas peta: hover, klik, seret,
 * zoom roda mouse, dan pembatalan lewat klik kanan.
 */
export function installMapInteraction(app: AppContext, hooks: MapInteractionHooks): MapInteraction {
  const { renderer, ui } = app;
  const canvas = renderer.canvas;

  let dragging = false;
  let moved = false;
  let lastX = 0;
  let lastY = 0;
  let startX = 0;
  let startY = 0;

  function updateHover(clientX: number, clientY: number): void {
    const world = app.sim.world;
    const tile = renderer.pickTile(clientX, clientY);
    if (!inBounds(world.map, tile.x, tile.y)) {
      ui.hoverTile = null;
      return;
    }
    ui.hoverTile = tile;

    if (ui.tool === 'move') {
      const moving = ui.moveBuildingId ? world.buildings[ui.moveBuildingId] : null;
      let text: string;
      if (moving) {
        if (moving.x === tile.x && moving.y === tile.y) {
          text = `Klik tile kosong untuk memindahkan ${BUILDINGS[moving.defId].nama}. ESC batal.`;
        } else {
          const check = canMoveBuilding(world, moving, tile.x, tile.y);
          text = check.ok
            ? `Klik untuk memindahkan ${BUILDINGS[moving.defId].nama} ke sini — ESC batal.`
            : check.reason;
        }
      } else {
        const hovered = buildingAt(world, tile.x, tile.y);
        text = hovered
          ? `Klik untuk memilih ${BUILDINGS[hovered.defId].nama}.`
          : 'Klik bangunan yang ingin dipindahkan. ESC batal.';
      }
      if (text !== ui.toolReason) {
        ui.toolReason = text;
        hooks.onToolHintChanged();
      }
      return;
    }

    if (ui.tool === 'delete') {
      const hovered = buildingAt(world, tile.x, tile.y);
      const text = hovered
        ? `Klik untuk membongkar ${BUILDINGS[hovered.defId].nama}.`
        : terrainAt(world.map, tile.x, tile.y) === 'jalan'
          ? 'Klik untuk membongkar jalan desa.'
          : 'Tidak ada bangunan atau jalan di tile ini.';
      if (text !== ui.toolReason) {
        ui.toolReason = text;
        hooks.onToolHintChanged();
      }
      return;
    }

    if (ui.placeDef) {
      const check = canPlace(world, ui.placeDef, tile.x, tile.y);
      const text = check.ok ? `Klik untuk membangun ${BUILDINGS[ui.placeDef].nama} — ESC batal.` : check.reason;
      if (text !== ui.placeReason) {
        ui.placeReason = text;
        hooks.onPlaceHintChanged();
      }
    }
  }

  function handleMoveClick(x: number, y: number): void {
    const world = app.sim.world;
    const moving = ui.moveBuildingId ? world.buildings[ui.moveBuildingId] : null;

    if (!moving) {
      const picked = buildingAt(world, x, y);
      if (!picked) {
        app.feedback('Klik bangunan yang ingin dipindahkan.', 'warn');
        return;
      }
      ui.moveBuildingId = picked.id;
      ui.selectedBuildingId = picked.id;
      ui.selectedCharId = null;
      ui.toolReason = `Klik tile kosong untuk memindahkan ${BUILDINGS[picked.defId].nama}. ESC batal.`;
      app.refresh();
      return;
    }

    const target = buildingAt(world, x, y);
    if (target && target.id === moving.id) {
      ui.moveBuildingId = null;
      ui.selectedBuildingId = null;
      ui.toolReason = 'Klik bangunan yang ingin dipindahkan. ESC batal.';
      app.refresh();
      return;
    }
    if (target) {
      ui.moveBuildingId = target.id;
      ui.selectedBuildingId = target.id;
      ui.toolReason = `Klik tile kosong untuk memindahkan ${BUILDINGS[target.defId].nama}. ESC batal.`;
      app.refresh();
      return;
    }

    const result = moveBuilding(world, moving.id, x, y);
    if (!result.ok) {
      app.feedback(result.reason, 'warn');
      ui.toolReason = result.reason;
      app.refresh();
      return;
    }
    ui.moveBuildingId = null;
    ui.selectedBuildingId = moving.id;
    ui.toolReason = 'Bangunan dipindahkan. Pilih bangunan lain atau tekan ESC untuk selesai.';
    app.feedback(result.reason, 'good');
  }

  function handleDeleteClick(x: number, y: number): void {
    const world = app.sim.world;
    const target = buildingAt(world, x, y);
    if (target) {
      const result = demolishBuilding(world, target.id);
      if (ui.selectedBuildingId === target.id) ui.selectedBuildingId = null;
      ui.toolReason = 'Klik bangunan atau jalan lain untuk dibongkar. ESC selesai.';
      app.feedback(result.reason, result.ok ? 'warn' : 'bad');
      return;
    }
    if (terrainAt(world.map, x, y) === 'jalan') {
      const result = removeRoad(world, x, y);
      ui.toolReason = 'Klik bangunan atau jalan lain untuk dibongkar. ESC selesai.';
      app.feedback(result.reason, result.ok ? 'info' : 'warn');
      return;
    }
    app.feedback('Tidak ada bangunan atau jalan di tile ini.', 'warn');
  }

  function handleClick(clientX: number, clientY: number): void {
    const world = app.sim.world;
    const tile = renderer.pickTile(clientX, clientY);
    if (!inBounds(world.map, tile.x, tile.y)) return;

    ui.settingsOpen = false;
    ui.constructOpen = false;

    if (ui.tool === 'move') {
      handleMoveClick(tile.x, tile.y);
      return;
    }
    if (ui.tool === 'delete') {
      handleDeleteClick(tile.x, tile.y);
      return;
    }

    if (ui.placeDef) {
      const defId = ui.placeDef;
      const check = canPlace(world, defId, tile.x, tile.y);
      if (!check.ok) {
        app.feedback(check.reason, 'warn');
        ui.placeReason = check.reason;
        hooks.onPlaceHintChanged();
        return;
      }
      const result = placeBuilding(world, defId, tile.x, tile.y);
      if (BUILDINGS[defId].road) {
        ui.placeReason = 'Jalan dibangun. Klik tile lain untuk melanjutkan. ESC batal.';
        app.feedback(result.reason, 'good');
        return;
      }
      cancelPlacement(ui);
      ui.showBuildBar = false;
      app.feedback(result.reason, 'good');
      return;
    }

    const building = buildingAt(world, tile.x, tile.y);
    if (building) {
      ui.selectedBuildingId = building.id;
      ui.selectedCharId = null;
      ui.rightOpen = true;
      app.refresh();
      return;
    }

    const best = pickCharacter(world, tile.x, tile.y);
    if (best) {
      ui.selectedCharId = best.id;
      ui.selectedBuildingId = null;
      ui.rightOpen = true;
      app.refresh();
      return;
    }

    ui.selectedCharId = null;
    ui.selectedBuildingId = null;
    app.refresh();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragging = true;
    moved = false;
    lastX = event.clientX;
    lastY = event.clientY;
    startX = event.clientX;
    startY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('grabbing');
  });

  canvas.addEventListener('pointermove', (event) => {
    if (dragging) {
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      if (Math.abs(event.clientX - startX) + Math.abs(event.clientY - startY) > DRAG_THRESHOLD) {
        moved = true;
      }
      renderer.camera.pan(dx, dy);
      lastX = event.clientX;
      lastY = event.clientY;
      return;
    }
    updateHover(event.clientX, event.clientY);
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    dragging = false;
    canvas.classList.remove('grabbing');
    if (!moved) handleClick(event.clientX, event.clientY);
    updateHover(event.clientX, event.clientY);
  });

  canvas.addEventListener('pointerleave', () => {
    ui.hoverTile = null;
  });

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      renderer.camera.zoomBy(event.deltaY < 0 ? WHEEL_ZOOM : 1 / WHEEL_ZOOM);
    },
    { passive: false },
  );

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    if (ui.tool) {
      clearTool(ui);
      app.refresh();
      return;
    }
    if (ui.placeDef) {
      cancelPlacement(ui);
      app.refresh();
    }
  });

  return { updateHover };
}

/** Temukan karakter hidup terdekat dari sebuah tile. */
function pickCharacter(world: World, x: number, y: number): Character | null {
  let best: Character | null = null;
  let bestDistance = CHARACTER_PICK_RADIUS;
  for (const c of aliveCharacters(world)) {
    const distance = Math.hypot(c.pos.x - x, c.pos.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = c;
    }
  }
  return best;
}
