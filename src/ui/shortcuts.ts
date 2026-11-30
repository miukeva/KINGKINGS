import { BUILDINGS, BUILDING_HOTKEYS, BUILDING_IDS } from '../data/buildings';

import { cancelPlacement, clearTool, type AppContext } from './context';

/** Faktor zoom untuk tombol +/- dan roda mouse. */
const ZOOM_STEP = 1.2;

/**
 * Pintasan papan tombol.
 *
 * Semua kontrol keyboard dikumpulkan di satu tempat agar `app.ts` tetap
 * focuses pada orkestrasi, bukan pada daftar tombol.
 */
export function installShortcuts(app: AppContext): void {
  const { renderer, ui } = app;

  window.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

    // Spasi dijeda/lanjutkan — dicek lewat `code` agar tetap berlaku di
    // beberapa layout keyboard yang tidak melaporkan `key` berupa ' '.
    if (event.code === 'Space') {
      event.preventDefault();
      app.sim.togglePause();
      app.refresh();
      return;
    }

    switch (event.key) {
      case 'Tab':
        event.preventDefault();
        renderer.xray = !renderer.xray;
        app.feedback(renderer.xray ? 'Mode tembus pandang aktif.' : 'Mode tembus pandang mati.', 'info');
        return;

      case '1':
      case '2':
      case '3': {
        const speeds = { '1': 1, '2': 2, '3': 4 } as const;
        app.sim.paused = false;
        app.sim.setSpeed(speeds[event.key]);
        app.refresh();
        return;
      }

      case 'm':
      case 'M': {
        const open = !(ui.leftOpen || ui.rightOpen);
        ui.leftOpen = open;
        ui.rightOpen = open;
        app.refresh();
        return;
      }

      case 'c':
      case 'C':
        renderer.centerOnVillage();
        return;

      case '+':
      case '=':
        renderer.camera.zoomBy(ZOOM_STEP);
        return;

      case '-':
      case '_':
        renderer.camera.zoomBy(1 / ZOOM_STEP);
        return;

      case 'b':
      case 'B': {
        ui.showBuildBar = !ui.showBuildBar;
        ui.constructOpen = false;
        ui.settingsOpen = false;
        clearTool(ui);
        if (!ui.showBuildBar) cancelPlacement(ui);
        app.refresh();
        return;
      }

      case 'Escape': {
        if (ui.modal === 'event') return;
        if (ui.modal !== 'none') ui.modal = 'none';
        else if (ui.settingsOpen || ui.constructOpen) {
          ui.settingsOpen = false;
          ui.constructOpen = false;
        } else if (ui.tool) {
          clearTool(ui);
        } else if (ui.placeDef) {
          cancelPlacement(ui);
        } else if (ui.showBuildBar) {
          ui.showBuildBar = false;
        } else {
          ui.selectedCharId = null;
          ui.selectedBuildingId = null;
        }
        app.refresh();
        return;
      }

      default:
        break;
    }

    // Pintasan bangunan sesuai urutan BUILDING_IDS.
    const hotkeyIndex = BUILDING_HOTKEYS.findIndex((key) => key.toLowerCase() === event.key.toLowerCase());
    if (hotkeyIndex === -1 || hotkeyIndex >= BUILDING_IDS.length) return;

    const defId = BUILDING_IDS[hotkeyIndex];
    ui.showBuildBar = true;
    ui.constructOpen = false;
    ui.settingsOpen = false;
    clearTool(ui);
    if (ui.placeDef === defId) {
      cancelPlacement(ui);
    } else {
      ui.placeDef = defId;
      ui.placeReason = BUILDINGS[defId].road
        ? 'Klik tile rumput atau tanah untuk membangun jalan. ESC batal.'
        : `Klik tile tanah kosong untuk membangun ${BUILDINGS[defId].nama}. ESC untuk batal.`;
      ui.selectedBuildingId = null;
      ui.selectedCharId = null;
    }
    app.refresh();
  });
}
